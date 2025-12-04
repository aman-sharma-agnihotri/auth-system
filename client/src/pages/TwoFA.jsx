// src/pages/TwoFA.jsx
import React, { useContext, useRef, useState } from "react";
import { AppContext } from "../context/AppContext";
import axios from "axios";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";

const TwoFA = () => {
  const { backendUrl, getUserData } = useContext(AppContext);
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const inputRefs = useRef([]);
  const [loading, setLoading] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);

  const handleInput = (e, index) => {
    if (e.target.value.length && index < inputRefs.current.length - 1) inputRefs.current[index + 1].focus();
  };

  const handlePaste = (e) => {
    const text = e.clipboardData.getData("text");
    text.split("").forEach((ch, idx) => { if (inputRefs.current[idx]) inputRefs.current[idx].value = ch; });
  };

  const submitVerify = async (e) => {
    e.preventDefault();
    const otp = inputRefs.current.map((i) => i.value).join("");
    try {
      setLoading(true);
      const res = await axios.post(backendUrl + "/api/auth/verify-2fa", { email, otp }, { withCredentials: true });
      if (res.data.success) {
        toast.success("2FA verified. Logged in.");
        await getUserData();
        navigate("/");
      } else toast.error(res.data.message || "Invalid OTP");
    } catch (err) {
      toast.error("2FA verify error");
    } finally { setLoading(false); }
  };

  const sendOtp = async () => {
    if (!email) return toast.error("Enter email to send OTP");
    try {
      setResendTimer(30);
      await axios.post(backendUrl + "/api/auth/send-2fa-otp", { email }, { withCredentials: true });
      toast.success("OTP sent");
      const timer = setInterval(() => {
        setResendTimer(prev => {
          if (prev <= 1) { clearInterval(timer); return 0; }
          return prev - 1;
        });
      }, 1000);
    } catch (err) {
      toast.error("Could not send OTP");
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-200 to-purple-400">
      <h2 onClick={() => navigate("/")} className="text-blue-400 font-bold text-4xl absolute left-5 sm:left-20 top-5 w-35 sm:w-42 cursor-pointer">Auth System</h2>
      <form onSubmit={submitVerify} className="bg-slate-900 p-8 rounded-lg shadow-lg w-96 text-sm">
        <h1 className="text-white text-2xl font-semibold text-center mb-4">Two-Factor Authentication</h1>
        <p className="text-center mb-4 text-indigo-300">Enter the 6-digit OTP sent to your email</p>

        <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email used for login" className="w-full mb-3 p-2 rounded bg-[#333A5C] text-white outline-none" />

        <div className="flex justify-between mb-6" onPaste={handlePaste}>
          {Array(6).fill(0).map((_, i) => (
            <input key={i} ref={(el) => (inputRefs.current[i] = el)} maxLength="1" onInput={(e) => handleInput(e, i)} className="w-12 h-12 bg-[#333A5C] text-white text-center text-xl rounded-md" />
          ))}
        </div>

        <button disabled={loading} className="w-full py-2.5 rounded-full bg-gradient-to-r from-indigo-500 to-indigo-900 text-white">{loading ? "Verifying..." : "Verify"}</button>

        <div className="text-center mt-4">
          <button type="button" onClick={sendOtp} disabled={resendTimer>0} className="text-sm text-indigo-300 hover:underline">
            {resendTimer > 0 ? `Resend OTP in ${resendTimer}s` : "Resend OTP"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default TwoFA;
