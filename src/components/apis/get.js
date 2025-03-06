import { apiRequest } from "../../services/api"

export const GetTeams = async (captainId) => {
    return await apiRequest("GET", "get-team?captainId="+captainId)
}

export const GetJoinedTeams = async (userId) => {
    return await apiRequest("GET", "get-join-team?userId="+userId)
}

export const GetRegistrationStep = async (userId) => {
    return await apiRequest("GET", "registration-status?userId="+userId)
}

export const GetTournaments = async () => {
    return await apiRequest("GET", "tournaments")
}

export const GetTournamentTeam = async (userId, tournament_id) => {
    return await apiRequest("GET", "tournament-register-status?userId="+userId+"&tournamentId="+tournament_id)
}