import { apiRequest } from "../../services/api";

export const login = async (data) => {
  return await apiRequest("POST", "api/login", data);
};
export const createNewUser = async (data) => {
  return await apiRequest("POST", "api/create-user", data);
};
export const PostStockAnalysis = async (data) => {
  return await apiRequest("POST", "stock-analysis", data);
};
export const saveFilterAPI = async (data) => {
  return await apiRequest("POST", `api/save-filter`, data);
};
export const addStocksToBucketAPI = async (data) => {
  return await apiRequest("POST", `api/add-to-bucket`, data);
};
export const addToWatchListDhanFormatAPI = async (data) => {
  return await apiRequest("POST", "api/add-to-watchlist-dhan_format", data);
};
export const applyFilterAPI = async (data) => {
  console.log("redss",data)
  return await apiRequest("POST", `api/apply-filters`, data);
};
export const autoOrderAPI = async (data) => {
  return await apiRequest("POST", "api/auto-order", data);
};

export const getOrderStatusAPI = async (data) => {
  return await apiRequest("POST", "api/auto-order/status", data);
};

export const autoRefreshAPI = async (data) => {
  return await apiRequest("POST", "api/auto-refresh", data);
};
export const changePassword = async (data) => {
  return await apiRequest("POST", "api/change-password", data);
};

export const createBucketAPI = async (data) => {
  return await apiRequest("POST", "api/create-bucket", data);
};
export const expiryListAPI = async (data) => {
  return await apiRequest("POST", "api/expiry-list", data);
};
export const setPinAPI = async (data) => {
  return await apiRequest("POST", "api/request-otp", data);
};
export const hasPinAPI = async (data) => {
  return await apiRequest("POST", "api/has-pin", data);
};
export const verifyPinAPI = async (data) => {
  return await apiRequest("POST", "api/request-otp", data);
};
export const requestOTPAPI = async (data) => {
  return await apiRequest("POST", "api/request-otp", data);
};
export const verifyOTPAPI = async (data) => {
  return await apiRequest("POST", "api/request-otp", data);
};
export const livePriceAPI = async (data) => {
  return await apiRequest("POST", "api/price", data);
};
export const optionChainAPI = async (data) => {
  return await apiRequest("POST", "api/option-chain", data);
};
export const placeOrderAPI = async (data) => {
  return await apiRequest("POST", "api/orders", data);
};
export const saveOrderSettingsAPI = async (data) => {
  return await apiRequest("POST", "api/order-settings/save", data);
};
export const stopOrderAPI = async (userId) => {
  return await apiRequest("POST", "api/auto-order/stop", userId);
};
export const saveTokenAPI = async (data) => {
  return await apiRequest("POST", "api/save-token", data);
};
export const sidebarSettingsAPI = async (data) => {
  return await apiRequest("POST", "api/sidebar-settings", data);
};
export const stockAnalysisAPI = async (data) => {
  return await apiRequest("POST", "api/stock-analysis", data);
};
