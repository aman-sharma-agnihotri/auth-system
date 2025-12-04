// src/pages/Login.jsx
import React, { useContext, useEffect, useRef, useState } from "react";
import { assets } from "../assets/assets";
import { useNavigate } from "react-router-dom";
import { AppContext } from "../context/AppContext";
import axios from "axios";
import { toast } from "react-toastify";

const CLIENT_ID =
  import.meta.env.VITE_GOOGLE_CLIENT_ID || "YOUR_CLIENT_ID_PLACEHOLDER";

const Login = () => {
  const navigate = useNavigate();
  const { backendUrl, setIsLoggedin, getUserData } = useContext(AppContext);

  const [state, setState] = useState("Sign Up");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  const googleButtonDivRef = useRef(null);

  useEffect(() => {
    const initGoogle = () => {
      if (!CLIENT_ID) {
        console.error("No Google client id. Set VITE_GOOGLE_CLIENT_ID in frontend .env");
        return;
      }
      if (!window.google || !window.google.accounts || !window.google.accounts.id) {
        console.error("GSI not loaded yet");
        return;
      }
      window.google.accounts.id.initialize({
        client_id: CLIENT_ID,
        callback: handleGoogleCredentialResponse,
      });
      if (googleButtonDivRef.current) {
        window.google.accounts.id.renderButton(googleButtonDivRef.current, {
          type: "standard",
          theme: "outline",
          size: "large",
          width: "280",
        });
      }
    };

    if (window.google && window.google.accounts && window.google.accounts.id) {
      initGoogle();
      return;
    }

    const interval = setInterval(() => {
      if (window.google && window.google.accounts && window.google.accounts.id) {
        clearInterval(interval);
        initGoogle();
      }
    }, 250);

    const timeout = setTimeout(() => {
      clearInterval(interval);
    }, 10000);

    return () => {
      clearInterval(interval);
      clearTimeout(timeout);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleGoogleCredentialResponse = async (response) => {
    try {
      if (!response || !response.credential) {
        toast.error("No credential received from Google.");
        return;
      }
      const { data } = await axios.post(
        backendUrl + "/api/auth/google",
        { idToken: response.credential },
        { withCredentials: true }
      );
      if (data.success) {
        setIsLoggedin(true);
        await getUserData();
        navigate("/");
        toast.success("Logged in with Google");
      } else {
        toast.error(data.message || "Google login failed");
      }
    } catch (err) {
      console.error("Google login error:", err);
      toast.error("Google login error");
    }
  };

  const onSubmitHandler = async (e) => {
    try {
      e.preventDefault();
      axios.defaults.withCredentials = true;
      if (state === "Sign Up") {
        const { data } = await axios.post(backendUrl + "/api/auth/register", {
          name,
          email,
          password,
          rememberMe,
        });
        if (data.success) {
          setIsLoggedin(true);
          getUserData();
          navigate("/");
        } else toast.error(data.message);
      } else {
        const { data } = await axios.post(backendUrl + "/api/auth/login", {
          email,
          password,
          rememberMe,
        });
        if (data.success && data.twoFactorRequired) {
          toast.info("Two-factor OTP sent to email. Complete verification.");
          navigate("/twofa");
          return;
        }

        if (data.success) {
          setIsLoggedin(true);
          getUserData();
          navigate("/");
        } else toast.error(data.message);
      }
    } catch (err) {
      console.error("Auth error:", err);
      toast.error(err.message || "Auth error");
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen px-6 sm:px-0 bg-gradient-to-br from-blue-200 to-purple-400">
      {/* <img onClick={() => navigate("/")} src={assets.logo} alt="logo" className="absolute left-5 sm:left-20 top-5 w-28 sm:w-32 cursor-pointer" /> */}
      <h2
        onClick={() => navigate("/")}
        className="text-blue-400 font-bold text-4xl absolute left-5 sm:left-20 top-5 w-35 sm:w-42 cursor-pointer"
      >
        Auth System
      </h2>

      <div className="bg-slate-900 p-10 rounded-lg shadow-lg w-full sm:w-96 text-indigo-300 text-sm">
        <h2 className="text-3xl font-semibold text-white text-center mb-3">
          {state === "Sign Up" ? "Create Account" : "Login"}
        </h2>
        <p className="text-center text-sm mb-6">
          {state === "Sign Up"
            ? "Create your account"
            : "Login to your account!"}
        </p>

        <form onSubmit={onSubmitHandler}>
          {state === "Sign Up" && (
            <div className="mb-4 flex items-center gap-3 w-full px-5 py-2.5 rounded-full bg-[#333A5C]">
              <img src={assets.person_icon} alt="person" />
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="bg-transparent outline-none"
                type="text"
                placeholder="Full Name"
                required
              />
            </div>
          )}

          <div className="mb-4 flex items-center gap-3 w-full px-5 py-2.5 rounded-full bg-[#333A5C]">
            <img src={assets.mail_icon} alt="mail" />
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="bg-transparent outline-none"
              type="email"
              placeholder="Email id"
              required
            />
          </div>

          <div className="mb-2 flex items-center gap-3 w-full px-5 py-2.5 rounded-full bg-[#333A5C]">
            <img src={assets.lock_icon} alt="lock" />
            <input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="bg-transparent outline-none flex-1"
              type={showPassword ? "text" : "password"}
              placeholder="Password"
              required
            />
            <button
              type="button"
              className="text-[11px] text-indigo-300"
              onClick={() => setShowPassword((prev) => !prev)}
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>

          <div className="flex items-center justify-between mb-3 text-xs">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              <span>Remember me</span>
            </label>
            <p
              onClick={() => navigate("/reset-password")}
              className="text-indigo-500 cursor-pointer"
            >
              Forgot password?
            </p>
          </div>

          <button className="w-full py-2.5 rounded-full bg-gradient-to-r from-indigo-500 to-indigo-900 text-white font-medium">
            {state}
          </button>
        </form>

        <div className="my-4 text-center text-xs text-gray-400">OR</div>

        <div ref={googleButtonDivRef} className="flex justify-center"></div>

        <div className="mt-4 text-center text-xs">
          {state === "Sign Up" ? (
            <span className="text-gray-400 text-lg">
              Already have an account?{" "}
              <span
                onClick={() => setState("Login")}
                className="text-blue-400 cursor-pointer underline"
              >
                Login here
              </span>
            </span>
          ) : (
            <span className="text-gray-400 text-lg">
              Don&apos;t have an account?{" "}
              <span
                onClick={() => setState("Sign Up")}
                className="text-blue-400 cursor-pointer underline"
              >
                Sign up
              </span>
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export default Login;
