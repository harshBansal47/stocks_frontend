import { apiRequest } from "../../services/api";

export const GetWatchListDhanFormat = async () => {
  return await apiRequest("GET", "api/get-watchlist-dhan_format");
};
export const GetAuthMe = async () => {
  return await apiRequest("GET", "api/auth/me");
};
export const GetBuckets = async () => {
  return await apiRequest("GET", "api/get-buckets");
};
export const GetBots = async () => {
  return await apiRequest("GET", "api/bots");
};
export const GetSidebarSetting = async (params) => {
  return await apiRequest("GET", "api/sidebar-settings", (params = params));
};
export const GetFilters = async () => {
  return await apiRequest("GET", "api/get-filters");
};
export const GetFetchVariableNames = async () => {
  return await apiRequest("GET", "api/get-filter-variables");
};
export const allUsers = async () => {
  return await apiRequest("GET", "api/users");
};
export const GetSearchInstruments = async (params) => {
  return await apiRequest("GET", "api/search-instruments-dhan", null, null, params);
}