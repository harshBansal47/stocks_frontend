import { apiRequest } from "../../services/api";

export const deleteUserAPI = async (userId) => {
  return await apiRequest("DELETE", `api/users/${userId}`);
};

export const deleteBotAPI = async (data) => {
  return await apiRequest("POST", "api/order-settings/delete", data);
};

export const deleteStockFromWatchList = async(data) =>{
  return await apiRequest("DELETE","api/remove-from-watchlist",data)
}

export const deleteBucketfromList = async(bucket) =>{
  return await apiRequest("DELETE","api/delete-bucket",null,null,{bucket})
}

export const deleteStockFromBucket = async(data) =>{
  return await apiRequest("DELETE","api/remove-stock-from-bucket",data)
}

export const removeFilterAPI = async (data) => {
  return await apiRequest("DELETE", `api/remove-filter`, data);
};