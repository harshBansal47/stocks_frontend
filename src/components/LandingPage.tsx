import React from "react";
import { Link } from "react-router-dom";

const LandingPage: React.FC = () => {
  return (
    <div className="bg-gray-900 text-white min-h-screen">
      {/* Hero Section */}
      <div className="flex flex-col items-center justify-center text-center py-20 px-6">
        <h1 className="text-4xl md:text-6xl font-bold text-blue-400">
          Welcome to HMG x Tournaments
        </h1>
        <p className="mt-4 text-lg md:text-xl text-gray-400">
          Compete with the best and become the **Champion!**
        </p>

        <div className="mt-6 space-x-4">
          <Link
            to="/register"
            className="px-6 py-3 bg-green-500 hover:bg-green-600 text-white font-semibold rounded-lg shadow-md transition"
          >
            Register Now
          </Link>
          <Link
            to="/create-join-team"
            className="px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white font-semibold rounded-lg shadow-md transition"
          >
            Create/Join Team
          </Link>
        </div>
      </div>

      {/* Features Section */}
      <div className="container mx-auto px-6 py-12">
        <h2 className="text-3xl font-semibold text-center text-blue-400">Why Join Us?</h2>

        <div className="grid md:grid-cols-3 gap-8 mt-8">
          <div className="p-6 bg-gray-800 rounded-lg shadow-md text-center">
            <h3 className="text-xl font-bold text-green-400">🔥 Competitive Matches</h3>
            <p className="mt-2 text-gray-400">Face off against top-tier players in intense BGMI battles.</p>
          </div>
          <div className="p-6 bg-gray-800 rounded-lg shadow-md text-center">
            <h3 className="text-xl font-bold text-yellow-400">🏆 Big Prize Pools</h3>
            <p className="mt-2 text-gray-400">Win cash prizes, in-game rewards, and exclusive tournament trophies.</p>
          </div>
          <div className="p-6 bg-gray-800 rounded-lg shadow-md text-center">
            <h3 className="text-xl font-bold text-red-400">🎮 Play with Friends</h3>
            <p className="mt-2 text-gray-400">Create or join a team and dominate the leaderboards.</p>
          </div>
        </div>
      </div>

    </div>
  );
};

export default LandingPage;
