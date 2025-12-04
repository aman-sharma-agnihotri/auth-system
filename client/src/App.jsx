// src/App.jsx
import React from "react";
import { Route, Routes } from "react-router-dom";
import Home from "./pages/Home";
import Login from "./pages/Login";
import EmailVerify from "./pages/EmailVerify";
import ResetPassword from "./pages/ResetPassword";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import TwoFA from "./pages/TwoFA";
import ActivityPage from "./pages/ActivityPage";
import SessionsPage from "./pages/SessionsPage";
import ChangePassword from "./pages/ChangePassword";

const App = () => {
  return (
    <div>
      <ToastContainer />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/email-verify" element={<EmailVerify />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/twofa" element={<TwoFA />} />
        <Route path="/activity" element={<ActivityPage />} />
        <Route path="/devices" element={<SessionsPage />} />
        <Route path="/change-password" element={<ChangePassword />} />
      </Routes>
    </div>
  );
};

export default App;
