// src/pages/EmailVerify.jsx
import React, { useContext, useEffect, useRef, useState } from "react";
import { assets } from "../assets/assets";
import axios from "axios";
import { AppContext } from "../context/AppContext";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";

const EmailVerify = () => {
  axios.defaults.withCredentials = true;
  const { backendUrl, isLoggedin, userData, getUserData } = useContext(AppContext);
  const navigate = useNavigate();

  const inputRefs = useRef([]);
  const [resendTimer, setResendTimer] = useState(0);

  const handleInput = (e, index) => {
    if (e.target.value.length > 0 && index < inputRefs.current.length - 1) inputRefs.current[index + 1].focus();
  };

  const handleKeyDown = (e, index) => {
    if (e.key === "Backspace" && e.target.value === "" && index > 0) inputRefs.current[index - 1].focus();
  };

  const handlePaste = (e) => {
    const paste = e.clipboardData.getData("text");
    paste.split("").forEach((char, idx) => { if (inputRefs.current[idx]) inputRefs.current[idx].value = char; });
  };

  const onSubmitHandler = async (e) => {
    try {
      e.preventDefault();
      const otp = inputRefs.current.map((i) => i.value).join("");
      const { data } = await axios.post(backendUrl + "/api/auth/verify-account", { userId: userData && userData.userId ? userData.userId : undefined, otp });
      if (data.success) {
        toast.success(data.message);
        getUserData();
        navigate("/");
      } else toast.error(data.message);
    } catch (error) {
      toast.error(error.message);
    }
  };

  useEffect(() => {
    if (isLoggedin && userData && userData.isAccountVerified) navigate("/");
  }, [isLoggedin, userData, navigate]);

  const resendOtp = async () => {
    try {
      setResendTimer(30);
      await axios.post(backendUrl + "/api/auth/send-verify-otp", {}, { withCredentials: true });
      toast.success("Verification OTP resent");
      const timer = setInterval(() => {
        setResendTimer(prev => {
          if (prev <= 1) { clearInterval(timer); return 0; }
          return prev - 1;
        });
      }, 1000);
    } catch (err) {
      toast.error("Could not resend OTP");
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-200 to-purple-400">
      <img onClick={() => navigate("/")} src={assets.logo} alt="logo" className="absolute left-5 sm:left-20 top-5 w-28 sm:w-32 cursor-pointer" />
      <form onSubmit={onSubmitHandler} className="bg-slate-900 p-8 rounded-lg shadow-lg w-96 text-sm">
        <h1 className="text-white text-2xl font-semibold text-center mb-4">Email Verify OTP</h1>
        <p className="text-center mb-6 text-indigo-300">Enter the 6-digit code sent to your email id.</p>
        <div className="flex justify-between mb-4" onPaste={handlePaste}>
          {Array(6).fill(0).map((_, index) => (
            <input key={index} type="text" maxLength="1" required className="w-12 h-12 bg-[#333A5C] text-white text-center text-xl rounded-md" ref={(e) => (inputRefs.current[index] = e)} onInput={(e) => handleInput(e, index)} onKeyDown={(e) => handleKeyDown(e, index)} />
          ))}
        </div>
        <button className="w-full py-3 bg-gradient-to-r from-indigo-500 to-indigo-900 text-white rounded-full">Verify email</button>
        <div className="mt-3 text-center">
          <button type="button" onClick={resendOtp} disabled={resendTimer>0} className="text-xs text-indigo-300">
            {resendTimer>0 ? `Resend OTP in ${resendTimer}s` : "Resend OTP"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default EmailVerify;
