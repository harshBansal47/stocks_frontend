import { apiRequest } from "../../services/api"

export const login = async (data) => {
    return await apiRequest("POST", "api/login",data)
}
