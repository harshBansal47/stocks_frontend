import { apiRequest } from "../../services/api"

export const PostSingUp = async (data) => {
    return await apiRequest("POST", "signup", data)
}

export const PostLogin = async (data) => {
    return await apiRequest("POST", "login", data)
}

export const PostLogout = async (data) => {
    return await apiRequest("POST", "logout", data)
}

export const PostRegister = async (data) => {
    return await apiRequest("POST", "register", data)
}

export const PostUploadProfile = async (data) => {
    return await apiRequest("POST", "upload-profile", data, {
        "Content-Type": "multipart/form-data",
    })
}
export const PostScreenshots = async (data) => {
    return await apiRequest("POST", "upload-screenshots", data, {
        "Content-Type": "multipart/form-data",
    })
}
export const PostScreenshotVerify = async (data) => {
    return await apiRequest("POST", "upload-screenshots-verify", data, {
        "Content-Type": "multipart/form-data",
    })
}

export const PostCreateTeam = async (data) => {
    return await apiRequest("POST", "create-team", data)
}

export const PostJoinTeam = async (data) => {
    return await apiRequest("POST", "join-team", data)
}

export const PostRegisterTournament = async (data) => {
    return await apiRequest("POST", "register-tournament", data)
}




export const PostStockAnalysis = async (data) => {
    return await apiRequest("POST", "stock-analysis", data)
}