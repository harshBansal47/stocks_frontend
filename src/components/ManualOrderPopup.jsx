import { useState, useEffect, useRef } from "react";
import axios from "axios";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Tabs,
  Tab,
  Grid,
  Typography,
  TextField,
  MenuItem,
  Button,
  CircularProgress,
  FormHelperText,
} from "@mui/material";
import { host } from "../utilities/util";
import toast from "react-hot-toast";
import OptionChainTable from "./OptionChainComponents";
import { livePriceAPI } from "./apis/post";
import { expiryListAPI } from "./apis/post";
import { optionChainAPI } from "./apis/post";
import { placeOrderAPI } from "./apis/post";

const ORDER_TYPES = ["MARKET", "LIMIT", "STOP_LOSS", "STOP_LOSS_MARKET"];
const PRODUCT_TYPES = ["INTRADAY", "CNC", "MARGIN", "MTF", "BO"];
const VALIDITY_TYPES = ["DAY", "IOC"];
const TRANSACTION_TYPES = ["BUY", "SELL"];
const AMO_TIMES = ["", "PRE_OPEN", "OPEN", "OPEN_30", "OPEN_60"];

export default function ManualOrderPopup({ selectedStock, isOpen, onClose }) {
  const [tabIndex, setTabIndex] = useState(0);
  const [livePrice, setLivePrice] = useState(null);
  const hasFetchedRef = useRef(false);
  const [optionChain, setOptionChain] = useState(null);
  const [expiryList, setExpiryList] = useState([]);
  const [selectedExpiry, setSelectedExpiry] = useState("");
  const [form, setForm] = useState({
    transactionType: "BUY",
    orderType: "MARKET",
    productType: "INTRADAY",
    validity: "DAY",
    quantity: 1,
    price: "",
    triggerPrice: "",
    disclosedQuantity: "",
    afterMarketOrder: false,
    amoTime: "",
    boProfitValue: "",
    boStopLossValue: "",
    correlationId: Date.now().toString(),
    dhanClientId: "1000000003",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const fetchLivePrice = async (securityId) => {
    try {
      toast.loading("Fetching live price...", { id: "live-price" });
      const userId = localStorage.getItem("userId");
      const { data } = await livePriceAPI({ securityId, userId });
      const price = data.data?.price_data.lastPrice || null;
      setLivePrice(price);
      toast.success(`Live price: ₹${price}`, { id: "live-price" });
    } catch (err) {
      console.error("Failed to fetch live price", err);
      setLivePrice(null);
      toast.error("Failed to fetch live price", { id: "live-price" });
    }
  };

  const fetchOptionChain = async (expiry) => {
    try {
      const userId = localStorage.getItem("userId");
      const { data } = await optionChainAPI({
        securityId: selectedStock.security_id,
        userId,
        expiry,
      });
      setOptionChain(data?.data || null);
    } catch (err) {
      console.error("Failed to fetch option chain", err);
      setOptionChain(null);
    }
  };

  const fetchExpiryList = async () => {
    try {
      const userId = localStorage.getItem("userId");
      const { data } = await expiryListAPI({
        securityId: selectedStock.security_id,
        userId,
      });
      const expiries = data?.data || [];
      setExpiryList(expiries);
      if (expiries.length > 0) {
        setSelectedExpiry(expiries[0]);
        fetchOptionChain(expiries[0]);
      }
    } catch (err) {
      console.error("Failed to fetch expiry list", err);
      setExpiryList([]);
    }
  };

  useEffect(() => {
    if (isOpen && selectedStock?.security_id && !hasFetchedRef.current) {
      hasFetchedRef.current = true;
      fetchLivePrice(selectedStock.security_id);
      if (selectedStock?.fno_active) {
        fetchExpiryList();
      }
    }

    if (!isOpen) {
      hasFetchedRef.current = false;
      setLivePrice(null);
      setOptionChain(null);
      setExpiryList([]);
      setSelectedExpiry("");
      toast.dismiss();
    }
  }, [isOpen, selectedStock?.security_id]);

  useEffect(() => {
    if (
      ["LIMIT", "STOP_LOSS"].includes(form.orderType) &&
      livePrice &&
      !form.price
    ) {
      setForm((prev) => ({ ...prev, price: livePrice }));
    }
    if (
      ["STOP_LOSS", "STOP_LOSS_MARKET"].includes(form.orderType) &&
      livePrice &&
      !form.triggerPrice
    ) {
      setForm((prev) => ({ ...prev, triggerPrice: livePrice }));
    }
  }, [form.orderType, livePrice]);

  const handleChange = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const validateForm = () => {
    if (!form.quantity || form.quantity <= 0)
      return "Quantity must be positive.";
    if (["LIMIT", "STOP_LOSS"].includes(form.orderType) && !form.price)
      return "Price is required.";
    if (
      ["STOP_LOSS", "STOP_LOSS_MARKET"].includes(form.orderType) &&
      !form.triggerPrice
    )
      return "Trigger price is required.";
    if (form.productType === "BO") {
      if (!form.boProfitValue) return "BO Profit Value is required.";
      if (!form.boStopLossValue) return "BO Stop Loss Value is required.";
    }
    return "";
  };

  const handlePlaceOrder = async () => {
    const validationError = validateForm();
    if (validationError) {
      toast.error(validationError);
      return setError(validationError);
    }

    setLoading(true);
    setError("");

    try {
      const userId = localStorage.getItem("userId");
      const payload = {
        ...form,
        securityId: selectedStock.security_id,
        exchangeSegment: "NSE_EQ",
        userId: userId,
      };

      toast.loading("Placing order...", { id: "place-order" });
      const { data } = await placeOrderAPI(payload);

      toast.success("Order placed successfully!", { id: "place-order" });
      setTimeout(() => {
        onClose();
      }, 3000);
    } catch (err) {
      console.error("Order Failed", err);
      setError("Failed to place order.");
      toast.error("Order failed. Please try again.", { id: "place-order" });
    } finally {
      setLoading(false);
    }
  };

  const getColor = () => (form.transactionType === "BUY" ? "success" : "error");

  return (
    <Dialog open={isOpen} onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle>
        <Typography
          fontFamily="'Inter', sans-serif"
          fontSize={20}
          fontWeight={600}
          color={getColor()}
        >
          {form.transactionType} – {selectedStock.symbol}
        </Typography>
      </DialogTitle>

      <Tabs
        value={tabIndex}
        onChange={(e, val) => setTabIndex(val)}
        variant="fullWidth"
        indicatorColor="primary"
        textColor="primary"
        sx={{ fontFamily: "'Inter', sans-serif", fontSize: 14, mb: 2 }}
      >
        <Tab label="Order Info" sx={{ fontSize: 14 }} />
      </Tabs>

      <DialogContent dividers>
        {tabIndex === 0 && (
          <Grid container spacing={3}>
            <Grid item xs={6}>
              <TextField
                label="Live Price"
                value={livePrice !== null ? livePrice : "Fetching..."}
                fullWidth
                InputProps={{
                  readOnly: true,
                  style: { fontSize: 14, fontFamily: "'Inter', sans-serif" },
                }}
              />
            </Grid>

            <Grid item xs={6}>
              <TextField
                select
                label="Transaction"
                value={form.transactionType}
                onChange={(e) =>
                  handleChange("transactionType", e.target.value)
                }
                fullWidth
                color={getColor()}
                inputProps={{
                  style: { fontSize: 14, fontFamily: "'Inter', sans-serif" },
                }}
              >
                {TRANSACTION_TYPES.map((type) => (
                  <MenuItem key={type} value={type}>
                    {type}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid item xs={6}>
              <TextField
                select
                label="Order Type"
                value={form.orderType}
                onChange={(e) => handleChange("orderType", e.target.value)}
                fullWidth
                inputProps={{
                  style: { fontSize: 14, fontFamily: "'Inter', sans-serif" },
                }}
              >
                {ORDER_TYPES.map((type) => (
                  <MenuItem key={type} value={type}>
                    {type}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid item xs={6}>
              <TextField
                select
                label="Product"
                value={form.productType}
                onChange={(e) => handleChange("productType", e.target.value)}
                fullWidth
                inputProps={{
                  style: { fontSize: 14, fontFamily: "'Inter', sans-serif" },
                }}
              >
                {PRODUCT_TYPES.map((type) => (
                  <MenuItem key={type} value={type}>
                    {type}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid item xs={6}>
              <TextField
                select
                label="Validity"
                value={form.validity}
                onChange={(e) => handleChange("validity", e.target.value)}
                fullWidth
                inputProps={{
                  style: { fontSize: 14, fontFamily: "'Inter', sans-serif" },
                }}
              >
                {VALIDITY_TYPES.map((type) => (
                  <MenuItem key={type} value={type}>
                    {type}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid item xs={6}>
              <TextField
                label="Quantity"
                type="number"
                value={form.quantity}
                onChange={(e) => handleChange("quantity", e.target.value)}
                fullWidth
                inputProps={{
                  style: { fontSize: 14, fontFamily: "'Inter', sans-serif" },
                }}
              />
            </Grid>

            {form.orderType !== "MARKET" && (
              <Grid item xs={6}>
                <TextField
                  label="Price"
                  type="number"
                  value={form.price}
                  onChange={(e) => handleChange("price", e.target.value)}
                  fullWidth
                  inputProps={{
                    style: { fontSize: 14, fontFamily: "'Inter', sans-serif" },
                  }}
                />
              </Grid>
            )}

            {["STOP_LOSS", "STOP_LOSS_MARKET"].includes(form.orderType) && (
              <Grid item xs={6}>
                <TextField
                  label="Trigger"
                  type="number"
                  value={form.triggerPrice}
                  onChange={(e) => handleChange("triggerPrice", e.target.value)}
                  fullWidth
                  inputProps={{
                    style: { fontSize: 14, fontFamily: "'Inter', sans-serif" },
                  }}
                />
              </Grid>
            )}

            <Grid item xs={6}>
              <TextField
                label="Disclosed Qty"
                type="number"
                value={form.disclosedQuantity}
                onChange={(e) =>
                  handleChange("disclosedQuantity", e.target.value)
                }
                fullWidth
                inputProps={{
                  style: { fontSize: 14, fontFamily: "'Inter', sans-serif" },
                }}
              />
            </Grid>

            <Grid item xs={6}>
              <TextField
                select
                label="AMO Order"
                value={form.afterMarketOrder ? "Yes" : "No"}
                onChange={(e) =>
                  handleChange("afterMarketOrder", e.target.value === "Yes")
                }
                fullWidth
                inputProps={{
                  style: { fontSize: 14, fontFamily: "'Inter', sans-serif" },
                }}
              >
                <MenuItem value="No">No</MenuItem>
                <MenuItem value="Yes">Yes</MenuItem>
              </TextField>
            </Grid>

            {form.afterMarketOrder && (
              <Grid item xs={6}>
                <TextField
                  select
                  label="AMO Time"
                  value={form.amoTime}
                  onChange={(e) => handleChange("amoTime", e.target.value)}
                  fullWidth
                  inputProps={{
                    style: { fontSize: 14, fontFamily: "'Inter', sans-serif" },
                  }}
                >
                  {AMO_TIMES.map((time) => (
                    <MenuItem key={time} value={time}>
                      {time || "-- None --"}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
            )}

            {form.productType === "BO" && (
              <>
                <Grid item xs={6}>
                  <TextField
                    label="BO Profit Value"
                    type="number"
                    value={form.boProfitValue}
                    onChange={(e) =>
                      handleChange("boProfitValue", e.target.value)
                    }
                    fullWidth
                    inputProps={{
                      style: {
                        fontSize: 14,
                        fontFamily: "'Inter', sans-serif",
                      },
                    }}
                  />
                </Grid>
                <Grid item xs={6}>
                  <TextField
                    label="BO Stop Loss Value"
                    type="number"
                    value={form.boStopLossValue}
                    onChange={(e) =>
                      handleChange("boStopLossValue", e.target.value)
                    }
                    fullWidth
                    inputProps={{
                      style: {
                        fontSize: 14,
                        fontFamily: "'Inter', sans-serif",
                      },
                    }}
                  />
                </Grid>
              </>
            )}
          </Grid>
        )}

        {selectedStock?.fno_active && optionChain && (
          <OptionChainTable optionChain={optionChain} />
        )}

        {error && (
          <FormHelperText error sx={{ pt: 2 }}>
            {error}
          </FormHelperText>
        )}
      </DialogContent>

      <DialogActions sx={{ p: 3 }}>
        <Button
          onClick={onClose}
          disabled={loading}
          variant="outlined"
          color="inherit"
        >
          Cancel
        </Button>
        <Button
          onClick={handlePlaceOrder}
          disabled={loading}
          variant="contained"
          color={getColor()}
        >
          {loading ? <CircularProgress size={20} /> : "Place Order"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
