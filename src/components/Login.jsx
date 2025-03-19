import { Link, useNavigate } from 'react-router-dom';
import { useState } from "react";
import { Card, CardContent } from "./ui/card";
import { Input } from "./ui/input";
import { Button } from "./ui/button";
import { Label } from "./ui/label";
import { IsNull, localStoreObjects } from "../utilities/util";
import { Loader } from './Loader';
import { useAuth } from './features/AuthContext';

export default function Login() {

  const { isAuthenticated, login, logout } = useAuth();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    username: "",
    password: "",
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const validateForm = () => {
    let newErrors = {};
    setErrors(newErrors);
    if (!formData.username) newErrors.username = "Username is required";
    if (!formData.password) newErrors.password = "Password is required";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (validateForm()) {
      console.log("Login Submitted", formData);
      try {
        if (IsNull(formData.username)) {
          setErrors({ error: "Username is required" });
          return;
        }
        if (IsNull(formData.password)) {
          setErrors({ error: "Password is required" });
          return;
        }

        if (formData.username == "admin" & formData.password == "walia@123") {
          localStorage.setItem(localStoreObjects.userId, "admin")
          setSubmitted(true);
          login();
          navigate("/");
        }
        else {
          setErrors({ error: "Invalid Credentials" });
          return;
        }
      } catch (error) {
        console.error("Login failed:", error.response?.data?.message || error.message);
        setErrors({ error: error.response?.data?.message || "An error occurred. Please try again." });
      }
      setLoading(false);

    }
  };


  if ((errors?.error && typeof errors.error === "string" && errors.error.includes("not found"))) {
    return <div className="flex items-center justify-center min-h-screen bg-gray-900">
      <Card className="w-full max-w-md p-6 bg-gray-800 text-white shadow-lg rounded-2xl mt-10 mb-10 m-5">
        <CardContent>
          <h2 className="text-2xl font-bold text-center mb-4">Please Sign up</h2>
          <p className="text-red-500 text-center">{errors.error}</p>
          {errors.error && (<div>
            <div className="w-full text-center mt-10 ">

              <Link to="/signup" className="w-full text-center bg-green-500 hover:bg-green-900 hover:text-gray-300 mt-10 p-3 rounded-md cursor-pointer">Sign up Now !</Link>
            </div>
          </div>

          )}
        </CardContent>
      </Card>
    </div>
  }

  if (errors?.error) {

    return <div className="flex items-center justify-center min-h-screen bg-gray-900">
      <Card className="w-full max-w-md p-6 bg-gray-800 text-white shadow-lg rounded-2xl mt-10 mb-10 m-5">
        <CardContent>
          <h2 className="text-2xl font-bold text-center mb-4">Please Try Again In Sometime.</h2>
          {errors.error && (<div>
            <p className="text-red-500 text-center">{errors.error}</p>
            <div className="w-full text-center mt-10 ">
              <Link to="/login" className="w-full text-center bg-green-500 hover:bg-green-900 hover:text-gray-300 mt-10 p-3 rounded-md cursor-pointer" onClick={() => { validateForm() }}>Try Again !</Link>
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
      <Card className="w-full max-w-md p-6 bg-gray-800 text-white shadow-lg rounded-2xl mt-20 mb-20 m-5">
        <CardContent>
          <h2 className="text-2xl font-bold text-center mb-4">Login</h2>
          {submitted ? (
            <div>

              <p className="text-green-400 text-center">Login successful!</p>
              <p className="text-gray-300 text-center">Redirecting... </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label className="text-gray-300" htmlFor="email">Username</Label>
                <Input id="username" name="username" value={formData.username} onChange={handleChange} placeholder="Enter your username or email" className={`text-gray-900`} />
                {errors.username && <p className="text-red-500 text-sm">{errors.username}</p>}
              </div>
              <div>
                <Label className="text-gray-300" htmlFor="password">Password</Label>
                <Input id="password" name="password" type="password" value={formData.password} onChange={handleChange} placeholder="Enter your password" className={`text-gray-900`} />
                {errors.password && <p className="text-red-500 text-sm">{errors.password}</p>}
              </div>
              <Button type="submit" className="w-full bg-blue-500 hover:bg-blue-600">Login</Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
