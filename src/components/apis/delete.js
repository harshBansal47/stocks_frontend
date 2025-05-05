import { apiRequest } from "../../services/api";

export const deleteUserAPI = async (userId) => {
  return await apiRequest("DELETE", `api/users/${userId}`);
};

export const deleteBotAPI = async (data) => {
  return await apiRequest("POST", "api/order-settings/delete", data);
};
