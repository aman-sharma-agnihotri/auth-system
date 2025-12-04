// src/pages/ChangePassword.jsx
import React, { useContext, useState } from "react";
import Navbar from "../components/Navbar";
import { AppContext } from "../context/AppContext";
import axios from "axios";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";

const ChangePassword = () => {
  const { backendUrl } = useContext(AppContext);
  const navigate = useNavigate();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmNewPassword) {
      toast.error("New password and confirm password do not match");
      return;
    }
    try {
      setLoading(true);
      const { data } = await axios.post(
        backendUrl + "/api/user/change-password",
        { currentPassword, newPassword },
        { withCredentials: true }
      );
      if (data.success) {
        toast.success(data.message || "Password changed successfully");
        navigate("/");
      } else {
        toast.error(data.message || "Could not change password");
      }
    } catch (err) {
      toast.error(err.message || "Error changing password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[url('/bg_img.png')] bg-cover bg-center pb-20">
      <Navbar />
      <div className="flex items-center justify-center pt-28 px-4">
        <form
          onSubmit={onSubmit}
          className="bg-slate-900 p-8 rounded-lg shadow-lg w-full max-w-md text-sm text-indigo-200"
        >
          <h1 className="text-white text-2xl font-semibold text-center mb-4">
            Change Password
          </h1>

          <div className="mb-4 flex items-center gap-3 w-full px-5 py-2.5 rounded-full bg-[#333A5C]">
            <input
              type={showCurrent ? "text" : "password"}
              placeholder="Current password"
              className="bg-transparent outline-none text-white flex-1"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
            />
            <button
              type="button"
              className="text-[11px] text-indigo-300"
              onClick={() => setShowCurrent((p) => !p)}
            >
              {showCurrent ? "Hide" : "Show"}
            </button>
          </div>

          <div className="mb-4 flex items-center gap-3 w-full px-5 py-2.5 rounded-full bg-[#333A5C]">
            <input
              type={showNew ? "text" : "password"}
              placeholder="New password"
              className="bg-transparent outline-none text-white flex-1"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
            <button
              type="button"
              className="text-[11px] text-indigo-300"
              onClick={() => setShowNew((p) => !p)}
            >
              {showNew ? "Hide" : "Show"}
            </button>
          </div>

          <div className="mb-4 flex items-center gap-3 w-full px-5 py-2.5 rounded-full bg-[#333A5C]">
            <input
              type="password"
              placeholder="Confirm new password"
              className="bg-transparent outline-none text-white flex-1"
              value={confirmNewPassword}
              onChange={(e) => setConfirmNewPassword(e.target.value)}
              required
            />
          </div>

          <button
            className="w-full py-2.5 bg-gradient-to-r from-indigo-500 to-indigo-900 text-white rounded-full mt-3"
            disabled={loading}
          >
            {loading ? "Updating..." : "Update Password"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ChangePassword;
