// src/components/ActivityLog.jsx
import React, { useEffect, useState, useContext } from "react";
import axios from "axios";
import { AppContext } from "../context/AppContext";
import { useNavigate } from "react-router-dom";

const formatDateTime = (iso) => {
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

const dayLabel = (iso) => {
  if (!iso) return "-";
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);

  const sameDay = (a, b) =>
    a.getDate() === b.getDate() &&
    a.getMonth() === b.getMonth() &&
    a.getFullYear() === b.getFullYear();

  if (sameDay(d, today)) return "Today";
  if (sameDay(d, yesterday)) return "Yesterday";

  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
};

const methodLabel = (m) => {
  if (!m) return "OTHER";
  if (m === "otp") return "2FA";
  return m.toUpperCase();
};

const methodBadgeClass = (m) => {
  if (m === "email") return "bg-blue-600/20 text-blue-300";
  if (m === "google") return "bg-red-600/20 text-red-300";
  if (m === "otp") return "bg-purple-600/20 text-purple-300";
  return "bg-slate-600/30 text-slate-200";
};

const statusBadgeClass = (status) => {
  if (status === "success") return "bg-green-600/20 text-green-300";
  return "bg-red-600/20 text-red-300";
};

const ActivityLog = ({ compact }) => {
  const { backendUrl } = useContext(AppContext);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState(null);
  const [methodFilter, setMethodFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const navigate = useNavigate();

  const limit = compact ? 5 : 25;

  const fetchLogs = async (pageToLoad = 1) => {
    try {
      setLoading(true);
      const res = await axios.post(
        `${backendUrl}/api/user/activity?page=${pageToLoad}&limit=${limit}`,
        {},
        { withCredentials: true }
      );
      if (res.data.success) {
        setLogs(res.data.logs || []);
        setMeta(res.data.meta || null);
        setPage(pageToLoad);
      } else {
        setLogs([]);
        setMeta(null);
      }
    } catch (err) {
      console.error("Activity fetch error:", err);
      setLogs([]);
      setMeta(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs(1);
    // eslint-disable-next-line
  }, [compact]);

  const filteredLogs = logs.filter((log) => {
    if (methodFilter !== "all" && (log.loginMethod || "other") !== methodFilter)
      return false;
    if (statusFilter !== "all" && log.status !== statusFilter) return false;
    return true;
  });

  const groupedByDay = filteredLogs.reduce((acc, log) => {
    const label = dayLabel(log.timestamp);
    if (!acc[label]) acc[label] = [];
    acc[label].push(log);
    return acc;
  }, {});

  const handleExportCsv = () => {
    if (!logs.length) return;
    const rows = [
      ["Timestamp", "Method", "Status", "IP Address", "User Agent"],
      ...logs.map((l) => [
        formatDateTime(l.timestamp),
        methodLabel(l.loginMethod),
        l.status,
        l.ipAddress || "",
        l.userAgent || "",
      ]),
    ];
    const csv = rows
      .map((row) =>
        row
          .map((val) => {
            const v = String(val || "");
            const escaped = v.replace(/"/g, '""');
            return `"${escaped}"`;
          })
          .join(",")
      )
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "activity_logs.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const renderSkeleton = () => (
    <div
      className="space-y-3 overflow-auto"
      style={{ maxHeight: compact ? 400 : "calc(100vh - 240px)" }}
    >
      {Array(compact ? 3 : 5)
        .fill(0)
        .map((_, index) => (
          <div
            key={index}
            className="p-3 bg-[#0e1320] rounded-md border border-slate-700 animate-pulse"
          >
            <div className="flex justify-between items-start">
              <div className="space-y-2 w-1/2">
                <div className="h-3 bg-slate-700 rounded w-2/3"></div>
                <div className="h-2 bg-slate-700 rounded w-1/2"></div>
              </div>
              <div className="space-y-2 w-1/3">
                <div className="h-2 bg-slate-700 rounded w-full"></div>
                <div className="h-2 bg-slate-700 rounded w-3/4"></div>
              </div>
            </div>
          </div>
        ))}
    </div>
  );

  return (
    <div className="bg-slate-800 p-4 rounded-md text-white w-full h-full">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-lg font-semibold">
          {compact ? "Last 5 Security Events" : "Recent Login Activity"}
        </h3>
        <div className="flex items-center gap-2">
          {!compact && (
            <>
              <button
                onClick={handleExportCsv}
                className="px-3 py-1 text-xs rounded bg-slate-700 hover:bg-slate-600"
              >
                Export CSV
              </button>
              <button
                onClick={() => fetchLogs(page)}
                className="px-3 py-1 text-xs rounded bg-slate-700 hover:bg-slate-600"
              >
                Refresh
              </button>
            </>
          )}

          {compact && (
            <button
              onClick={() => navigate("/activity")}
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

      {/* Filters (only in full page) */}
      {!compact && (
        <div className="flex flex-wrap gap-3 mb-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-gray-300">Method:</span>
            <select
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value)}
              className="bg-slate-900 border border-slate-600 rounded px-2 py-1 text-xs"
            >
              <option value="all">All</option>
              <option value="email">Email/Password</option>
              <option value="google">Google</option>
              <option value="otp">2FA</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-gray-300">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-slate-900 border border-slate-600 rounded px-2 py-1 text-xs"
            >
              <option value="all">All</option>
              <option value="success">Success</option>
              <option value="failed">Failed</option>
            </select>
          </div>
          {meta && (
            <div className="text-gray-400">
              Showing {filteredLogs.length} of {meta.total} events
            </div>
          )}
        </div>
      )}

      {loading
        ? renderSkeleton()
        : !logs.length
        ? (
          <div className="p-4 text-sm text-gray-300">
            No recent activity found.
          </div>
        )
        : (
          <>
            <div
              className="space-y-4 overflow-y-auto overflow-x-hidden"
              style={{ maxHeight: compact ? 400 : "calc(100vh - 260px)" }}
            >
              {Object.keys(groupedByDay).map((day) => (
                <div key={day}>
                  {!compact && (
                    <div className="text-xs uppercase text-gray-400 mb-2">
                      {day}
                    </div>
                  )}
                  <div className="space-y-3">
                    {groupedByDay[day].map((log) => (
                      <div
                        key={log._id}
                        className="p-3 bg-[#0e1320] rounded-md border border-slate-700"
                      >
                        <div className="flex justify-between items-start gap-3">
                          <div>
                            <div className="flex items-center gap-2 text-sm mb-1">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${methodBadgeClass(
                                  log.loginMethod
                                )}`}
                              >
                                {methodLabel(log.loginMethod)}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${statusBadgeClass(
                                  log.status
                                )}`}
                              >
                                {log.status.toUpperCase()}
                              </span>
                            </div>
                            <div className="text-xs text-gray-400">
                              {formatDateTime(log.timestamp)}
                            </div>
                          </div>

                          <div className="text-xs text-right text-gray-300 max-w-xs">
                            <div className="truncate">
                              IP: {log.ipAddress || "—"}
                            </div>
                            <div
                              className="truncate text-gray-400 mt-1"
                              title={log.userAgent || ""}
                            >
                              {log.userAgent || "—"}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination (only full) */}
            {!compact && meta && meta.pages > 1 && (
              <div className="flex items-center justify-between mt-3 text-xs">
                <button
                  disabled={page <= 1}
                  onClick={() => fetchLogs(page - 1)}
                  className={`px-3 py-1 rounded ${
                    page <= 1
                      ? "bg-slate-700/60 text-gray-500 cursor-not-allowed"
                      : "bg-slate-700 hover:bg-slate-600"
                  }`}
                >
                  Prev
                </button>
                <span className="text-gray-300">
                  Page {meta.page} of {meta.pages}
                </span>
                <button
                  disabled={page >= meta.pages}
                  onClick={() => fetchLogs(page + 1)}
                  className={`px-3 py-1 rounded ${
                    page >= meta.pages
                      ? "bg-slate-700/60 text-gray-500 cursor-not-allowed"
                      : "bg-slate-700 hover:bg-slate-600"
                  }`}
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
    </div>
  );
};

export default ActivityLog;
