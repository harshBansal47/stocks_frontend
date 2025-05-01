import { apiRequest } from "../../services/api"

export const createNewUser = async (data) => {
    return await apiRequest("POST", "api/create-user",data)
}