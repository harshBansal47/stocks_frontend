import { useEffect, useState, useCallback } from "react";
import toast from "react-hot-toast";
import {
  GetBots,
  GetBuckets,
  GetFilters,
  GetSidebarSetting,
} from "../apis/get";
import { sidebarSettingsAPI } from "../apis/post";
import { autoRefreshAPI } from "../apis/post";
import { useAuth } from "../features/AuthContext";

export const useSidebarData = () => {
  const { user,authorized } = useAuth(); 
  const [buckets, setBuckets] = useState([]);
  const [bots, setBots] = useState([]);
  const [filters, setFilters] = useState([]);

  const [autoRefresh, setAutoRefresh] = useState(30);
  const [selectedBuckets, setSelectedBuckets] = useState([]);
  const [selectedBot, setSelectedBot] = useState(null); 
  const [selectedFilters, setSelectedFilters] = useState([]);

  const userId = user?.userId; 

  // Fetch all sidebar data (optimized single call point)
  const fetchSidebarData = useCallback(async () => {
    if (!userId) {
      toast.error("User ID not found.");
      return;
    }

    try {
      const [bucketsRes, botsRes, settingsRes, filtersRes] = await Promise.all([
        GetBuckets(),
        GetBots(),
        GetSidebarSetting({ user_id: userId }),
        GetFilters(),
      ]);

      console.log("bucketres",bucketsRes)
      console.log("botres",botsRes)
      console.log("sidebarres",settingsRes)
      console.log("filterres",filtersRes)

      if (bucketsRes?.status === "success") {
        setBuckets(bucketsRes.data || []);
      }

      if (botsRes.status === "success") {
        setBots(botsRes.data|| []);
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
    } catch (err) {
      console.error("❌ Sidebar fetch failed:", err);
      toast.error("Failed to load sidebar data.");
    }
  });

  useEffect(() => {
    fetchSidebarData();
  }, [fetchSidebarData]);

  const submitBucketsAndBots = async () => {
    if (!userId) {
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

      if (res.data?.status === "success") {
        toast.success("Settings saved!");

        const { selectedBuckets, selectedBots, selectedFilters } =
          res.data.data || {};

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
      if (!userId) {
        toast.error("User ID not found.");
        return;
      }

      const res = await autoRefreshAPI({
        autoRefresh,
        userId,
      });

      if (res.data?.status === "success") {
        toast.success("Auto-refresh updated!");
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
  };
};
