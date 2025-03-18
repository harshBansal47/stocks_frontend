import React from "react";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import "./App.css";

// Import components for routes
import Home from "./components/Home";
import Contact from "./components/Contact";
import About from "./components/About";
import Blog from "./components/Blog"; // Import BlogList component
import Root from "./components/Root";
import ErrorPage from "./components/ErrorPage";
import BlogPost from "./components/BlogPost"; // Import the new BlogPost component
import HelpAndSupport from "./components/HelpandSupport";
import TermsAndConditions from "./components/TermsAndConditions";
import TermsOfUse from "./components/TermOfUse";
import PrivacyPolicy from "./components/Privacy";
import Career from "./components/Carrer";
import Pricing from "./components/pricing";
import Checkout from "./components/Checkout";
import Register from "./components/Register";
import Login from "./components/Login";
import { OtpScreen, Signup } from "./components/SignUp";
import { CreateJoinTeam } from "./components/CreateJoinTeam";
import LandingPage from "./components/LandingPage";
import TournamentList from "./components/TournamentList";
// import { UploadYouTubeScreenshots } from "./components/UploadYoutubeScreenshots";
import MACDChart from "./components/MACDChart";
import { ThemeProvider } from "./components/features/ThemeContext";
import DetailedMACDChart from "./components/DetailedMacdChart";
import ProfessionalInterface from "./components/Dashboards";
import FilterInterface from "./components/LogicBuilder";

const router = createBrowserRouter([
  {
    path: "/",
    element: <Root />,
    errorElement: <ErrorPage />,
    children: [
      {
        path: "/",
        element: <MACDChart />,
      },
      {
        path:"/macd-detailed-view",
        element:<DetailedMACDChart/>
      },
      {
        path:'/logic-builder',
        element:<FilterInterface/>
      },
      {
        path:"/dashboard",
        element:<ProfessionalInterface/>
      },
      // {
      //   path: "contact",
      //   element: <Contact />,
      // },
      // {
      //   path: "about",
      //   element: <About />,
      // },
      // {
      //   path: "blogs",
      //   element: <Blog />, // Render BlogList component here
      // },
      // {
      //   path: "blogs/:slug",
      //   element: <BlogPost />, // Render BlogPost component here
      // },
      // {
      //   path: "/helpAndSupport",
      //   element: <HelpAndSupport />,
      // },
      // {
      //   path: "/termsandconditions",
      //   element: <TermsAndConditions />,
      // },
      // {
      //   path: "/terms/termofuse",
      //   element: <TermsOfUse />,
      // },
      // {
      //   path: "/terms/privacy",
      //   element: <PrivacyPolicy />,
      // },
      // {
      //   path: "/pricing",
      //   element: <Pricing />,
      // },
      // {
      //   path: "/careers",
      //   element: <Career />,
      // },
      // {
      //   path: "/register",
      //   element: <Register />,
      // },
      // {
      //   path: "/checkout",
      //   element: <Checkout />,
      // },
      // {
      //   path: "/login",
      //   element: <Login />,
      // },
      // {
      //   path: "/signup",
      //   element: <Signup />,
      // },
      // {
      //   path: "/otp",
      //   element: <OtpScreen />,
      // },
      // {
      //   path: "/tournament",
      //   element: <TournamentList />,
      // },
      // {
      //   path: "/create-join-team",
      //   element: <CreateJoinTeam />,
      // },
      // {
      //   path: "/youtube-ss",
      //   element: <UploadYouTubeScreenshots />,
      // },
    ],
  },
]);

// App component renders RouterProvider with defined router
const App = () => (
  <React.StrictMode>
    <ThemeProvider>

      <RouterProvider router={router} />
    </ThemeProvider>
  </React.StrictMode>
);

export default App;
