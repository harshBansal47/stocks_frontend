import { apiRequest } from "../../services/api"

export const changePassword = async (data) => {
    return await apiRequest("POST", "api/change-password",data)
}