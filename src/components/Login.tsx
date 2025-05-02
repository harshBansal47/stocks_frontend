import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "./features/AuthContext";
import { login } from "./apis/login";

export default function LoginScreen() {
  const navigate = useNavigate();
  const { token, user } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const validateEmail = (email: string) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  useEffect(() => {
    if (token && user) {
      navigate("/dashboard");
    }
  }, [token, user, navigate]);
  const data = {
    status: "success",
    message: "Login successfully.",
    data: {
      userId: "681217fa2f67c87225413e73",
      email: "carryadder@gmail.com",
      phone: "",
      role: "admin",
    },
  };
  const handleLoginRequest = async () => {
    setError("");

    if (!validateEmail(email)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }
    try {
      setLoading(true);
      // TODO: Replace with actual login logic, e.g., API call
      console.log("Logging in with:", { email, password });
      const loginData = { username: email, password: password };
      const response = await login(loginData);
      console.log("Login response:", response.data);
      localStorage.setItem("userId", response.data.userId);
      localStorage.setItem("email", response.data.email);
      localStorage.setItem("token", response.data.token);
      localStorage.setItem("role", response.data.role);
      if (response.expired) {
        localStorage.setItem("expired", response.expired);
      } else {
        localStorage.setItem("expired", "false");
      }

      // Simulate successful login
      setTimeout(() => {
        setLoading(false);
        navigate("/dashboard"); // Fake redirect
      }, 1000);
    } catch (err: any) {
      setLoading(false);
      setError("Login failed. Please check your credentials.");
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md bg-white shadow-xl rounded-xl p-8">
        <h2 className="text-2xl font-semibold text-center text-gray-800 mb-6">
          🔐 Welcome to{" "}
          <span className="text-indigo-700">waliachandan.com</span>
        </h2>

        {error && (
          <div className="bg-red-100 text-red-700 px-4 py-2 rounded mb-4 text-sm text-center border border-red-300">
            {error}
          </div>
        )}

        <label className="block text-sm text-gray-600 mb-2">Email</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your email"
          className="w-full border rounded px-3 py-2 mb-4 focus:outline-none focus:ring focus:border-gray-400"
        />

        <label className="block text-sm text-gray-600 mb-2">Password</label>
        <div className="relative mb-6">
          <input
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            className="w-full border rounded px-3 py-2 pr-10 focus:outline-none focus:ring focus:border-gray-400"
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-500"
            tabIndex={-1}
          >
            {showPassword ? (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" />
              </svg>
            ) : (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path d="M10 3C5 3 1.73 7.11.46 10c1.27 2.89 4.54 7 9.54 7s8.27-4.11 9.54-7c-1.27-2.89-4.54-7-9.54-7zm0 12a5 5 0 110-10 5 5 0 010 10z" />
                <path d="M10 7a3 3 0 100 6 3 3 0 000-6z" />
              </svg>
            )}
          </button>
        </div>

        <button
          onClick={handleLoginRequest}
          disabled={loading || !email || !password}
          className="w-full bg-indigo-600 text-white py-2 rounded hover:bg-indigo-700 transition disabled:opacity-50"
        >
          {loading ? "Logging in..." : "Login"}
        </button>
      </div>
    </div>
  );
}
