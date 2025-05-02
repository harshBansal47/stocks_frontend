import { apiRequest } from "../../services/api"

export const deleteUserAPI = async (userId) => {
    return await apiRequest("DELETE", `api/users/${userId}`)
}