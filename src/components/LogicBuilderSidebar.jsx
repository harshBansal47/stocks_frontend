import { useSidebarData } from "./hooks/useSidebarHook";
import toast, { Toaster } from "react-hot-toast";
import axios from "axios";
import { host } from "../utilities/util";
import { useEffect } from "react";
import { X } from "lucide-react";
import { deleteBotAPI } from "./apis/delete";
import { stopOrderAPI } from "./apis/post";
import { autoOrderAPI } from "./apis/post";

export default function RightSidebar() {
  const {
    buckets,
    bots,
    setBots,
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

  // Generic Multi-Selection Cleaner
  function cleanSelected(selectedList, availableList, setSelected) {
    const availableIds = availableList.map((item) => item._id);
    const cleaned = selectedList.filter((id) => availableIds.includes(id));
    if (cleaned.length !== selectedList.length) {
      setSelected(cleaned);
    }
  }

  // Generic Single-Selection Cleaner
  function cleanSingleSelected(selectedId, availableList, setSelected) {
    const availableIds = availableList.map((item) => item._id || item.id);
    if (!availableIds.includes(selectedId)) {
      setSelected(null);
    }
  }

  // --- inside RightSidebar ---

  useEffect(() => {
    if (filters.length > 0 && selectedFilters.length > 0) {
      cleanSelected(selectedFilters, filters, setSelectedFilters);
    }
  }, [filters]);

  useEffect(() => {
    if (buckets.length > 0 && selectedBuckets.length > 0) {
      cleanSelected(selectedBuckets, buckets, setSelectedBuckets);
    }
  }, [buckets]);

  useEffect(() => {
    if (bots.length > 0 && selectedBot) {
      cleanSingleSelected(selectedBot, bots, setSelectedBot);
    }
  }, [bots]);

  useEffect(() => {
    console.log("Buckets", selectedBuckets);
    console.log("Filters", selectedFilters);
    console.log("bots", bots);
  }, [selectedBuckets, selectedFilters]);

  const handleDeleteBot = async (bot) => {
    try {
      const userId = localStorage.getItem("userId");
      if (!userId) return toast.error("User not logged in.");
      const deleteBotData = {
        userId: userId,
        settingName: bot.settingName,
      };
      const res = await deleteBotAPI(deleteBotData);
      if (res.data.status === "success") {
        toast.success(`Deleted bot '${bot.settingName}'`);
        setBots((prev) =>
          prev.filter((b) => b.settingName !== bot.settingName)
        );
        if (selectedBot === bot.id) setSelectedBot(null); // deselect if needed
      }
    } catch (err) {
      console.error("Delete bot failed:", err);
      toast.error("Failed to delete bot.");
    }
  };

  const handleStopAutoOrder = async () => {
    try {
      const userId = localStorage.getItem("userId");
      if (!userId) return toast.error("User not logged in.");
      const res = await stopOrderAPI(userId);

      if (res.data.status === "success") {
        toast.success("🛑 Auto order stopped!");
      } else {
        toast.error(res.data.message || "Failed to stop auto order.");
      }
    } catch (err) {
      console.error("Stop auto order failed:", err);
      toast.error("❌ Failed to stop auto order.");
    }
  };

  const handleAutoOrderPlacement = async () => {
    try {
      const userId = localStorage.getItem("userId");
      if (!userId) return toast.error("User not logged in.");
      if (!selectedBot) return toast.error("Please select a bot.");
      const autoOrderData = {
        userId: userId,
        selectedBot: selectedBot,
      };
      const res = await autoOrderAPI(autoOrderData);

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
            <div
              key={bot.id}
              className="flex items-center justify-between gap-2"
            >
              <label className="flex items-center space-x-2">
                <input
                  type="radio"
                  name="selectedBot"
                  value={bot.id}
                  checked={selectedBot === bot.id}
                  onChange={() => setSelectedBot(bot.id)}
                />
                <span className="text-sm">{bot.settingName}</span>
              </label>
              <button
                onClick={() => handleDeleteBot(bot)}
                className="text-red-500 hover:text-red-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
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
        <h3 className="font-semibold text-gray-800 mb-2">
          ⏱ Auto Refresh (sec)
        </h3>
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

        <button
          onClick={handleStopAutoOrder}
          className="w-full bg-red-600 hover:bg-red-700 text-white py-2 px-4 rounded-md text-sm font-medium"
        >
          🛑 Stop Auto Order
        </button>
      </div>

      <Toaster position="top-right" reverseOrder={false} />
    </div>
  );
}
