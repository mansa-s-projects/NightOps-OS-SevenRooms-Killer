"use client";

import { useState } from "react";

export function NightlyCommandBrief() {
  const [activeTab, setActiveTab] = useState<"pre" | "post">("pre");

  return (
    <div className="bg-[#121417] border border-[#ffffff0d] rounded-xl p-5 space-y-4 shadow-xl">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xs font-bold text-white uppercase tracking-wider">Nightly Command Brief</h3>
          <p className="text-[10px] text-gray-400">Pre-opening operational targets & post-night performance intelligence</p>
        </div>

        <div className="flex items-center gap-1 bg-[#1a1c1e] p-1 rounded-lg border border-[#333]">
          <button
            onClick={() => setActiveTab("pre")}
            className={`px-3 py-1 text-[10px] font-bold uppercase rounded transition-colors ${
              activeTab === "pre" ? "bg-[#d8aa55] text-black" : "text-gray-400 hover:text-white"
            }`}
          >
            Pre-Opening Brief
          </button>
          <button
            onClick={() => setActiveTab("post")}
            className={`px-3 py-1 text-[10px] font-bold uppercase rounded transition-colors ${
              activeTab === "post" ? "bg-[#d8aa55] text-black" : "text-gray-400 hover:text-white"
            }`}
          >
            Post-Night Summary
          </button>
        </div>
      </div>

      {activeTab === "pre" ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="bg-[#16181b] border border-[#ffffff0a] rounded-lg p-3 space-y-1">
            <span className="text-[10px] text-[#d8aa55] font-bold uppercase font-mono">1. EXPECTED VIP ARRIVALS</span>
            <p className="text-gray-200 font-semibold">18 Reserved VIP Tables</p>
            <p className="text-[10px] text-gray-400">3 High-Value Birthdays & 2 Champagne Parade requests confirmed.</p>
          </div>

          <div className="bg-[#16181b] border border-[#ffffff0a] rounded-lg p-3 space-y-1">
            <span className="text-[10px] text-[#57c98a] font-bold uppercase font-mono">2. SCREEN & STAGE READINESS</span>
            <p className="text-gray-200 font-semibold">5 / 5 Displays Connected</p>
            <p className="text-[10px] text-gray-400">Main LED Wall & DJ Booth Monitor authorized and responding.</p>
          </div>

          <div className="bg-[#16181b] border border-[#ffffff0a] rounded-lg p-3 space-y-1">
            <span className="text-[10px] text-purple-400 font-bold uppercase font-mono">3. STAFF READINESS</span>
            <p className="text-gray-200 font-semibold">Floor & Stage Staff On Duty</p>
            <p className="text-[10px] text-gray-400">DJ Booth, Champagne Parade Team, and Floor Managers online.</p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="bg-[#16181b] border border-[#ffffff0a] rounded-lg p-3 space-y-1">
            <span className="text-[10px] text-[#d8aa55] font-bold uppercase font-mono">REVENUE SUMMARY</span>
            <p className="text-gray-200 font-semibold">AED 245,000 Total Table Spend</p>
            <p className="text-[10px] text-gray-400">14 Champagne Shows executed successfully.</p>
          </div>

          <div className="bg-[#16181b] border border-[#ffffff0a] rounded-lg p-3 space-y-1">
            <span className="text-[10px] text-[#57c98a] font-bold uppercase font-mono">SONG REQUEST PERFORMANCE</span>
            <p className="text-gray-200 font-semibold">94% Approval Rate</p>
            <p className="text-[10px] text-gray-400">Average request approval time: 42 seconds.</p>
          </div>

          <div className="bg-[#16181b] border border-[#ffffff0a] rounded-lg p-3 space-y-1">
            <span className="text-[10px] text-blue-400 font-bold uppercase font-mono">DISPLAY UPTIME</span>
            <p className="text-gray-200 font-semibold">100% Screen Uptime</p>
            <p className="text-[10px] text-gray-400">Zero display disconnects recorded during operational shift.</p>
          </div>
        </div>
      )}
    </div>
  );
}
