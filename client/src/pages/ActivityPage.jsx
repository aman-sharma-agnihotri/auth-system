// src/pages/ActivityPage.jsx
import React from "react";
import Navbar from "../components/Navbar";
import ActivityLog from "../components/ActivityLog";

const ActivityPage = () => {
  return (
    <div className="min-h-screen bg-[url('/bg_img.png')] bg-cover bg-center pb-20">
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 pt-28">
        <div className="bg-slate-900 p-6 rounded-lg text-white">
          <ActivityLog />
        </div>
      </div>
    </div>
  );
};

export default ActivityPage;
