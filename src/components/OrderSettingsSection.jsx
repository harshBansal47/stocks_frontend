import React, { useState } from "react";
import axios from "axios";
import toast, { Toaster } from "react-hot-toast";
import { host } from "../utilities/util";
import { useSidebarData } from "./hooks/useSidebarHook";

const SegmentedSelector = ({ options, value, onChange }) => (
  <div className="flex flex-wrap gap-2">
    {options.map((opt) => (
      <button
        key={opt}
        type="button"
        onClick={() => onChange(opt)}
        className={`px-4 py-1 rounded-lg border text-sm capitalize font-medium transition-all duration-200 ${value === opt ? "bg-blue-600 text-white border-blue-600 shadow-sm" : "bg-gray-100 text-gray-800 border-gray-300 hover:bg-gray-200"
          }`}
      >
        {opt.toUpperCase()}
      </button>
    ))}
  </div>
);

export default function OrderSettingsUI() {
  const [settingName, setSettingName] = useState("");
  const [orderType, setOrderType] = useState("Delivery");
  const [intradaySubtype, setIntradaySubtype] = useState("Cash");

  // Common Fields
  const [buySell, setBuySell] = useState("Buy");
  const [orderExecType, setOrderExecType] = useState("Market");
  const [limitType, setLimitType] = useState("₹");
  const [limitValue, setLimitValue] = useState("");
  const [maxAmount, setMaxAmount] = useState("");
  const [marginType, setMarginType] = useState(""); 


  // Intraday Shared
  const [psychLevel, setPsychLevel] = useState(false);
  const [orderMode, setOrderMode] = useState("CO");
  const [boTarget, setBoTarget] = useState("");
  const [boStopLoss, setBoStopLoss] = useState("");
  const [coStopLoss, setCoStopLoss] = useState("");

  // Derivative Fields
  const [optionType, setOptionType] = useState("Call");
  const [strikeDiff, setStrikeDiff] = useState(0);

  const [isLoading, setIsLoading] = useState(false);
  const {setBots,bots} = useSidebarData()

  const handleSubmit = async () => {
    const userId = localStorage.getItem("userId");
    if (!userId || !settingName.trim()) {
      toast.error("User ID and Setting Name are required.");
      return;
    }

    const payload = {
      userId,
      settingName,
      orderType,
      buySell,
      orderExecType,
      limitValue: orderExecType === "Limit" ? { type: limitType, value: limitValue } : null,
      maxAmount,
      marginType,
      psychLevel,
      orderMode,
      boValues: orderMode === "BO" ? { target: boTarget, stopLoss: boStopLoss } : null,
      coValue: orderMode === "CO" ? { stopLoss: coStopLoss } : null,
      ...(orderType === "Intraday" && intradaySubtype === "Derivative" && {
        intradaySubtype,
        optionType,
        strikeDiff,
      }),
    };

    setIsLoading(true);
    try {
      const res = await axios.post(`${host}order-settings/save`, payload);
      if (res.data.status === "success") {
        toast.success(`✅ ${res.data.message}`);
        console.log("setting fetched",res.data.data)
        console.log("before",bots)
        setBots(prev => [...prev, res.data.data]);
        console.log("after",bots)
      } else {
        toast.error(`❌ ${res.data.message}`);
      }
    } catch (err) {
      console.error("Error saving order setting:", err);
      toast.error("❌ Failed to save setting.");
    }finally{
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 md:px-8 py-6 bg-white rounded-2xl shadow-md space-y-6">
      <Toaster position="top-right" reverseOrder={false} />
      <h2 className="text-2xl font-semibold text-gray-800">⚙️ Configure Order Settings</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-gray-700">Setting Name</label>
          <input
            type="text"
            className="w-full p-2 border border-gray-300 rounded-md text-sm"
            placeholder="e.g., bot_setting_1"
            value={settingName}
            onChange={(e) => setSettingName(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-semibold text-gray-700">Order Type</label>
          <SegmentedSelector options={["Delivery", "Intraday"]} value={orderType} onChange={setOrderType} />
        </div>

        {orderType === "Intraday" && (
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-gray-700">Intraday Subtype</label>
            <SegmentedSelector options={["Cash", "Derivative"]} value={intradaySubtype} onChange={setIntradaySubtype} />
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-gray-700">Buy or Sell</label>
          <SegmentedSelector options={["Buy", "Sell"]} value={buySell} onChange={setBuySell} />
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-semibold text-gray-700">Execution Type</label>
          <SegmentedSelector options={["Market", "Limit"]} value={orderExecType} onChange={setOrderExecType} />
          {orderExecType === "Limit" && (
            <div className="flex gap-2 mt-2 items-center">
              <SegmentedSelector options={["%", "₹"]} value={limitType} onChange={setLimitType} />
              <input
                type="number"
                className="flex-1 border border-gray-300 rounded-md p-2 text-sm"
                placeholder="Enter limit value"
                value={limitValue}
                onChange={(e) => setLimitValue(e.target.value)}
              />
            </div>
          )}
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-semibold text-gray-700">Max Amount per Security (₹)</label>
          <input
            type="number"
            className="w-full border border-gray-300 rounded-md p-2 text-sm"
            value={maxAmount}
            onChange={(e) => setMaxAmount(e.target.value)}
          />
        </div>

        {orderType === "Delivery" && (
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-gray-700">Margin Type</label>
            <SegmentedSelector options={["Margin", "MTF"]} value={marginType} onChange={setMarginType} />
          </div>
        )}

        {(orderType === "Intraday") && (
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-gray-700">Order Mode</label>
            <SegmentedSelector options={["BO", "CO"]} value={orderMode} onChange={setOrderMode} />
            {orderMode === "BO" && (
              <div className="flex gap-2 mt-2">
                <input type="number" placeholder="Target %" className="w-1/2 border p-2 rounded-md text-sm" value={boTarget} onChange={(e) => setBoTarget(e.target.value)} />
                <input type="number" placeholder="Stop Loss %" className="w-1/2 border p-2 rounded-md text-sm" value={boStopLoss} onChange={(e) => setBoStopLoss(e.target.value)} />
              </div>
            )}
            {orderMode === "CO" && (
              <input type="number" placeholder="Stop Loss %" className="w-full border p-2 rounded-md text-sm mt-2" value={coStopLoss} onChange={(e) => setCoStopLoss(e.target.value)} />
            )}
          </div>
        )}

        {(orderType === "Intraday") && (
          <div className="flex items-center gap-3 pt-4">
            <input type="checkbox" className="w-4 h-4" checked={psychLevel} onChange={() => setPsychLevel(!psychLevel)} />
            <label className="text-sm font-semibold text-gray-700">Enable Psychological Level</label>
          </div>
        )}

        {(orderType === "Intraday" && intradaySubtype === "Derivative") && (
          <>
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-gray-700">Option Type</label>
              <SegmentedSelector options={["Call", "Put"]} value={optionType} onChange={setOptionType} />
            </div>
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-gray-700">Strike Price Difference</label>
              <select
                value={strikeDiff}
                onChange={(e) => setStrikeDiff(Number(e.target.value))}
                className="w-full border border-gray-300 rounded-md p-2 text-sm"
              >
                {Array.from({ length: 11 }, (_, i) => i - 5).map((val) => (
                  <option key={val} value={val}>
                    {val > 0 ? `+${val} (OTM)` : val < 0 ? `${val} (ITM)` : `0 (ATM)`}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}
      </div>

      <button
        className={`w-full mt-8 py-3 px-4 rounded-lg text-base font-semibold shadow transition-all duration-200 ${isLoading ? "bg-blue-400 cursor-not-allowed" : "bg-blue-600 hover:bg-blue-700 text-white"}`}
        onClick={handleSubmit}
        disabled={isLoading}
      >
        {isLoading ? "Saving..." : "💾 Save Order Setting"}
      </button>
    </div>
  );
}
