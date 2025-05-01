import { apiRequest } from "../../services/api"

export const allUsers = async () => {
    return await apiRequest("GET", "api/users")
}