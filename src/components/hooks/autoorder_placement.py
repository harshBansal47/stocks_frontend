from bson import ObjectId
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, time as dt_time
import time as t
import pytz
from concurrent.futures import ThreadPoolExecutor, as_completed
from app.api.Providers.Dhan.InstrumentsManager import DhanInstrumentManager
from app.database.database import MongoDbDataBase
from app.extentions.dhan_token_helpers import get_dhan_client, get_dhan_token_doc
from app.extentions.filter_helper import apply_filters_to_stock, prepare_data_for_each_stock
from app.extentions.logger import Logger
from app.api.Providers.Dhan.DhanOrderClient import DhanOrderService
from app.api.Providers.Dhan.ApiClient import DhanApiClient
from app.utils import format_response
from config import Config
from app.cache.filter_cache import (
    load_cache, save_cache,
    generate_cache_key, is_in_cache, mark_failed_in_cache
)

class AutoOrderPlacementService:
    def __init__(self, user_id, selected_bot_id):
        self.user_id = user_id
        self.selected_bot_id = selected_bot_id
        self.dhan_client = None
        self.dhan_token_doc = None
        self.db = None
        self.selected_stocks = []
        self.selected_filters = []
        self.selected_bot = None
        self.order_service = None
        self.initialized = False
        
    def load_sidebar_settings(self):
        if self.db is None:
            self.db = MongoDbDataBase().get_db()

        settings = self.db["SidebarSettings"].find_one({"user_id": self.user_id}) or {}
        bucket_ids = settings.get("selectedBuckets", [])
        filter_ids = settings.get("selectedFilters", [])

        self.selected_stocks = self._fetch_stocks_from_buckets(bucket_ids)
        self.selected_filters = self._fetch_filters_by_ids(filter_ids)
        self.selected_bot = self._fetch_bot_by_id(self.selected_bot_id)
        self.initialized = True

        
    def initialize_dependencies(self):
        self.db = MongoDbDataBase().get_db()
        self.dhan_client = get_dhan_client(self.user_id)
        self.dhan_token_doc = get_dhan_token_doc(self.user_id)
        self.order_service = DhanOrderService(self.dhan_client)
        Logger.info("All dependencies initialized.")
        
    def _fetch_stocks_from_buckets(self, bucket_ids):
        all_stocks = {}
        for bucket_id in bucket_ids:
            bucket = self.db["StockBuckets"].find_one({"_id": ObjectId(bucket_id)})
            if bucket:
                for stock in bucket.get("stocks", []):
                    stock_id = stock.get("security_id")
                    if stock_id:
                        all_stocks[stock_id] = stock
        return list(all_stocks.values())

    def _fetch_filters_by_ids(self, filter_ids):
        filters = []
        for fid in filter_ids:
            f = self.db["Filters"].find_one({"_id": ObjectId(fid)})
            if f:
                filters.append(f)
        return filters

    def _fetch_bot_by_id(self, bot_id):
        return self.db["OrderSettings"].find_one({"_id": ObjectId(bot_id)})
        
      
    def is_market_time_active(self):
        # Set timezone to IST (Indian Standard Time)
        ist = pytz.timezone("Asia/Kolkata")
        now = datetime.now(ist).time()  # Only time part

        market_open = t(9, 15)   # 9:15 AM
        market_close = t(15, 10)  # 3:10 PM

        return market_open <= now <= market_close

    
    def place_orders_in_chunks(self, chunk_size=20):
        if not self.initialized:
            self.load_sidebar_settings()

        used_vars = {v for f in self.selected_filters for v in f.get("variables", [])}
        dhan_client_id = self.dhan_token_doc["clientId"]
        all_orders = []

        cache = load_cache()
        filter_ids = [str(f["_id"]) for f in self.selected_filters]

        chunks = [
            self.selected_stocks[i:i + chunk_size]
            for i in range(0, len(self.selected_stocks), chunk_size)
        ]

        for chunk_index, chunk in enumerate(chunks):
            try:
                Logger.info(f"🚀 [Chunk-{chunk_index + 1}] Processing {len(chunk)} stocks")

                uncached_stocks = self._prepare_uncached_stocks(chunk, cache, filter_ids)
                if not uncached_stocks:
                    Logger.info(f"🛑 [Chunk-{chunk_index + 1}] All stocks skipped due to cache.")
                    continue

                stock_data = prepare_data_for_each_stock(uncached_stocks, list(used_vars))

                passed_ids = self._filter_passed_stock_ids(uncached_stocks, stock_data, filter_ids,cache)
                if not passed_ids:
                    Logger.info(f"🛑 [Chunk-{chunk_index + 1}] No stocks passed filters.")
                    continue

                chunk_orders = self._place_orders_for_passed_stocks(passed_ids, dhan_client_id, chunk_index)
                all_orders.extend(chunk_orders)

            except Exception as e:
                Logger.error(f"❌ [Chunk-{chunk_index + 1}] Error: {e}")

        save_cache(cache)
        return all_orders


    def _prepare_uncached_stocks(self, chunk, cache, filter_ids):
        uncached_stocks = []
        for s in chunk:
            security_id = str(s.get("security_id"))
            cache_key = generate_cache_key(security_id, filter_ids)
            if not is_in_cache(cache, cache_key):
                uncached_stocks.append(s)
            else:
                Logger.info(f"🛑 Skipping {security_id} (cached failure)")
        return uncached_stocks

    def _filter_passed_stock_ids(self, uncached_stocks, stock_data, filter_ids,cache):
        sec_id_map = {s.get("underlying_symbol"): s.get("security_id") for s in uncached_stocks}
        passed_ids = []

        for s in uncached_stocks:
            security_id = str(s.get("security_id"))
            symbol_key = s.get("underlying_symbol") or s.get("symbol_name")
            results = apply_filters_to_stock(
                s.get("underlying_symbol"),
                stock_data.get(symbol_key, {}),
                self.selected_filters
            )

            cache_key = generate_cache_key(security_id, filter_ids)
            symbol_failed = True
            for r in results:
                sym = r["symbol"].split("(")[0]
                sid = sec_id_map.get(sym)
                if sid:
                    passed_ids.append(sid)
                    symbol_failed = False

            if symbol_failed:
                mark_failed_in_cache(cache, cache_key)

        return passed_ids

    def _place_orders_for_passed_stocks(self, passed_ids, dhan_client_id, chunk_index):
        exchange_segment = "NSE_FNO" if (
            self.selected_bot.get("orderType") == "Intraday" and self.selected_bot.get("intradaySubtype") == "Derivative"
        ) else "NSE_EQ"

        quotes_data = self.prepare_nse_quote_data(passed_ids)
        chunk_orders = []

        for j, sid in enumerate(passed_ids):
            try:
                if not self.is_market_time_active():
                    Logger.warning(f"⏸️ [Chunk-{chunk_index + 1}] Skipping {sid} - Market closed.")
                    continue

                payload = self._build_order_payload(sid, dhan_client_id, quotes_data)
                response = self.order_service.place_order(payload)

                if response and response.get("order_id"):
                    order_id = response["order_id"]
                    Logger.info(f"✅ [Chunk-{chunk_index + 1}] Order placed for {sid}: OrderID={order_id}")

                    order_record = {
                        "securityId": sid,
                        "orderId": order_id,
                        "clientId": dhan_client_id,
                        "payload": payload,
                        "response": response,
                        "timestamp": datetime.utcnow()
                    }
                    self.db["orders"].insert_one(order_record)

                    chunk_orders.append({"securityId": sid, "orderId": order_id})
                else:
                    Logger.error(f"❌ [Chunk-{chunk_index + 1}] No order_id received for {sid}. Response: {response}")

            except Exception as e:
                Logger.error(f"❌ [Chunk-{chunk_index + 1}] Error placing order for {sid}: {e}")

            if j % 20 == 0 and j != 0:
                t.sleep(1)  # Sleep after every 20 orders to avoid overload

        return chunk_orders

    def prepare_nse_quote_data(self, security_ids,exchange_segment="NSE_EQ"):
        filtered_stocks = [
            stock for stock in self.selected_stocks
            if stock.get("security_id") in security_ids
        ]

        initial_quote_payload = {}

        for stock in filtered_stocks:
            sec_id = stock.get("security_id")
            segment = exchange_segment

            if segment and sec_id:
                if segment not in initial_quote_payload:
                    initial_quote_payload[segment] = []

                if int(sec_id) not in initial_quote_payload[segment]:
                    initial_quote_payload[segment].append(int(sec_id))

        current_prices_response = self.order_service.get_live_prices_multiple(initial_quote_payload)

        prices_dict = {}

        if current_prices_response:
            for segment, segment_data in current_prices_response.items():
                for sec_id, price_info in segment_data.items():
                    last_price = price_info.get("lastPrice")
                    if last_price is not None:
                        prices_dict[int(sec_id)] = {
                            "last_price": last_price,
                            "exchange_segment": segment
                        }

        return prices_dict

        
    def _build_order_payload(self, security_id, dhan_client_id, quotes_data):
        bot = self.selected_bot
        stock_payload = [stock for stock in self.selected_stocks if str(stock.get("security_id"))==str(security_id)][0]
        order_type = bot.get("orderType")
        if order_type == "Delivery":
            return self.generate_order_payload_delivery_cash(stock_payload,bot,quotes_data)
        if order_type == "Intraday":
            if bot.get("intradaySubtype") == "Derivative":
                expiry_data = DhanInstrumentManager().get_grouped_option_data_by_expiry_and_strike(stock_payload.get("underlying_symbol"))
                # quotes_data = self.prepare_nse_quote_data(stock_payload.get("security_id"))
                option_data = self.get_option_by_offset(expiry_data,quotes_data[stock_payload.get("security_id")],bot.get("optionType"),bot.get("strikeDiff"))
                revise_quote_data =  self.get_revised_fno_data(option_data.get("option").get("security_id"),"NSE_FNO")
                return self.generate_order_payload_intraday_derivative(bot_object=bot,stock_object=stock_payload,prices_data=revise_quote_data,option_object = option_data)
                # return self.generate_order_payload_intraday_derivative(stock_payload,)
            else:
                return self.generate_order_payload_intraday_cash(stock_payload,bot,quotes_data)
        
    def generate_order_payload_delivery_cash(self, stock_object, bot_object, prices_dict):
        if bot_object.get("orderType") != "Delivery":
            return None

        client_id = self.dhan_token_doc.get("clientId") or Config.DHAN_CLIENT_ID
        correlation_id = datetime.now().strftime("corr_%Y%m%d_%H%M%S")
        transaction_type = bot_object.get("buySell", "BUY").upper()
        exec_type = bot_object.get("orderExecType", "MARKET").upper()
        product_type = bot_object.get("marginType", "CNC").upper() or "CNC"
        exchange_segment = "NSE_EQ"
        max_amount = float(bot_object.get("maxAmount", 0))

        # ✅ Get price
        current_price = prices_dict.get(stock_object.get("security_id"), {}).get("last_price")
        if current_price is None or current_price <= 0:
            Logger.error(f"❌ Missing or invalid price for {stock_object.get('security_id')}")
            return None

        # ✅ Calculate quantity
        quantity = max(int(max_amount // current_price), 0)

        # ✅ Base payload
        payload = {
            "dhanClientId": client_id,
            "correlationId": correlation_id,
            "transactionType": transaction_type,
            "exchangeSegment": exchange_segment,
            "productType": product_type,
            "orderType": exec_type,
            "securityId": str(stock_object.get("security_id")),
            "validity": "IOC",
            "quantity": quantity,
            "disclosedQuantity": "",
            "price": "",
            "triggerPrice": "",
            "afterMarketOrder": False,
            "amoTime": "",
            "boProfitValue": "",
            "boStopLossValue": ""
        }

        # ✅ Handle price for LIMIT orders
        if exec_type == "LIMIT":
            limit_conf = bot_object.get("limitValue", {})
            offset = float(limit_conf.get("value", 0))
            offset_type = limit_conf.get("type", "%")

            if offset_type == "%":
                price = current_price * (1 - offset / 100) if transaction_type == "BUY" else current_price * (1 + offset / 100)
            else:
                price = current_price - offset if transaction_type == "BUY" else current_price + offset

            payload["price"] = round(price, 2)

        return payload

    
    
    def generate_order_payload_intraday_derivative(
    self,
    bot_object: dict,
    stock_object: dict,
    prices_data: dict,
    option_object: dict
) -> dict | None:
        if bot_object.get("orderType") != "Intraday" or bot_object.get("intradaySubtype") != "Derivative":
            return None

        client_id = self.dhan_token_doc.get("clientId") or Config.DHAN_CLIENT_ID
        correlation_id = datetime.now().strftime("corr_%Y%m%d_%H%M%S")
        transaction_type = bot_object.get("buySell", "BUY").upper()
        order_mode = bot_object.get("orderMode", "MARKET")
        exec_type = bot_object.get("orderExecType", "MARKET").upper()

        current_price = prices_data.get(option_object.get("option", {}).get("security_id"), {}).get("last_price")
        if current_price is None or current_price <= 0:
            Logger.error(f"❌ Missing or invalid price for {stock_object.get('security_id')}")
            return None

        lot_size = option_object.get("underlying", {}).get("lot_size", 1)
        max_amount = float(bot_object.get("maxAmount", 0))
        quantity = max(int(max_amount // (current_price * lot_size)), 1) * lot_size

        payload = {
            "dhanClientId": client_id,
            "correlationId": correlation_id,
            "transactionType": transaction_type,
            "exchangeSegment": "NSE_FNO",
            "productType": "INTRADAY",  # Will update below based on BO/CO
            "orderType": "",
            "securityId": str(option_object.get("option", {}).get("security_id")),
            "validity": "DAY",
            "quantity": quantity,
            "disclosedQuantity": "",
            "price": "",
            "triggerPrice": "",
            "afterMarketOrder": False,
            "amoTime": "",
            "boProfitValue": "",
            "boStopLossValue": ""
        }

        # --- BO (Bracket Order) ---
        if order_mode == "BO":
            offset = float(bot_object["limitValue"].get("value", 0))
            limit_type = bot_object["limitValue"].get("type", "%")

            # Calculate LIMIT price for BO Entry
            if limit_type == "%":
                price = current_price * (1 - offset / 100) if transaction_type == "BUY" else current_price * (1 + offset / 100)
            else:
                price = current_price - offset if transaction_type == "BUY" else current_price + offset

            payload["orderType"] = "LIMIT"
            payload["productType"] = "BO"
            payload["price"] = round(price, 2)

            # --- Calculate BO Target Price ---
            target_pct = float(bot_object["boValues"].get("target", 0))
            if transaction_type == "BUY":
                bo_target = price + (target_pct * price / 100)
            else:
                bo_target = price - (target_pct * price / 100)
            payload["boProfitValue"] = round(bo_target, 2)

            # --- Calculate BO Stop Loss Price ---
            stop_pct = float(bot_object["boValues"].get("stopLoss", 0))
            if transaction_type == "BUY":
                bo_sl = price - (stop_pct * price / 100)
            else:
                bo_sl = price + (stop_pct * price / 100)
            payload["boStopLossValue"] = round(bo_sl, 2)

        # --- CO (Cover Order) ---
        elif order_mode == "CO":
            stop_loss_pct = float(bot_object["coValue"].get("stopLoss", 0))

            if transaction_type == "BUY":
                trigger_price = current_price - (stop_loss_pct * current_price / 100)
            else:
                trigger_price = current_price + (stop_loss_pct * current_price / 100)

            payload["orderType"] = "STOP_LOSS_MARKET"
            payload["productType"] = "CO"
            payload["triggerPrice"] = round(trigger_price, 2)

        # --- Manual Limit Order ---
        elif exec_type == "LIMIT":
            offset = float(bot_object["limitValue"].get("value", 0))
            limit_type = bot_object["limitValue"].get("type", "%")

            if limit_type == "%":
                price = current_price * (1 - offset / 100) if transaction_type == "BUY" else current_price * (1 + offset / 100)
            else:
                price = current_price - offset if transaction_type == "BUY" else current_price + offset

            payload["orderType"] = "LIMIT"
            payload["price"] = round(price, 2)

        # --- Market Order ---
        else:
            payload["orderType"] = "MARKET"

        return payload

    def generate_order_payload_intraday_derivative(
    self,
    bot_object: dict,
    stock_object: dict,
    prices_data: dict,
    option_object: dict
) -> dict | None:
        if bot_object.get("orderType") != "Intraday" or bot_object.get("intradaySubtype") != "Derivative":
            return None

        client_id = self.dhan_token_doc.get("clientId") or Config.DHAN_CLIENT_ID
        correlation_id = datetime.now().strftime("corr_%Y%m%d_%H%M%S")
        transaction_type = bot_object.get("buySell", "BUY").upper()
        order_mode = bot_object.get("orderMode", "MARKET")
        exec_type = bot_object.get("orderExecType", "MARKET").upper()

        current_price = prices_data.get(option_object.get("option", {}).get("security_id"), {}).get("last_price")
        if current_price is None or current_price <= 0:
            Logger.error(f"❌ Missing or invalid price for {stock_object.get('security_id')}")
            return None

        lot_size = option_object.get("underlying", {}).get("lot_size", 1)
        max_amount = float(bot_object.get("maxAmount", 0))
        quantity = max(int(max_amount // (current_price * lot_size)), 1) * lot_size

        payload = {
            "dhanClientId": client_id,
            "correlationId": correlation_id,
            "transactionType": transaction_type,
            "exchangeSegment": "NSE_FNO",
            "productType": "INTRADAY",  # Will update below based on BO/CO
            "orderType": "",
            "securityId": str(option_object.get("option", {}).get("security_id")),
            "validity": "DAY",
            "quantity": quantity,
            "disclosedQuantity": "",
            "price": "",
            "triggerPrice": "",
            "afterMarketOrder": False,
            "amoTime": "",
            "boProfitValue": "",
            "boStopLossValue": ""
        }

        # --- BO (Bracket Order) ---
        if order_mode == "BO":
            offset = float(bot_object["limitValue"].get("value", 0))
            limit_type = bot_object["limitValue"].get("type", "%")

            # Calculate LIMIT price for BO Entry
            if limit_type == "%":
                price = current_price * (1 - offset / 100) if transaction_type == "BUY" else current_price * (1 + offset / 100)
            else:
                price = current_price - offset if transaction_type == "BUY" else current_price + offset

            payload["orderType"] = "LIMIT"
            payload["productType"] = "BO"
            payload["price"] = round(price, 2)

            # --- Calculate BO Target Price ---
            target_pct = float(bot_object["boValues"].get("target", 0))
            if transaction_type == "BUY":
                bo_target = price + (target_pct * price / 100)
            else:
                bo_target = price - (target_pct * price / 100)
            payload["boProfitValue"] = round(bo_target, 2)

            # --- Calculate BO Stop Loss Price ---
            stop_pct = float(bot_object["boValues"].get("stopLoss", 0))
            if transaction_type == "BUY":
                bo_sl = price - (stop_pct * price / 100)
            else:
                bo_sl = price + (stop_pct * price / 100)
            payload["boStopLossValue"] = round(bo_sl, 2)

        # --- CO (Cover Order) ---
        elif order_mode == "CO":
            stop_loss_pct = float(bot_object["coValue"].get("stopLoss", 0))

            if transaction_type == "BUY":
                trigger_price = current_price - (stop_loss_pct * current_price / 100)
            else:
                trigger_price = current_price + (stop_loss_pct * current_price / 100)

            payload["orderType"] = "STOP_LOSS_MARKET"
            payload["productType"] = "CO"
            payload["triggerPrice"] = round(trigger_price, 2)

        # --- Manual Limit Order ---
        elif exec_type == "LIMIT":
            offset = float(bot_object["limitValue"].get("value", 0))
            limit_type = bot_object["limitValue"].get("type", "%")

            if limit_type == "%":
                price = current_price * (1 - offset / 100) if transaction_type == "BUY" else current_price * (1 + offset / 100)
            else:
                price = current_price - offset if transaction_type == "BUY" else current_price + offset

            payload["orderType"] = "LIMIT"
            payload["price"] = round(price, 2)

        # --- Market Order ---
        else:
            payload["orderType"] = "MARKET"

        return payload




    def get_option_by_offset(self,data, spot_price, option_side, range_offset):
        option_type = "CE" if option_side.upper() == "CALL" else "PE"
        today = datetime.today().date()

        # Step 1: Pick the nearest future expiry
        future_expiries = [
            expiry for expiry in data["expiries"]
            if datetime.strptime(expiry, "%Y-%m-%d").date() > today
        ]
        if not future_expiries:
            return None

        nearest_expiry = min(future_expiries, key=lambda x: datetime.strptime(x, "%Y-%m-%d"))
        options = data["expiries"].get(nearest_expiry, [])

        # Step 2: Build sorted strike -> option map
        strike_map = {
            item["strike_price"]: item.get(option_type)
            for item in options if option_type in item
        }
        sorted_strikes = sorted(strike_map.keys())
        if not sorted_strikes:
            return None

        # Step 3: Apply offset from nearest strike
        nearest_strike = min(sorted_strikes, key=lambda x: abs(x - spot_price.get("last_price")))
        idx = sorted_strikes.index(nearest_strike)
        target_idx = idx + range_offset

        if 0 <= target_idx < len(sorted_strikes):
            target_strike = sorted_strikes[target_idx]
            option_data = strike_map.get(target_strike)
            if option_data:
                return {
                    "expiry": nearest_expiry,
                    "strike_price": target_strike,
                    "option": option_data,
                    "underlying": data.get("underlying")
                }

        return None



    def get_revised_fno_data(self, sec_id: int, exchange_segment: str) -> dict:
        """
        Fetches the live last traded price for a given security ID and exchange segment.
        """
        try:
            # Step 1: Prepare the payload
            initial_quote_payload = {
                exchange_segment: [sec_id]
            }

            # Step 2: Call the live prices service
            current_prices_response = self.order_service.get_live_prices_multiple(initial_quote_payload)

            # Step 3: Extract and return data
            prices_dict = {}
            if current_prices_response:
                for segment, segment_data in current_prices_response.items():
                    for sec_id, price_info in segment_data.items():
                        last_price = price_info.get("lastPrice")
                        if last_price is not None:
                            prices_dict[int(sec_id)] = {
                                "last_price": last_price,
                                "exchange_segment": segment
                            }

            return prices_dict
        
        except Exception as e:
            Logger.error(f"get_revised_fno_data error: {e}")
            return {}
