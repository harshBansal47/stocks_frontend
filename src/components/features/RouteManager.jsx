import {createBrowserRouter,createRoutesFromElements,Navigate,Outlet,Route, RouterProvider,} from "react-router-dom";
import { useAuth } from "./AuthContext";
import NotFound from "../ErrorPage";
import LandingPage from "../LandingPage";
import ManageUsers from "../ManageUsers";
import ProfessionalInterface from "../../pages/MainPage";
import FilterInterface from "../../pages/LogicBuilder";
import LoginScreen from "../Login";

const Protected = () => {
    const { authorized, loading } = useAuth();
    if (loading) return <div>Loading...</div>; 
    return authorized ? <Outlet /> : <Navigate to="/login" />;
};
  
const router = createBrowserRouter(
    createRoutesFromElements(
        <Route path="/" errorElement={<NotFound/>}>
            {/* Public Routes */}
            <Route index element={<LandingPage />} />
            <Route path="login" element={<LoginScreen/>} />

            {/* Protected Routes */}
            <Route element={<Protected />}>
                <Route path="logic-builder" element={<FilterInterface />} />
                <Route path="dashboard" element={<ProfessionalInterface />} />
                <Route path="manage-users" element={<ManageUsers />} />
            </Route>
        </Route>
    )
);

export const Index = ()=>{
    return <RouterProvider router={router} />
}