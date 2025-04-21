import { useSidebarData } from "./hooks/useSidebarHook";
import toast, { Toaster } from "react-hot-toast";
import axios from "axios";
import { host } from "../utilities/util";
import { useEffect } from "react";

export default function RightSidebar() {
  const {
    buckets,
    bots,
    filters,
    autoRefresh,
    setAutoRefresh,
    selectedBuckets,
    selectedBot,
    selectedFilters,
    setSelectedBot,
    setSelectedBuckets,
    setSelectedFilters,
    submitBucketsAndBots,
    submitAutoRefresh,
  } = useSidebarData();


  useEffect(() => {
    console.log("Buckets", selectedBuckets)
    console.log("Filters", selectedFilters)
  }, [selectedBuckets, selectedFilters])

  const handleAutoOrderPlacement = async () => {
    try {
      const userId = localStorage.getItem("userId");

      if (!userId) {
        toast.error("User not logged in.");
        return;
      }

      if (!selectedBot) {
        toast.error("Please select a bot.");
        return;
      }

      const res = await axios.post(`${host}auto-order`, {
        userId,
        selectedBots: [selectedBot],
      });

      if (res.data.status === "success") {
        toast.success("✅ Auto order placement triggered!");
      } else {
        toast.error(res.data.message || "Failed to trigger order.");
      }
    } catch (err) {
      console.error("Auto order placement failed:", err);
      toast.error("❌ Auto order failed.");
    }
  };

  return (
    <div className="w-full lg:w-[300px] bg-white shadow rounded-lg p-4 space-y-6 h-fit sticky top-4">
      {/* Buckets Section */}
      <div>
        <h3 className="font-semibold text-gray-800 mb-2">📦 Buckets</h3>
        <div className="space-y-2 max-h-40 overflow-auto">
          {buckets.map((bucket) => (
            <label key={bucket._id} className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={selectedBuckets.includes(bucket._id)}
                onChange={(e) => {
                  const updated = e.target.checked
                    ? [...selectedBuckets, bucket._id]
                    : selectedBuckets.filter((id) => id !== bucket._id);
                  setSelectedBuckets([...new Set(updated)]);
                }}
              />


              <span className="text-sm">{bucket.name}</span>
            </label>
          ))}

        </div>
      </div>

      {/* Bots Section */}
      <div>
        <h3 className="font-semibold text-gray-800 mb-2">🤖 Select Bot</h3>
        <div className="space-y-2 max-h-40 overflow-auto">
          {bots.map((bot) => (
            <label key={bot.id} className="flex items-center space-x-2">
              <input
                type="radio"
                name="selectedBot"
                value={bot.id}
                checked={selectedBot === bot.id}
                onChange={() => setSelectedBot(bot.id)}
              />
              <span className="text-sm">{bot.settingName}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Filters Section */}
      <div>
        <h3 className="font-semibold text-gray-800 mb-2">🧪 Filters</h3>
        <div className="space-y-2 max-h-40 overflow-auto">
          {filters.map((filter) => (
            <label key={filter._id} className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={selectedFilters.includes(filter._id)}
                onChange={(e) => {
                  const updated = e.target.checked
                    ? [...selectedFilters, filter._id]
                    : selectedFilters.filter((id) => id !== filter._id);
                  setSelectedFilters([...new Set(updated)]);
                }}
              />

              <span className="text-sm">
                {filter.function_name}
                {filter.is_group && (
                  <span className="text-xs text-gray-500 ml-1">(Group)</span>
                )}
              </span>
            </label>
          ))}

        </div>
      </div>

      {/* Submit Button */}
      <div className="space-y-2 pt-2">
        <button
          onClick={submitBucketsAndBots}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-md text-sm font-medium"
        >
          ✅ Submit Buckets, Bot & Filters
        </button>
      </div>

      {/* Auto Refresh */}
      <div>
        <h3 className="font-semibold text-gray-800 mb-2">⏱ Auto Refresh (sec)</h3>
        <input
          type="number"
          className="w-full border rounded px-3 py-1 text-sm"
          value={autoRefresh}
          onChange={(e) => setAutoRefresh(Number(e.target.value))}
          min={5}
        />
      </div>

      {/* Action Buttons */}
      <div className="space-y-2 pt-2">
        <button
          onClick={submitAutoRefresh}
          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-2 px-4 rounded-md text-sm font-medium"
        >
          🔄 Submit Auto Refresh
        </button>
        <button
          onClick={handleAutoOrderPlacement}
          className="w-full bg-green-600 hover:bg-green-700 text-white py-2 px-4 rounded-md text-sm font-medium"
        >
          🚀 Trigger Auto Order
        </button>
      </div>

      <Toaster position="top-right" reverseOrder={false} />
    </div>
  );
}