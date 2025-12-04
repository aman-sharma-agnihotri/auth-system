// src/pages/SessionsPage.jsx
import React from "react";
import Navbar from "../components/Navbar";
import DeviceManager from "../components/DeviceManager";

const SessionsPage = () => {
  return (
    <div className="min-h-screen bg-[url('/bg_img.png')] bg-cover bg-center pb-20">
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 pt-28">
        <div className="bg-slate-900 p-6 rounded-lg text-white">
          <DeviceManager />
        </div>
      </div>
    </div>
  );
};

export default SessionsPage;
