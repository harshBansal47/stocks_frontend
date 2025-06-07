import { useState } from "react";
import toast, { Toaster } from "react-hot-toast";
import { useSidebarData } from "./hooks/useSidebarHook";
import { saveOrderSettingsAPI } from "./apis/post";
import { useAuth } from "./features/AuthContext";

const SegmentedSelector = ({ options, value, onChange }) => (
  <div className="flex flex-wrap gap-2">
    {options.map((opt) => (
      <button
        key={opt}
        type="button"
        onClick={() => onChange(opt)}
        className={`px-4 py-1 rounded-lg border text-sm capitalize font-medium transition-all duration-200 ${value === opt
          ? "bg-blue-600 text-white border-blue-600 shadow-sm"
          : "bg-gray-100 text-gray-800 border-gray-300 hover:bg-gray-200"
          }`}
      >
        {opt.toUpperCase()}
      </button>
    ))}
  </div>
);

export default function OrderSettingsUI() {
  const [settingName, setSettingName] = useState("");
  const [orderType, setOrderType] = useState("Equity"); // Equity / Derivative
  const [subOrderType, setSubOrderType] = useState("Delivery"); // Delivery / Intraday

  const [buySell, setBuySell] = useState("Buy");
  const [orderExecType, setOrderExecType] = useState("Market");
  const [limitType, setLimitType] = useState("₹");
  const [limitValue, setLimitValue] = useState("");
  const [usagePercent, setUsagePercent] = useState(50);
  const [marginType, setMarginType] = useState("");

  const [psychLevel, setPsychLevel] = useState(false);
  const [orderMode, setOrderMode] = useState("CO");
  const [boTarget, setBoTarget] = useState("");
  const [boStopLoss, setBoStopLoss] = useState("");
  const [coStopLoss, setCoStopLoss] = useState("");
  const [autoIncrement, setAutoIncrement] = useState(false);

  const [optionType, setOptionType] = useState("Call");
  const [strikeDiff, setStrikeDiff] = useState(0);

  const [numLots, setNumLots] = useState("");
  const [maxAmountPerOrder, setMaxAmountPerOrder] = useState("");


  const [isLoading, setIsLoading] = useState(false);
  const { setBots, bots, refreshAll } = useSidebarData();

  const { authorized, user } = useAuth()

  const handleSubmit = async () => {
    const userId = user?.userId;
    if (!userId || !settingName.trim()) {
      toast.error("User ID and Setting Name are required.");
      return;
    }

    const payload = {
      userId,
      settingName,
      orderType,
      subOrderType,
      buySell,
      orderExecType,
      limitValue:
        orderExecType === "Limit"
          ? { type: limitType, value: limitValue }
          : null,
      usagePercent,
      ...(orderType === "Equity" &&
        subOrderType === "Intraday" && { marginType }),

      ...(
        orderType === "Equity" && { maxAmountPerOrder }
      ),

      ...(orderType === "Equity" &&
        subOrderType === "Intraday" && {
        psychLevel,
        autoIncrement,
        orderMode,
        boValues:
          orderMode === "BO"
            ? { target: boTarget, stopLoss: boStopLoss }
            : null,
        coValue: orderMode === "CO" ? { stopLoss: coStopLoss } : null,

      }),
      ...(orderType === "Derivative" && {
        optionType,
        strikeDiff,
        psychLevel,
        autoIncrement,
        orderMode,
        numLots,
        boValues:
          orderMode === "BO"
            ? { target: boTarget, stopLoss: boStopLoss }
            : null,
        coValue: orderMode === "CO" ? { stopLoss: coStopLoss } : null,
      }),
    };

    setIsLoading(true);
    try {
      const res = await saveOrderSettingsAPI(payload);
      if (res.status === "success") {
        toast.success(`✅ ${res.data.message}`);

        const id = res.data.id;
        const new_bot = { ...payload, id };

        setBots(prev => [...prev, new_bot]);
        await refreshAll();
      } else {
        toast.error(`❌ ${res.data.message}`);
      }
    } catch (err) {
      console.error("Error saving order setting:", err);
      toast.error("❌ Failed to save setting.");
    } finally {
      setIsLoading(false);
    }

  };

  return (
    <div className="sm:w-full lg:max-w-5xl mx-auto px-4 pb-6 sm:px-6 md:px-8  bg-white rounded-2xl shadow-md space-y-6">
      <Toaster position="top-right" reverseOrder={false} />
      <h2 className="text-2xl font-semibold text-gray-800">
        ⚙️ Configure Order Settings
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-12 gap-2">
        {/* Setting Name – normal width */}
        <div className="space-y-2 lg:col-span-4">
          <label className="block text-sm font-semibold text-gray-700">
            Setting Name
          </label>
          <input
            type="text"
            className="w-full p-2 border border-gray-300 rounded-md text-sm"
            placeholder="e.g., bot_setting_1"
            value={settingName}
            onChange={(e) => setSettingName(e.target.value)}
          />
        </div>

        {/* Buy/Sell – slightly narrower */}
        <div className="space-y-2 lg:col-span-3 mx-auto">
          <label className="block text-sm font-semibold text-gray-700">
            Buy or Sell
          </label>
          <SegmentedSelector
            options={["Buy", "Sell"]}
            value={buySell}
            onChange={setBuySell}
          />
        </div>

        {/* Order Type – slightly wider */}
        <div className="space-y-2 lg:col-span-5 pl-4">
          <label className="block text-sm font-semibold text-gray-700">
            Order Type
          </label>
          <SegmentedSelector
            options={["Equity", "Derivative"]}
            value={orderType}
            onChange={(opt) => {
              setOrderType(opt);
              setSubOrderType("Delivery"); // reset subOrderType on change
            }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">

        {/* Sub Order Type */}
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-gray-700">
            Order Subtype
          </label>
          <SegmentedSelector
            options={["Delivery", "Intraday"]}
            value={subOrderType}
            onChange={setSubOrderType}
          />
        </div>

        {/* Execution Type */}
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-gray-700">
            Execution Type
          </label>
          <SegmentedSelector
            options={["Market", "Limit"]}
            value={orderExecType}
            onChange={setOrderExecType}
          />
          {orderExecType === "Limit" && (
            <div className="flex gap-2 mt-2 items-center">
              <SegmentedSelector
                options={["%", "₹"]}
                value={limitType}
                onChange={setLimitType}
              />

              <input
                type="number"
                step="0.1"
                className="flex-1 border border-gray-300 rounded-md p-2 text-sm"
                placeholder="Enter limit value"
                value={limitValue}
                onChange={(e) =>
                  setLimitValue(parseFloat(e.target.value) || "")
                }
              />
            </div>
          )}
        </div>

        {/* Max Amount */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">
            Max Capital Usage
          </label>

          <div className="flex items-center justify-between text-sm text-gray-600">
            <span>Usage: {usagePercent}%</span>
            {/* <span>₹{capitalAmount.toLocaleString()}</span> */}
          </div>

          <input
            type="range"
            min="10"
            max="100"
            step="10"
            value={usagePercent}
            onChange={(e) => setUsagePercent(Number(e.target.value))}
            className="w-full accent-blue-600"
          />
        </div>

        {/* Equity Delivery - Margin */}
        {orderType === "Equity" && subOrderType === "Intraday" && (
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-gray-700">
              Margin
            </label>
            <SegmentedSelector
              options={["Margin"]}
              value={marginType}
              onChange={setMarginType}
            />
          </div>
        )}

        {/* Equity Intraday and Derivative Common Fields */}
        {(orderType === "Equity" && subOrderType === "Intraday") ||
          (orderType === "Derivative" && subOrderType === "Intraday") ? (
          <>
            {/* Order Mode BO/CO */}
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-gray-700">
                Order Mode
              </label>
              <SegmentedSelector
                options={["BO", "CO"]}
                value={orderMode}
                onChange={setOrderMode}
              />

              {orderMode === "BO" && (
                <div className="flex gap-2 mt-2">
                  <input
                    type="number"
                    step="0.1"
                    placeholder="Target %"
                    className="w-1/2 border p-2 rounded-md text-sm"
                    value={boTarget}
                    onChange={(e) =>
                      setBoTarget(parseFloat(e.target.value) || "")
                    }
                  />
                  <input
                    type="number"
                    step="0.1"
                    placeholder="Stop Loss %"
                    className="w-1/2 border p-2 rounded-md text-sm"
                    value={boStopLoss}
                    onChange={(e) =>
                      setBoStopLoss(parseFloat(e.target.value) || "")
                    }
                  />
                </div>
              )}

              {orderMode === "CO" && (
                <input
                  type="number"
                  step="0.1"
                  placeholder="Stop Loss %"
                  className="w-full border p-2 rounded-md text-sm mt-2"
                  value={coStopLoss}
                  onChange={(e) =>
                    setCoStopLoss(parseFloat(e.target.value) || "")
                  }
                />
              )}
            </div>

            {/* Psychological Level */}
            <div className="flex items-center gap-3 pt-4">
              <input
                type="checkbox"
                className="w-4 h-4"
                checked={psychLevel}
                onChange={() => setPsychLevel(!psychLevel)}
              />
              <label className="text-sm font-semibold text-gray-700">
                Enable Psychological Level
              </label>
            </div>

            {/* Auto Increment */}
            <div className="flex items-center gap-3 pt-2">
              <input
                type="checkbox"
                className="w-4 h-4"
                checked={autoIncrement}
                onChange={() => setAutoIncrement(!autoIncrement)}
              />
              <label className="text-sm font-semibold text-gray-700">
                Auto Increment Order
              </label>
            </div>
          </>
        ) : null}

        {/* Derivative Specific - Option Type / Strike Diff */}
        {orderType === "Derivative" && (
          <>
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-gray-700">
                Option Type
              </label>
              <SegmentedSelector
                options={["Call", "Put"]}
                value={optionType}
                onChange={setOptionType}
              />
            </div>
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-gray-700">
                Strike Price Difference
              </label>
              <select
                value={strikeDiff}
                onChange={(e) => setStrikeDiff(Number(e.target.value))}
                className="w-full border border-gray-300 rounded-md p-2 text-sm"
              >
                {Array.from({ length: 11 }, (_, i) => i - 5).map((val) => (
                  <option key={val} value={val}>
                    {val > 0
                      ? `+${val} (OTM)`
                      : val < 0
                        ? `${val} (ITM)`
                        : `0 (ATM)`}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}

        {orderType === "Derivative" ? (
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-gray-700">
              Number of Lots
            </label>
            <input
              type="number"
              min="1"
              step="1"
              className="w-full p-2 border border-gray-300 rounded-md text-sm"
              placeholder="e.g., 2"
              value={numLots}
              onChange={(e) => setNumLots(parseInt(e.target.value) || "")}
            />
          </div>
        ) : orderType === "Equity" ? (
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-gray-700">
              Max Amount per Order (₹)
            </label>
            <input
              type="number"
              min="0"
              step="100"
              className="w-full p-2 border border-gray-300 rounded-md text-sm"
              placeholder="e.g., 10000"
              value={maxAmountPerOrder}
              onChange={(e) =>
                setMaxAmountPerOrder(parseFloat(e.target.value) || "")
              }
            />
          </div>
        ) : null}

      </div>

      {/* Save Button */}
      <button
        className={`w-full mt-8 py-3 px-4 rounded-lg text-base font-semibold shadow transition-all duration-200 ${isLoading
          ? "bg-blue-400 cursor-not-allowed"
          : "bg-blue-600 hover:bg-blue-700 text-white"
          }`}
        onClick={handleSubmit}
        disabled={isLoading}
      >
        {isLoading ? "Saving..." : "💾 Save Order Setting"}
      </button>
    </div>
  );
}
