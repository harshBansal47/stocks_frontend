import { apiRequest } from "../../services/api"

export const PostStockAnalysis = async (data) => {
    return await apiRequest("POST", "stock-analysis", data)
}