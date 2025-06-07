import { useSidebarData } from "./hooks/useSidebarHook";
import toast, { Toaster } from "react-hot-toast";
import { useEffect } from "react";
import { X } from "lucide-react";
import { deleteBotAPI } from "./apis/delete";
import { stopOrderAPI } from "./apis/post";
import { useAuth } from "./features/AuthContext";
import { autoOrderAPI,getOrderStatusAPI} from "./apis/post";
import { useState } from "react";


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
    handleDeleteBot,
    autoOrderStatus,
    statusLoading,
    fetchAutoOrderStatus,
    setAutoOrderStatus
  } = useSidebarData();

  const {authorized,user,token} = useAuth()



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

  
  const handleStopAutoOrder = async () => {
    try {
      if (!authorized) return toast.error("User not logged in.");
      const res = await stopOrderAPI(user.userId);

      if (res.status === "success") {
        toast.success(res.message);
      } else {
        toast.error(res.message || "Failed to stop auto order.");
      }
    } catch (err) {
      console.error("Stop auto order failed:", err);
      toast.error("❌ Failed to stop auto order.");
    }
  };

  const handleAutoOrderPlacement = async () => {
    try {
      // const userId = localStorage.getItem("userId");
      if (!authorized) return toast.error("User not logged in.");
      if (!selectedBot) return toast.error("Please select a bot.");
      const autoOrderData = {
        userId: user.userId,
        selectedBot: selectedBot,
      };
      const res = await autoOrderAPI(autoOrderData);

      if (res.status === "success") {
        toast.success("✅ Auto order placement triggered!");
      } else {
        toast.error(res.message || "Failed to trigger order.");
      }

      const auto_order_response = await fetchAutoOrderStatus()

    
      if (auto_order_response && auto_order_response.status === "success") {
        setAutoOrderStatus(auto_order_response.message.is_running);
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

      <div className="pt-2 border-t mt-4">
  <div className="flex items-center justify-between">
    <div className="text-sm font-medium text-gray-700">
      Status:{" "}
      {statusLoading ? (
        <span className="text-yellow-600 animate-pulse">Checking...</span>
      ) : autoOrderStatus === true ? (
        <span className="text-green-600">✅ Running</span>
      ) : autoOrderStatus === false ? (
        <span className="text-red-600">❌ Stopped</span>
      ) : (
        <span className="text-gray-500">Unknown</span>
      )}
    </div>
    <button
      onClick={fetchAutoOrderStatus}
      className="text-sm text-blue-600 hover:underline"
    >
      🔄 Refresh
    </button>
  </div>
</div>

      <Toaster position="top-right" reverseOrder={false} />
    </div>

    
  );
}