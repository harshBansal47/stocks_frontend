import Navbar from "./Navbar";
import Footer from "./Footer";
import React, { useEffect } from "react";
import { Navigate, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "./features/AuthContext";
import Login from "./Login";


export default function Root() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  // if (!isAuthenticated) {
  //   navigate("/login");
  // }

  // useEffect(() => {
  //   if (!isAuthenticated) {
  //     navigate("/login", { replace: true });
  //   }
  // }, [isAuthenticated, navigate]);

  // if (!isAuthenticated) return null;
  return (
    <>
      <Navbar />
      <div id="detail">
      {/* <Outlet /> */}
      </div>
      <Outlet />
      <Footer />
    </>
  );
}