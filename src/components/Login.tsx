import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "./features/AuthContext";
import { login } from "./apis/login";
import CryptoJS from "crypto-js";
import { encryptData, decryptData } from "../utilities/cryptoUtils";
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
      const loginData = { username: email, password: password };
      const response = await login(loginData);
      console.log("Login response:", response.data);
      // localStorage.setItem("user", JSON.stringify(response.data));
      // localStorage.setItem("userId", response.data.userId);
      // localStorage.setItem("email", response.data.email);
      localStorage.setItem("token", response.data.token);
      // localStorage.setItem("role", response.data.role);
      const userData = {
        email: response.data.email,
        token: response.data.token,
        userId: response.data.userId,
        phone: response.data.phone,
        role: response.data.role,
      };
      // Save to localStorage
      const encryptedUserData = encryptData(userData);
      if (encryptedUserData) {
        localStorage.setItem("user", encryptedUserData);
      } else {
        console.error("Failed to encrypt user data.");
      }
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
          name="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your email"
          autoComplete="email"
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
            {showPassword ? "🙈" : "👁️"}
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
