import { useEffect, useState, useCallback } from "react";
import toast from "react-hot-toast";
import {
  GetBots,
  GetBuckets,
  GetFilters,
  GetSidebarSetting,
} from "../apis/get";
import { sidebarSettingsAPI, getOrderStatusAPI } from "../apis/post";
import { autoRefreshAPI } from "../apis/post";
import { useAuth } from "../features/AuthContext";
import { deleteBotAPI } from "../apis/delete";

export const useSidebarData = () => {
  const { user, authorized } = useAuth();
  const userId = user?.userId;
  const [buckets, setBuckets] = useState([]);
  const [bots, setBots] = useState([]);
  const [filters, setFilters] = useState([]);
  const [autoOrderStatus, setAutoOrderStatus] = useState(null);
  const [statusLoading, setStatusLoading] = useState(false);

  const [autoRefresh, setAutoRefresh] = useState(30);
  const [selectedBuckets, setSelectedBuckets] = useState([]);
  const [selectedBot, setSelectedBot] = useState(null);
  const [selectedFilters, setSelectedFilters] = useState([]);

  const fetchSidebarData = async () => {

    if (!authorized) {
      toast.error("Unauthorized access.");
      return;
    }

    if (!userId) {
      toast.error("User ID not found.");
      return;
    }


    try {
      const [bucketsRes, botsRes, settingsRes, filtersRes, auto_order_service_response] = await Promise.all([
        GetBuckets(),
        GetBots({ user_id: userId }),
        GetSidebarSetting({ user_id: userId }),
        GetFilters(),
        getOrderStatusAPI({ user_id: user.userId })
      ]);

      if (bucketsRes?.status === "success") {
        setBuckets(bucketsRes.data || []);
      }

      if (botsRes?.status === "success") {
        setBots(botsRes.data || []);
      }

      if (filtersRes?.status === "success") {
        setFilters(filtersRes.data.filters || []);
      }

      if (settingsRes?.status === "success") {
        const settings = settingsRes.data || {};
        setSelectedBuckets(settings.selectedBuckets || []);
        setSelectedBot(settings.selectedBots?.[0] || null);
        setAutoRefresh(settings.autoRefresh || 30);
        setSelectedFilters(settings.selectedFilters || []);
      }

      if (auto_order_service_response?.status === "success") {
        setAutoOrderStatus(auto_order_service_response.message.is_running)
      }
    } catch (err) {
      console.error("❌ Sidebar fetch failed:", err);
      // toast.error("Failed to load sidebar data.");
    }
  };


  useEffect(() => {
    fetchSidebarData();
  }, [userId, authorized]);



  const fetchAutoOrderStatus = async () => {
    if (!authorized) {
      toast.error("User not logged in.");
      return;
    }

    setStatusLoading(true);
    try {
      const res = await getOrderStatusAPI({ user_id: user.userId });

      if (res.status === "success") {
        setAutoOrderStatus(res.message.is_running);
      } else {
        toast.error(res.status || "Failed to fetch status");
      }
    } catch (err) {
      console.error("Error fetching auto order status:", err);
      toast.error("❌ Failed to fetch status.");
    } finally {
      setStatusLoading(false);
    }
  };

  const handleDeleteBot = async (bot) => {
    try {

      if (!authorized) return toast.error("User not logged in.");
      const deleteBotData = {
        userId: userId,
        settingName: bot.settingName,
        bot_id: bot.id
      };
      const res = await deleteBotAPI(deleteBotData);

      console.log(res)
      if (res.status === "success") {
        console.log("bots",bots)
        // toast.success(`Deleted bot '${bot.settingName}'`);
        setBots((prev) =>
          prev.filter((b) => b.settingName !== bot.settingName)
        );

        console.log("bots",bots)
        if (selectedBot === bot.id) setSelectedBot(null); // deselect if needed
      }
    } catch (err) {
      console.error("Delete bot failed:", err);
      // toast.error("Failed to delete bot.");
    }
  };

  const submitBucketsAndBots = async () => {
    if (!authorized) {
      toast.error("User ID not found.");
      return;
    }

    try {
      const res = await sidebarSettingsAPI({
        userId,
        selectedBuckets,
        selectedBots: selectedBot ? [selectedBot] : [],
        selectedFilters,
      });



      if (res.status === "success") {
        // toast.success("Settings saved!");

        const { selectedBuckets, selectedBots, selectedFilters } =
          res.data || {};

        // ✅ Clear and reset all selections based on saved backend state
        setSelectedBuckets(selectedBuckets || []);
        setSelectedBot(selectedBots?.[0] || null); // Assuming single selection UI
        setSelectedFilters(selectedFilters || []);
      } else {
        toast.error(res.data.message || "Submit failed.");
      }
    } catch (err) {
      console.error("❌ Submit settings failed:", err);
      toast.error("Submit failed!");
    }
  };

  const submitAutoRefresh = async () => {
    try {
      if (!authorized) {
        toast.error("User ID not found.");
        return;
      }

      const res = await autoRefreshAPI({
        autoRefresh,
        userId
      });

      if (res.status === "success") {
        // toast.success("Auto-refresh updated!");
        setAutoRefresh(autoRefresh);
      } else {
        toast.error(res.data.message || "Submit failed.");
      }
    } catch (err) {
      console.error("❌ Auto-refresh update failed:", err);
      toast.error("Submit failed!");
    }
  };

  return {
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
    setSelectedFilters,
    setSelectedBuckets,
    submitBucketsAndBots,
    submitAutoRefresh,
    refreshAll: fetchSidebarData,
    handleDeleteBot,
    autoOrderStatus,
    setAutoOrderStatus,
    statusLoading,
    setStatusLoading,
    fetchAutoOrderStatus
  };
};
