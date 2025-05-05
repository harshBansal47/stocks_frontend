import { apiRequest } from "../../services/api";

export const GetTeams = async (captainId) => {
  return await apiRequest("GET", "get-team?captainId=" + captainId);
};
export const allUsers = async () => {
  return await apiRequest("GET", "api/users");
};
