// src/pages/Home.jsx
import React, { useContext } from "react";
import Navbar from "../components/Navbar";
import Header from "../components/Header";
import ActivityLog from "../components/ActivityLog";
import DeviceManager from "../components/DeviceManager";
import { AppContext } from "../context/AppContext";
import axios from "axios";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";

const Home = () => {
  const {
    userData,
    backendUrl,
    getUserData,
    setIsLoggedin,
    setUserData,
  } = useContext(AppContext);
  const navigate = useNavigate();

  const toggle2fa = async () => {
    try {
      const enable = !userData.twoFactorEnabled;
      const res = await axios.post(
        backendUrl + "/api/user/twofactor",
        { enable },
        { withCredentials: true }
      );
      if (res.data.success) {
        toast.success(res.data.message);
        await getUserData();
      } else toast.error(res.data.message);
    } catch (err) {
      toast.error("Could not update 2FA");
    }
  };

  const sendVerify = async () => {
    try {
      const res = await axios.post(
        backendUrl + "/api/auth/send-verify-otp",
        {},
        { withCredentials: true }
      );
      if (res.data.success) {
        toast.success(res.data.message);
        navigate("/email-verify");
      } else toast.error(res.data.message);
    } catch (err) {
      toast.error("Could not send verification OTP");
    }
  };

  const handleAuthButton = async () => {
    try {
      if (userData) {
        const res = await axios.post(
          backendUrl + "/api/auth/logout",
          {},
          { withCredentials: true }
        );
        if (res.data.success) {
          setIsLoggedin(false);
          setUserData(false);
          navigate("/login");
        } else toast.error(res.data.message);
      } else {
        navigate("/login");
      }
    } catch (err) {
      toast.error("Logout failed");
    }
  };

  const deleteAccount = async () => {
    if (
      !window.confirm(
        "Are you sure you want to permanently delete your account? This cannot be undone."
      )
    )
      return;
    try {
      const res = await axios.post(
        backendUrl + "/api/user/delete",
        {},
        { withCredentials: true }
      );
      if (res.data.success) {
        toast.success("Account deleted");
        setIsLoggedin(false);
        setUserData(false);
        navigate("/login");
      } else toast.error(res.data.message);
    } catch (err) {
      toast.error("Could not delete account");
    }
  };

  // Simple risk summary based on existing flags
  const getRiskSummary = () => {
    if (!userData) {
      return {
        level: "Unknown",
        color: "bg-slate-700",
        message: "Login to see security status.",
      };
    }
    if (!userData.isAccountVerified && !userData.twoFactorEnabled) {
      return {
        level: "High",
        color: "bg-red-700",
        message: "Verify your email and enable 2FA to secure your account.",
      };
    }
    if (!userData.twoFactorEnabled) {
      return {
        level: "Medium",
        color: "bg-yellow-600",
        message: "Enable 2FA for better protection.",
      };
    }
    if (!userData.isAccountVerified) {
      return {
        level: "Medium",
        color: "bg-yellow-600",
        message: "Verify your email to reduce risk.",
      };
    }
    return {
      level: "Low",
      color: "bg-green-700",
      message: "Your account looks well protected.",
    };
  };

  const risk = getRiskSummary();

  return (
    <div className="min-h-screen bg-[url('/bg_img.png')] bg-cover bg-center pb-20">
      <Navbar />
      <Header />
      <div className="max-w-5xl mx-auto px-4">
        <div className="mt-8 bg-slate-900 p-6 rounded-lg text-white">
          <h3 className="text-xl font-semibold mb-4">Account Summary</h3>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <div className="text-sm text-gray-300">Name</div>
              <div className="text-lg">{userData?.name || "-"}</div>
            </div>
            <div>
              <div className="text-sm text-gray-300">Email</div>
              <div className="text-lg break-all">
                {userData?.email || "-"}
              </div>
            </div>
            <div>
              <div className="text-sm text-gray-300">Last Active</div>
              <div className="text-lg">
                {userData?.lastActive
                  ? new Date(userData.lastActive).toLocaleString("en-GB")
                  : "-"}
              </div>
            </div>
            <div>
              <div className="text-sm text-gray-300">Account Created</div>
              <div className="text-lg">
                {userData?.createdAt
                  ? new Date(userData.createdAt).toLocaleDateString("en-GB")
                  : "-"}
              </div>
            </div>
          </div>

          {/* Security overview + tips */}
          <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-slate-800 rounded-lg p-4">
              <h4 className="font-semibold mb-2 text-sm">
                Security Overview / Risk Summary
              </h4>
              <div
                className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${risk.color}`}
              >
                Risk: {risk.level}
              </div>
              <p className="text-sm text-gray-300 mt-3">{risk.message}</p>
              <ul className="mt-3 text-xs text-gray-400 space-y-1">
                <li>
                  • Email verified:{" "}
                  <span className="font-semibold">
                    {userData?.isAccountVerified ? "Yes" : "No"}
                  </span>
                </li>
                <li>
                  • Two-factor enabled:{" "}
                  <span className="font-semibold">
                    {userData?.twoFactorEnabled ? "Yes" : "No"}
                  </span>
                </li>
              </ul>
            </div>

            <div className="bg-slate-800 rounded-lg p-4">
              <h4 className="font-semibold mb-2 text-sm">
                Security Tips & Best Practices
              </h4>
              <ul className="text-xs text-gray-300 space-y-2">
                <li>• Use a strong, unique password for this account.</li>
                <li>• Turn on 2FA to protect against stolen passwords.</li>
                <li>• Regularly review devices and revoke old sessions.</li>
                <li>• Don&apos;t share OTPs or passwords with anyone.</li>
                <li>• Logout from public or shared systems after use.</li>
              </ul>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <button
              onClick={toggle2fa}
              className="px-4 py-2 rounded bg-indigo-600"
            >
              {userData?.twoFactorEnabled ? "Disable 2FA" : "Enable 2FA"}
            </button>

            <button
              onClick={() => navigate("/devices")}
              className="px-4 py-2 rounded bg-green-700"
            >
              Manage Sessions
            </button>

            <button
              onClick={() => navigate("/activity")}
              className="px-4 py-2 rounded bg-yellow-700"
            >
              View Login Activity
            </button>

            <button
              onClick={sendVerify}
              className="px-4 py-2 rounded bg-amber-600"
            >
              {userData?.isAccountVerified ? "Email Verified" : "Verify Email"}
            </button>

            <button
              onClick={() => navigate("/change-password")}
              className="px-4 py-2 rounded bg-yellow-600"
            >
              Change Password
            </button>

            <button
              onClick={handleAuthButton}
              className="px-4 py-2 rounded bg-blue-600"
            >
              {userData ? "Logout" : "Login"}
            </button>

            <button
              onClick={deleteAccount}
              className="px-4 py-2 rounded bg-red-600"
            >
              Delete Account
            </button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="min-h-[500px]">
            <ActivityLog compact />
          </div>
          <div className="min-h-[500px]">
            <DeviceManager compact />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;
