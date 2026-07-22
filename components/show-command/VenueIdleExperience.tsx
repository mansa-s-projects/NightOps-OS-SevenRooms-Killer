"use client";

import { useState, useEffect } from "react";

interface VenueIdleExperienceProps {
  venueName?: string;
  headlineDjName?: string;
  headlineDjTrack?: string;
  upcomingShowTime?: string;
}

export function VenueIdleExperience({
  venueName = "ORA CLUB DUBAI",
  headlineDjName = "DJ GUEST STAR",
  headlineDjTrack = "MIDNIGHT HEADLINE SET",
  upcomingShowTime = "12:30 AM",
}: VenueIdleExperienceProps) {
  const [tickerIndex, setTickerIndex] = useState(0);

  const ambientQuotes = [
    "LUXURY NIGHTLIFE CONTROL ROOM ACTIVE",
    "VIP BOTTLE SERVICE & CHAMPAGNE PARADE READY",
    "RESERVE YOUR STAGE MOMENTS WITH DEDICATED HOSTS",
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setTickerIndex((prev) => (prev + 1) % ambientQuotes.length);
    }, 8000);
    return () => clearInterval(timer);
  }, [ambientQuotes.length]);

  return (
    <div className="relative w-full h-full bg-[#050505] text-white overflow-hidden flex flex-col justify-between p-12 select-none">
      {/* ── Background Subtle Ambient Glow ── */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-[#d8aa55]/10 via-black to-black opacity-60 animate-pulse" />

      {/* ── Header ── */}
      <div className="relative z-10 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full border-2 border-[#d8aa55] bg-black flex items-center justify-center text-2xl font-black text-[#d8aa55] shadow-[0_0_30px_rgba(216,170,85,0.4)]">
            ORA
          </div>
          <div>
            <h1 className="text-3xl font-black text-[#d8aa55] uppercase tracking-widest">{venueName}</h1>
            <p className="text-xs text-gray-400 font-mono tracking-widest">NIGHTOPS OS STAGE BROADCAST</p>
          </div>
        </div>

        <div className="px-4 py-2 rounded-full border border-[#d8aa55]/30 bg-black/60 backdrop-blur-md text-xs text-[#d8aa55] font-mono tracking-widest flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-[#57c98a] animate-ping" />
          <span>VENUE AMBIENT LOOP ACTIVE</span>
        </div>
      </div>

      {/* ── Center Idle Content ── */}
      <div className="relative z-10 text-center max-w-4xl mx-auto space-y-6">
        <div className="inline-block px-4 py-1.5 rounded-full bg-[#d8aa55]/15 border border-[#d8aa55]/40 text-[#d8aa55] text-xs font-bold tracking-widest uppercase">
          TONIGHT'S FEATURED SHOW
        </div>
        <h2 className="text-6xl font-black text-white uppercase tracking-wider font-serif">
          {headlineDjName}
        </h2>
        <p className="text-xl text-[#d8aa55] tracking-widest font-mono uppercase">{headlineDjTrack}</p>

        <div className="pt-6 inline-flex items-center gap-8 bg-black/70 backdrop-blur-md px-8 py-4 rounded-2xl border border-[#ffffff10]">
          <div>
            <div className="text-[10px] text-gray-500 font-mono uppercase">NEXT SCHEDULED CUE</div>
            <div className="text-2xl font-bold text-white font-mono mt-1">{upcomingShowTime}</div>
          </div>
          <div className="w-px h-8 bg-[#ffffff20]" />
          <div>
            <div className="text-[10px] text-gray-500 font-mono uppercase">STAGE REQUEster STATIONS</div>
            <div className="text-2xl font-bold text-[#57c98a] font-mono mt-1">OPERATIONAL</div>
          </div>
        </div>
      </div>

      {/* ── Ticker Footer ── */}
      <div className="relative z-10 flex items-center justify-between border-t border-[#ffffff10] pt-6 font-mono text-xs text-gray-400">
        <div className="flex items-center gap-3">
          <span className="w-2 h-2 rounded-full bg-[#d8aa55]" />
          <span className="text-[#d8aa55] font-bold">{ambientQuotes[tickerIndex]}</span>
        </div>
        <div>SCAN TABLE QR CODE TO SUBMIT SONG & CELEBRATION REQUESTS</div>
      </div>
    </div>
  );
}
