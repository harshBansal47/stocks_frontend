import { useEffect, useState } from "react";
import { Card, CardContent } from "./ui/card";
import { Button } from "./ui/button";
import { Trophy, Swords, Shield } from "lucide-react";
import { Link, NavLink } from "react-router-dom";
import { GetTournaments } from "./apis/get";
import { Loader } from "./Loader";
import { convertDate } from "../utilities/util";

// interface Tournament {
//   id: number;
//   name: string;
//   description: string;
//   prizePool: string;
//   date: string;
// }

// const tournaments: Tournament[] = [
//   { id: 1, name: "PUBG Pro League", description: "The biggest PUBG tournament of the year with top teams from around the world.", prizePool: "$500,000", date: "March 25, 2024" },
//   { id: 2, name: "Battle Royale Showdown", description: "An intense battle royale competition featuring skilled players.", prizePool: "$250,000", date: "April 10, 2024"},
//   { id: 3, name: "Survivor Series", description: "A survival-based tournament where strategy is key to victory.", prizePool: "$150,000", date: "May 5, 2024"}
// ];

export default function TournamentList() {
  const [selectedTournament, setSelectedTournament] = useState(null);
  const [tournamentList, setTournamentList] = useState([]);
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})


  useEffect(() => {
    let newErrors = {}
    const fetchTournaments = async () => {
        
      try {
        setLoading(true)
        const response = await GetTournaments()
        console.log(response);
        setTournamentList(response.tournaments)

      } catch (error) {
        console.error('Error fetching tournaments:', error);
        newErrors.error = error?.response?.data?.message ?? "Some Error";
        console.log(newErrors);
        setErrors(newErrors); // Correct state update
      }
      setLoading(false)
    };
    fetchTournaments();

  }, [])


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
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-900 p-6">
        {loading && <Loader />}
      {!selectedTournament ? (
        <div className="w-full max-w-3xl">
          <h1 className="text-4xl font-extrabold text-center text-white mb-6">🏆 Upcoming Tournaments</h1>
          <p className="text-center text-gray-400 mb-6">Explore and compete in the most exciting PUBG tournaments of the year!</p>
          {tournamentList.length == 0 && <p className="w-full text-center text-gray-400">No tournaments available.</p>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {tournamentList.length != 0 && (tournamentList.map((tournament) => (
              <div key={tournament.id} className="cursor-pointer" onClick={() => setSelectedTournament(tournament)}>
                <Card className="p-6 transition transform hover:scale-105 bg-gray-800 shadow-xl rounded-xl border border-gray-700 flex flex-col items-center text-center">
                <Trophy className="h-8 w-8 text-yellow-400" />
                  <CardContent>
                    <h3 className="text-2xl font-bold text-white mt-2">{tournament.name}</h3>
                    <p className="text-gray-300 mt-2">{tournament.description}</p>
                    <p className="text-yellow-400 font-semibold mt-2">🏆 Prize Pool: {tournament.prizePool}</p>
                    <p className="text-green-400 font-semibold mt-2">📅 Tournament Date: {convertDate(tournament.date)}</p>
                  </CardContent>
                </Card>
              </div>
            )))}
          </div>
        </div>
      ) : (
        <div className="w-full max-w-4xl p-10 bg-gray-800 text-white shadow-2xl rounded-2xl border border-gray-700">
          <h1 className="text-5xl font-extrabold text-center mb-6 flex justify-center items-center"><Trophy className="h-8 w-8 text-yellow-400" /> <span className="ml-3">{selectedTournament.name}</span></h1>
          <p className="text-lg text-gray-300 mb-6">{selectedTournament.description}</p>
          <p className="text-2xl text-yellow-400 font-bold text-center mb-3">🏆 Prize Pool: {selectedTournament.prizePool}</p>
          <p className="text-2xl text-green-400 font-bold text-center mb-6">📅 Tournament Date: {convertDate(selectedTournament.date)}</p>
          <div className="flex justify-center">
            <Button className="bg-blue-500 hover:bg-blue-600 px-8 py-3 text-lg font-semibold rounded-md shadow-md mr-10" onClick={() => setSelectedTournament(null)}>⬅ Back to Tournaments</Button>
            <NavLink to="/create-join-team" className="bg-green-500 hover:bg-green-600 px-8 py-3 text-lg font-semibold rounded-md shadow-md ml-10" onClick={() => setSelectedTournament(null)}>Create Or Join Team</NavLink>
          </div>
        </div>  
      )}
    </div>
  );
}
