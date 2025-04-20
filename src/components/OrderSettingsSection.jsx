import { useState } from "react";
import axios from "axios";
import { CalendarDays } from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import { host } from "../utilities/util";
import { useSidebarData } from "./hooks/useSidebarHook";

const entryPriceOptions = ["limit", "market", "%less", "₹less"];
const tradeSizeOptions = ["lot_size", "quantity", "amount", "max_lot"];
const optionTypes = ["itm", "otm"];
const strikeDirections = ["up", "down"];

export default function OrderSettingsSection() {
  const userId = localStorage.getItem("userId");
  const { refreshBots } = useSidebarData();
  const [settingName, setSettingName] = useState("");
  const [entryPrice, setEntryPrice] = useState("market"); // default changed to market
  const [entryValue, setEntryValue] = useState("");
  const [tradeSize, setTradeSize] = useState("lot_size");
  const [tradeValue, setTradeValue] = useState("");
  const [optionPositioning, setOptionPositioning] = useState("");
  const [strikeRateDirection, setStrikeRateDirection] = useState("up");
  const [strikeRateCount, setStrikeRateCount] = useState(1);
  const [stopLossType, setStopLossType] = useState("percentage");
  const [stopLoss, setStopLoss] = useState("");
  const [putCallRatio, setPutCallRatio] = useState("");
  const [psychologicalEnabled, setPsychologicalEnabled] = useState(false);
  const [targetType, setTargetType] = useState("percentage");
  const [targetValue, setTargetValue] = useState("");

  const saveSettings = async () => {
    if (!userId || !settingName.trim()) {
      toast.error("User ID and setting name are required.");
      return;
    }

    const payload = {
      userId,
      settingName: settingName.trim(),
      entryPrice,
      entryValue: ["%less", "limit", "₹less"].includes(entryPrice) ? entryValue : null,
      tradeSize,
      tradeValue,
      optionPositioning,
      strikeRateDirection,
      strikeRateCount,
      stopLossType,
      stopLoss,
      putCallRatio,
      psychologicalEnabled,
      targetType,
      targetValue
    };

    try {
      const res = await axios.post(`${host}order-settings/save`, payload);
      if (res.data.status === "success") {
        toast.success(`✅ '${settingName}' added to bots`);
        refreshBots();
      }
    } catch (err) {
      console.error("Error saving order settings:", err);
      toast.error("Failed to save settings.");
    }
  };

  const SegmentedSelector = ({ options, value, onChange }) => (
    <div className="flex flex-wrap gap-2">
      {options.map(opt => (
        <button
          key={opt}
          type="button"
          onClick={() => onChange(opt)}
          className={`px-3 py-1 rounded-md border text-sm capitalize ${
            value === opt
              ? "bg-blue-600 text-white border-blue-600"
              : "bg-white text-gray-800 border-gray-300 hover:bg-gray-100"
          }`}
        >
          {opt.replace("%", "% ").replace("less", "less from current")}
        </button>
      ))}
    </div>
  );

  return (
    <div className="bg-white rounded-2xl shadow p-5 space-y-6 w-full">
      <h2 className="text-lg font-semibold flex items-center">
        <CalendarDays className="mr-2 w-5 h-5" /> Order Settings
      </h2>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column */}
        <div className="space-y-6">
          {/* Setting Name */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">Setting Name</label>
            <input
              type="text"
              value={settingName}
              onChange={(e) => setSettingName(e.target.value)}
              placeholder="e.g., bot_setting_1"
              className="w-full border rounded-md p-2 text-sm"
            />
          </div>

          {/* Entry Price */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">Buy/Entry Price</label>
            <SegmentedSelector options={entryPriceOptions} value={entryPrice} onChange={setEntryPrice} />
            {["%less", "limit", "₹less"].includes(entryPrice) && (
              <input
                type="number"
                value={entryValue}
                onChange={e => setEntryValue(e.target.value)}
                placeholder={`Enter ${entryPrice === "%less" ? "% less" : entryPrice === "₹less" ? "₹ less" : "limit price"}`}
                className="w-full border rounded-md p-2 text-sm mt-2"
              />
            )}
          </div>

          {/* Trade Size */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">Trade Size</label>
            <SegmentedSelector options={tradeSizeOptions} value={tradeSize} onChange={setTradeSize} />
            {["quantity", "max_lot"].includes(tradeSize) && (
              <input
                type="number"
                value={tradeValue}
                onChange={e => setTradeValue(e.target.value)}
                placeholder={`Enter ${tradeSize.replace("_", " ")}`}
                className="w-full border rounded-md p-2 text-sm mt-2"
              />
            )}
          </div>

          {/* Option Positioning */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">Option Positioning</label>
            <SegmentedSelector options={optionTypes} value={optionPositioning} onChange={setOptionPositioning} />
            {optionPositioning && (
              <div className="flex gap-4 items-center pt-2">
                <label className="text-sm font-medium text-gray-700">Strike Rate</label>
                <SegmentedSelector options={strikeDirections} value={strikeRateDirection} onChange={setStrikeRateDirection} />
                <select
                  value={strikeRateCount}
                  onChange={e => setStrikeRateCount(Number(e.target.value))}
                  className="border rounded-md px-2 py-1 text-sm"
                >
                  {[...Array(8)].map((_, i) => (
                    <option key={i + 1} value={i + 1}>{i + 1}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Psychological Level */}
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={psychologicalEnabled}
              onChange={() => setPsychologicalEnabled(!psychologicalEnabled)}
              className="w-4 h-4"
            />
            <label className="text-sm text-gray-700">Enable Psychological Level</label>
          </div>
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          {/* Stop Loss */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">Stop Loss</label>
            <SegmentedSelector options={["percentage", "₹"]} value={stopLossType} onChange={setStopLossType} />
            <input
              type="number"
              value={stopLoss}
              onChange={e => setStopLoss(e.target.value)}
              placeholder={`Enter Stop Loss in ${stopLossType}`}
              className="w-full border rounded-md p-2 text-sm"
            />
          </div>

          {/* Put/Call Ratio */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">Put-Call Ratio (%)</label>
            <input
              type="number"
              value={putCallRatio}
              onChange={e => setPutCallRatio(e.target.value)}
              placeholder="e.g., 0.7"
              className="w-full border rounded-md p-2 text-sm"
            />
          </div>

          {/* Target */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">Target</label>
            <SegmentedSelector options={["percentage", "₹"]} value={targetType} onChange={setTargetType} />
            <input
              type="number"
              value={targetValue}
              onChange={e => setTargetValue(e.target.value)}
              placeholder={`Enter Target in ${targetType}`}
              className="w-full border rounded-md p-2 text-sm"
            />
          </div>

          {/* Save Button */}
          <div className="pt-2">
            <button className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md" onClick={saveSettings}>
              💾 Save Order Setting
            </button>
          </div>
        </div>
      </div>
      <Toaster position="top-right" reverseOrder={false} />
    </div>
  );
}
