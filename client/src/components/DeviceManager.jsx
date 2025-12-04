// src/components/DeviceManager.jsx
import React, { useContext, useEffect, useState } from "react";
import axios from "axios";
import { AppContext } from "../context/AppContext";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";

const formatDate = (iso) => {
  if (!iso) return "-";
  const d = new Date(iso);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  const ss = String(d.getSeconds()).padStart(2, "0");
  return `${dd}/${mm}/${yyyy} ${hh}:${min}:${ss}`;
};

const parseDeviceInfo = (ua = "") => {
  const lower = ua.toLowerCase();
  let device = "Unknown device";
  let platform = "";
  let browser = "";

  if (lower.includes("windows")) platform = "Windows";
  else if (lower.includes("mac os") || lower.includes("macintosh"))
    platform = "macOS";
  else if (lower.includes("android")) platform = "Android";
  else if (lower.includes("iphone") || lower.includes("ios")) platform = "iOS";
  else if (lower.includes("linux")) platform = "Linux";

  if (lower.includes("chrome")) browser = "Chrome";
  else if (lower.includes("firefox")) browser = "Firefox";
  else if (lower.includes("safari") && !lower.includes("chrome"))
    browser = "Safari";
  else if (lower.includes("edge")) browser = "Edge";

  if (platform && browser) device = `${platform} • ${browser}`;
  else if (platform) device = platform;
  else if (browser) device = browser;

  return { device, ua };
};

const DeviceManager = ({ compact }) => {
  const { backendUrl, setIsLoggedin, setUserData } = useContext(AppContext);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const fetchSessions = async () => {
    try {
      setLoading(true);
      const res = await axios.get(backendUrl + "/api/user/sessions", {
        withCredentials: true,
      });
      if (res.data.success) setSessions(res.data.sessions || []);
      else setSessions([]);
    } catch (err) {
      console.error("sessions fetch", err);
      setSessions([]);
    } finally {
      setLoading(false);
    }
  };

  const revoke = async (index) => {
    try {
      const res = await axios.post(
        backendUrl + "/api/user/sessions/revoke",
        { sessionIndex: index },
        { withCredentials: true }
      );
      if (res.data.success) {
        toast.success("Session revoked");
        if (res.data.revokedCurrent) {
          setIsLoggedin(false);
          setUserData(false);
          navigate("/login");
        } else {
          fetchSessions();
        }
      } else toast.error(res.data.message || "Failed");
    } catch (err) {
      toast.error("Error revoking");
    }
  };

  const revokeAll = async () => {
    if (!window.confirm("Logout from all devices?")) return;
    try {
      const res = await axios.post(
        backendUrl + "/api/user/sessions/revoke",
        { all: true },
        { withCredentials: true }
      );
      if (res.data.success) {
        toast.success("Logged out from all devices");
        setIsLoggedin(false);
        setUserData(false);
        navigate("/login");
      } else toast.error(res.data.message || "Failed");
    } catch (err) {
      toast.error("Error revoking all sessions");
    }
  };

  useEffect(() => {
    fetchSessions();
    // eslint-disable-next-line
  }, []);

  const renderSkeleton = () => (
    <div
      className="space-y-3 overflow-auto"
      style={{ maxHeight: compact ? 400 : "calc(100vh - 240px)" }}
    >
      {Array(compact ? 2 : 4)
        .fill(0)
        .map((_, idx) => (
          <div
            key={idx}
            className="flex justify-between items-start bg-[#0e1320] p-3 rounded-md border border-slate-700 animate-pulse"
          >
            <div className="space-y-2 w-2/3">
              <div className="h-3 bg-slate-700 rounded w-3/4"></div>
              <div className="h-2 bg-slate-700 rounded w-1/2"></div>
              <div className="h-2 bg-slate-700 rounded w-2/3"></div>
            </div>
            <div className="h-6 w-16 bg-slate-700 rounded"></div>
          </div>
        ))}
    </div>
  );

  return (
    <div className="bg-slate-800 p-4 rounded-md text-white w-full h-full">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-lg font-semibold">Devices & Sessions</h3>
        <div className="flex items-center gap-2">
          {!compact && sessions.length > 0 && (
            <button
              onClick={revokeAll}
              className="px-3 py-1 text-xs rounded bg-red-700 hover:bg-red-600"
            >
              Logout all devices
            </button>
          )}

          {compact && (
            <button
              onClick={() => navigate("/devices")}
              className="px-3 py-1 text-sm rounded bg-indigo-600"
            >
              Open
            </button>
          )}
          {!compact && (
            <button
              onClick={() => navigate("/")}
              className="px-3 py-1 text-sm rounded bg-indigo-600 mr-2"
            >
              Home
            </button>
          )}
        </div>
      </div>

      {loading ? (
        renderSkeleton()
      ) : sessions.length === 0 ? (
        <div className="text-sm text-gray-300">No active sessions</div>
      ) : (
        <div
          className="space-y-3 overflow-auto"
          style={{ maxHeight: compact ? 400 : "calc(100vh - 240px)" }}
        >
          {sessions.map((s, idx) => {
            const info = parseDeviceInfo(s.userAgent);
            return (
              <div
                key={idx}
                className="flex justify-between items-start bg-[#0e1320] p-3 rounded-md border border-slate-700"
              >
                <div className="text-sm">
                  <div className="font-medium">{info.device}</div>
                  <div className="text-xs text-gray-400">
                    IP: {s.ipAddress || "—"}
                  </div>
                  <div className="text-xs text-gray-400">
                    Started: {formatDate(s.createdAt)}
                  </div>
                  <div className="text-xs text-gray-400">
                    Last active: {formatDate(s.lastActive || s.createdAt)}
                  </div>
                  <div
                    className="text-[11px] text-gray-500 mt-1 truncate max-w-xs"
                    title={info.ua}
                  >
                    {info.ua || "User-Agent not available"}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <button
                    onClick={() => revoke(idx)}
                    className="px-3 py-1 text-sm rounded bg-red-700 hover:bg-red-600"
                  >
                    Revoke
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default DeviceManager;
