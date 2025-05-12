import { useEffect, useState, useCallback } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { host } from "../../utilities/util";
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
  const { user } = useAuth(); // Access the user from AuthContext
  const [buckets, setBuckets] = useState([]);
  const [bots, setBots] = useState([]);
  const [filters, setFilters] = useState([]);

  const [autoRefresh, setAutoRefresh] = useState(30);
  const [selectedBuckets, setSelectedBuckets] = useState([]);
  const [selectedBot, setSelectedBot] = useState(null); // Single select
  const [selectedFilters, setSelectedFilters] = useState([]);

  const userId = user?.userId; // Access the userId from the user object in AuthContext

  // Fetch all sidebar data (optimized single call point)
  const fetchSidebarData = useCallback(async () => {
    if (!userId) {
      toast.error("User ID not found.");
      return;
    }

    try {
      const [bucketsRes, botsRes, settingsRes, filtersRes] = await Promise.all([
        axios.get(`${host}get-buckets`),
        axios.get(`${host}bots`),
        axios.get(`${host}sidebar-settings`, { params: { user_id: userId } }),
        axios.get(`${host}get-filters`),
      ]);

      if (bucketsRes.data?.status === "success") {
        setBuckets(bucketsRes.data.data || []);
      }

      if (botsRes.data?.status === "success") {
        setBots(botsRes.data.data || []);
      }

      if (filtersRes.data?.status === "success") {
        setFilters(filtersRes.data.data.filters || []);
      }

      if (settingsRes.data?.status === "success") {
        const settings = settingsRes.data.data || {};
        setSelectedBuckets(settings.selectedBuckets || []);
        setSelectedBot(settings.selectedBots?.[0] || null);
        setAutoRefresh(settings.autoRefresh || 30);
        setSelectedFilters(settings.selectedFilters || []);
      }
    } catch (err) {
      console.error("❌ Sidebar fetch failed:", err);
      toast.error("Failed to load sidebar data.");
    }
  }, [userId]);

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
