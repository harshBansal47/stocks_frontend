import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from "react";
import { Card, CardContent } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { PostCreateTeam, PostJoinTeam, PostRegisterTournament } from "./apis/post";
import { Loader } from "./Loader";
import { Link } from "react-router-dom";
import { GetJoinedTeams, GetTeams, GetTournamentTeam, GetTournaments } from "./apis/get";
import { localStoreObjects } from "../utilities/util";


export function CreateJoinTeam() {
    const navigate = useNavigate()
    const [selectedOption, setSelectedOption] = useState(null);
    const [teamName, setTeamName] = useState("");
    const [teamCode, setTeamCode] = useState("");
    const [teamCreated, setTeamCreated] = useState(false);
    const [generatedTeamCode, setGeneratedTeamCode] = useState(null);
    const [teamMembers, setTeamMembers] = useState([]);
    const [errors, setErrors] = useState({})
    const [loading, setLoading] = useState(false)
    const [createTeamText, setCreateTeamText] = useState("Create")
    const [userId, setUserId] = useState(null)
    const [registerTournamentBtn, setRegisterTournamentBtn] = useState(false)
    const [showTournamentModal, setShowTournamentModal] = useState(false); // ✅ Modal State
    const [tournaments, setTournaments] = useState([]);


    useEffect(() => {
        let _userId = localStorage.getItem(localStoreObjects.userId)

        if (_userId) {
            setUserId(_userId)
        } else {
            localStorage.removeItem(localStoreObjects.userId)
            localStorage.removeItem(localStoreObjects.bgmiProfile)
            localStorage.removeItem(localStoreObjects.profilePic)
            localStorage.removeItem(localStoreObjects.step)
            navigate('/login')
            window.location.reload()
        }

    }, []);

    const fetchAvailableTournaments = async () => {
        try {
            setLoading(true);
            const response = await GetTournaments(); // Fetch available tournaments
            setTournaments(response.tournaments); // Store tournaments in state
            setShowTournamentModal(true); // Show modal
        } catch (error) {
            console.error("Error fetching tournaments:", error);
        } finally {
            setLoading(false);
        }
    };

    const validateFormCreate = () => {
        let newErrors = {};
        if (!teamName) newErrors.teamName = "Team Name is required";

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const validateFormJoin = () => {
        let newErrors = {};
        if (!teamCode) newErrors.teamCode = "Team Code is required";

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleCreateTeam = async (e) => {
        e.preventDefault();
        let newErrors = {};
        setLoading(true);

        try {

            if (validateFormCreate()) {
                const data = { teamName: teamName, captainId: userId }
                const response = await PostCreateTeam(data)
                console.log(response)
                const newTeamCode = response.teamCode
                setGeneratedTeamCode(newTeamCode);
                setTeamCreated(true);
                setTeamMembers(response.members.members); // Captain is first member
            }
        } catch (error) {
            console.log("Error occurred:", error);
            newErrors.error = error?.response?.data?.message ?? "Some Error";
            console.log(newErrors);
            setErrors(newErrors); // Correct state update
        }
        setLoading(false);
    };

    const fetchTeams = async () => {
        if (!teamCreated) {
            try {
                setLoading(true);
                const response = await GetTeams(userId)
                console.log(response)
                const newTeamCode = response.teamCode
                const members = response.members.members
                setGeneratedTeamCode(newTeamCode);
                setTeamCreated(true);
                setCreateTeamText("View")
                setTeamMembers(members); // 
                return true
            } catch {
                setCreateTeamText("Create")
                return false
            } finally {
                setLoading(false);
            }
        }
    };
    
    const getTournamentTeams = async () => {
            try {
                setLoading(true);
                const response = await GetTournamentTeam(userId, 1)
                console.log(response)
                setRegisterTournamentBtn(true)
                return true
            } catch {
                setRegisterTournamentBtn(false)
                return false
            } finally {
                setLoading(false);
            }
    };

    const handleJoinTeam = async (e) => {
        e.preventDefault();
        let newErrors = {};

        setLoading(true);

        try {

            if (validateFormJoin()) {
                const data = { userId: userId, teamCode: teamCode }
                const response = await PostJoinTeam(data)
                console.log(response)
                setGeneratedTeamCode(teamCode);
                setTeamCreated(true);
                setTeamMembers([{ id: 1, name: "Captain (You)" }]); // Captain is first member
            }
        } catch (error) {
            console.log("Error occurred:", error);
            newErrors.error = error?.response?.data?.message ?? "Some Error";
            console.log(newErrors);
            setErrors(newErrors); // Correct state update
        }
        setLoading(false);
    };

    const hanldeRegisterButton = async () => {
        await fetchAvailableTournaments()
    }

    const handleRegisterTournament = async (e, tournamentId) => {
        e.preventDefault();
        let newErrors = {};
        if (registerTournamentBtn) {
            console.log("already registered")
            return;
        }
        
        setLoading(true);

        try {
            const data = { captainId: userId, tournamentId: tournamentId }
            const response = await PostRegisterTournament(data)
            console.log(response)
            setShowTournamentModal(false); 
        } catch (error) {
            console.log("Error occurred:", error);
            newErrors.error = error?.response?.data?.message ?? "Some Error";
            console.log(newErrors);
            setErrors(newErrors); // Correct state update
            setShowTournamentModal(false);
        }
        setLoading(false);
        getTournamentTeams();
    };

    const OnClickCreateTeam = async (e) => {
        const team_details = await fetchTeams()
        if (team_details) {
            const regis = await getTournamentTeams();
            console.log("fetch details", team_details)
            return;
        }
        else {
            setSelectedOption("create")
            console.log("create team")
        }
    }

    const OnClickJoinTeam = async (e) => {
        const team_details = await fetchTeams()
        // const join_details = await fetchJoinedTeams()
        if (team_details) {
            const regis = await getTournamentTeams();
            console.log("fetch details", team_details)
            return;
        }
        else {
            setSelectedOption("join")
            console.log("join team")
        }
    }



    if (errors?.error) {
        return <div className="flex items-center justify-center min-h-screen bg-gray-900">
            <Card className="w-full max-w-md p-6 bg-gray-800 text-white shadow-lg rounded-2xl mt-10 mb-10 m-5">
                <CardContent>
                    <h2 className="text-2xl font-bold text-center mb-4">Please Try Again In Sometime.</h2>
                    {errors.error && (<div>
                        <p className="text-red-500 text-center">{errors.error}</p>
                        <div className="w-full text-center mt-10 ">

                            <Link to="#" className="w-full text-center bg-green-500 hover:bg-green-900 hover:text-gray-300 mt-10 p-3 rounded-md cursor-pointer" onClick={() => { setErrors({}) }}>Try Again !</Link>
                        </div>
                    </div>

                    )}
                </CardContent>
            </Card>
        </div>
    }

    return (
        <div className="flex items-center justify-center min-h-screen bg-gray-900">
            {loading && <Loader />}
            <Card className="w-full max-w-lg p-6 bg-gray-800 text-white shadow-lg rounded-2xl m-5">
                <CardContent>
                    <h2 className="text-2xl font-bold text-center mb-4">Create or Join a Team</h2>

                    {!selectedOption ? (
                        <div className="space-y-4">
                            <Button onClick={OnClickCreateTeam} className="w-full bg-green-500 hover:bg-green-600">
                                {createTeamText} Team
                            </Button>
                            {!teamCreated && <Button onClick={OnClickJoinTeam} className="w-full bg-blue-500 hover:bg-blue-600">
                                Join Team
                            </Button>}
                        </div>
                    ) : selectedOption === "create" && !teamCreated ? (
                        <div>
                            <h2 className="text-xl text-center mt-4 mb-4">Create a Team</h2>
                            <form onSubmit={handleCreateTeam} className="space-y-4">
                                <div>
                                    <Label className="block mb-1">Team Name</Label>
                                    <Input
                                        type="text"
                                        value={teamName}
                                        onChange={(e) => setTeamName(e.target.value)}
                                        placeholder="Enter team name"
                                        required
                                        className="w-full p-2 bg-gray-700 border border-gray-600 rounded-lg"
                                    />
                                </div>
                                <Button type="submit" className="w-full bg-green-500 hover:bg-green-600">
                                    Create Team
                                </Button>
                                <Button onClick={() => setSelectedOption(null)} className="w-full bg-gray-600 hover:bg-gray-700 mt-2">
                                    Back
                                </Button>
                            </form>
                        </div>
                    ) : selectedOption === "create" && teamCreated ? (
                        <div>
                            <h2 className="text-xl text-center mt-4 mb-4">Team Created Successfully! 🎉</h2>
                            <p className="text-center mb-2">Share the team code with your friends to join:</p>
                            <div className="text-center text-lg font-semibold bg-gray-700 p-2 rounded-lg">{generatedTeamCode}</div>

                            <h3 className="text-lg font-semibold mt-4">Team Members:</h3>
                            <ul className="mt-2 bg-gray-700 p-3 rounded-lg">
                                {teamMembers.map((member, index) => (
                                    <li key={index} className="border-b border-gray-600 py-2">
                                        {member}
                                    </li>
                                ))}
                            </ul>

                            <Button className={`w-full mt-4 ${registerTournamentBtn ? "bg-gray-500 hover:bg-gray-600 opacity-50 cursor-not-allowed" : "bg-yellow-500 hover:bg-yellow-600"}`} onClick={hanldeRegisterButton}>{registerTournamentBtn ? "Registered" : "Register for Tournament"}</Button>
                            <Button onClick={() => setSelectedOption(null)} className="w-full bg-gray-600 hover:bg-gray-700 mt-2">
                                Back to Home
                            </Button>
                        </div>
                    ) : (
                        <div>
                            <h2 className="text-xl text-center mt-4 mb-4">Join a Team</h2>
                            <form onSubmit={handleJoinTeam} className="space-y-4">
                                <div>
                                    <Label className="block mb-1">Team Code</Label>
                                    <Input
                                        type="text"
                                        value={teamCode}
                                        onChange={(e) => setTeamCode(e.target.value)}
                                        placeholder="Enter team code"
                                        required
                                        className="w-full p-2 bg-gray-700 border border-gray-600 rounded-lg"
                                    />
                                </div>
                                <Button type="submit" className="w-full bg-blue-500 hover:bg-blue-600">
                                    Join Team
                                </Button>
                                <Button onClick={() => setSelectedOption(null)} className="w-full bg-gray-600 hover:bg-gray-700 mt-2">
                                    Back
                                </Button>
                            </form>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* ✅ Tournament Modal */}
            {showTournamentModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
                    <div className="bg-gray-800 text-white p-6 rounded-lg w-96 shadow-lg">
                        <h2 className="text-2xl font-bold text-center mb-4">Available Tournaments</h2>
                        {tournaments.length > 0 ? (
                            <ul className="space-y-2">
                                {tournaments.map((tournament) => (
                                    <li key={tournament.id} className="p-3 bg-gray-700 rounded-lg flex justify-between">
                                        <span>{tournament.name}</span>
                                        {/* <span>{tournament.prizePool}</span> */}
                                        {/* <span>{tournament.date}</span> */}
                                        <Button
                                            className="bg-blue-500 hover:bg-blue-600 px-3 py-1 rounded-md"
                                            onClick={(e) => handleRegisterTournament(e, tournament.id)}
                                        >
                                            Register
                                        </Button>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="text-center text-gray-400">No tournaments available</p>
                        )}

                        <Button
                            className="w-full bg-red-500 hover:bg-red-600 mt-4"
                            onClick={() => setShowTournamentModal(false)}
                        >
                            Close
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );
}