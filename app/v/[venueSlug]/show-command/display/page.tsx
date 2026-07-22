"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import {
  DisplayCommandsRepository,
  NowPlayingSessionsRepository,
  resolveVenue,
  type DisplayCommandRow,
  type NowPlayingSessionRow,
} from "@/lib/repositories/show-command-repository";
import { parseMediaUrl } from "@/lib/utils/media-embed";
import { getCountryByCode } from "@/lib/utils/country-flags";
import { VenueIdleExperience } from "@/components/show-command/VenueIdleExperience";

export default function VenueTVDisplayPage() {
  const params = useParams();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";

  const [venueId, setVenueId] = useState("");
  const [activeCommand, setActiveCommand] = useState<DisplayCommandRow | null>(null);
  const [nowPlaying, setNowPlaying] = useState<NowPlayingSessionRow | null>(null);
  const [displayState, setDisplayState] = useState<"connected" | "showing_loop" | "showing_overlay" | "playing_media" | "emergency_blank">("connected");

  // 1. Resolve Venue ID
  useEffect(() => {
    (async () => {
      const v = await resolveVenue(supabase, venueSlug);
      if (v) setVenueId(v.venueId);
    })();
  }, [venueSlug, supabase]);

  // 2. Fetch Initial State & Subscribe via Supabase Realtime
  useEffect(() => {
    if (!venueId) return;

    const loadData = async () => {
      const cmd = await DisplayCommandsRepository.getActiveCommand(supabase, venueId);
      const np = await NowPlayingSessionsRepository.getCurrent(supabase, venueId);
      if (cmd) setActiveCommand(cmd);
      if (np) setNowPlaying(np);
    };

    loadData();

    // Subscribe to display_commands channel
    const channel = supabase
      .channel(`display-screen-${venueId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "display_commands", filter: `venue_id=eq.${venueId}` },
        (payload: any) => {
          if (payload.new && payload.new.is_active) {
            setActiveCommand(payload.new as DisplayCommandRow);
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "now_playing_sessions", filter: `venue_id=eq.${venueId}` },
        (payload: any) => {
          if (payload.new && !payload.new.ended_at) {
            setNowPlaying(payload.new as NowPlayingSessionRow);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [venueId, supabase]);

  const commandType = activeCommand?.command_type || "show_venue_logo";
  const payload = activeCommand?.payload || {};

  // Emergency Fade to Black / Clear Screen
  if (commandType === "fade_to_black" || commandType === "emergency_hide") {
    return <div className="fixed inset-0 bg-black z-50 flex items-center justify-center text-black selection:bg-none" />;
  }

  const media = parseMediaUrl(payload.mediaUrl || nowPlaying?.source_url || "");
  const guestCountry = getCountryByCode(payload.guestCountryCode || "AE");
  const showFlagOnScreen = payload.privacyLevel === "screen_approved";

  // If no specific media or overlay is triggered, render the Venue Idle Experience
  if (commandType === "show_venue_logo" && !nowPlaying) {
    return <VenueIdleExperience venueName="ORA CLUB DUBAI" headlineDjName="DJ GUEST STAR" />;
  }

  return (
    <main className="fixed inset-0 bg-[#050505] text-white font-sans overflow-hidden select-none flex flex-col justify-between">
      {/* ── Background Media Layer ── */}
      <div className="absolute inset-0 z-0 opacity-80 pointer-events-none">
        {media.isEmbeddable && media.embedUrl ? (
          <iframe
            src={media.embedUrl}
            title="Venue Display Stream"
            className="w-full h-full border-0 scale-105"
            allow="autoplay; encrypted-media"
          />
        ) : (
          <VenueIdleExperience venueName="ORA CLUB DUBAI" />
        )}
      </div>

      {/* ── Top Header Banner ── */}
      <header className="relative z-10 px-12 py-8 bg-gradient-to-b from-black/90 via-black/50 to-transparent flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full border border-[#d8aa55] bg-black/60 flex items-center justify-center text-xl font-bold text-[#d8aa55]">
            ORA
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-widest text-[#d8aa55] uppercase">ORA CLUB DUBAI</h1>
            <p className="text-xs text-gray-400 font-mono tracking-wider">LIVE ENTERTAINMENT BROADCAST</p>
          </div>
        </div>

        {/* Live Clock */}
        <div className="text-right font-mono">
          <div className="text-3xl font-bold text-white tracking-widest">
            {new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false })}
          </div>
          <div className="text-xs text-[#d8aa55] tracking-widest uppercase">STAGE COMMAND ACTIVE</div>
        </div>
      </header>

      {/* ── Center Stage Overlay Content ── */}
      <div className="relative z-20 flex-1 flex items-center justify-center px-12 py-6">
        {/* CHAMPAGNE PARADE CELEBRATION */}
        {commandType === "show_champagne" && (
          <div className="animate-fade-in text-center p-12 bg-black/80 backdrop-blur-md border-2 border-[#d8aa55] rounded-3xl max-w-4xl shadow-[0_0_80px_rgba(216,170,85,0.4)] flex flex-col items-center gap-6">
            <div className="text-7xl animate-bounce">🥂🍾✨</div>
            <div>
              <span className="px-4 py-1.5 rounded-full bg-[#d8aa55]/20 border border-[#d8aa55] text-[#d8aa55] text-sm font-bold tracking-widest uppercase">
                CHAMPAGNE SHOW IN PROGRESS
              </span>
              <h2 className="text-5xl font-black text-white mt-4 uppercase tracking-wider flex items-center justify-center gap-4">
                {showFlagOnScreen && <span>{guestCountry.flag}</span>}
                <span>{payload.guestName || "VIP GUEST"} — TABLE {payload.tableNumber || "VIP"}</span>
              </h2>
              {payload.packageName && (
                <p className="text-2xl text-[#d8aa55] font-serif italic mt-2">{payload.packageName}</p>
              )}
            </div>
            {payload.message && (
              <p className="text-xl text-gray-300 italic max-w-xl">"{payload.message}"</p>
            )}
          </div>
        )}

        {/* BIRTHDAY CELEBRATION */}
        {commandType === "show_birthday" && (
          <div className="animate-fade-in text-center p-12 bg-black/80 backdrop-blur-md border-2 border-purple-500 rounded-3xl max-w-4xl shadow-[0_0_80px_rgba(168,85,247,0.4)] flex flex-col items-center gap-6">
            <div className="text-7xl animate-bounce">🎂🎉👑</div>
            <div>
              <span className="px-4 py-1.5 rounded-full bg-purple-500/20 border border-purple-500 text-purple-400 text-sm font-bold tracking-widest uppercase">
                HAPPY BIRTHDAY CELEBRATION
              </span>
              <h2 className="text-6xl font-black text-white mt-4 uppercase tracking-wider flex items-center justify-center gap-4">
                {showFlagOnScreen && <span>{guestCountry.flag}</span>}
                <span>{payload.guestName || "BIRTHDAY VIP"}</span>
              </h2>
              <p className="text-2xl text-purple-300 font-bold mt-2">TABLE {payload.tableNumber || "RESERVED"}</p>
            </div>
            {payload.message && (
              <p className="text-xl text-gray-200 italic max-w-xl">"{payload.message}"</p>
            )}
          </div>
        )}

        {/* GUEST MESSAGE OVERLAY */}
        {commandType === "show_guest_message" && (
          <div className="animate-fade-in text-center p-10 bg-black/80 backdrop-blur-md border border-[#d8aa55]/40 rounded-2xl max-w-3xl shadow-2xl">
            <h3 className="text-xs font-semibold text-[#d8aa55] uppercase tracking-widest">VIP ANNOUNCEMENT</h3>
            <h2 className="text-4xl font-bold text-white mt-3">{payload.guestName || "TABLE ANNOUNCEMENT"}</h2>
            <p className="text-2xl text-gray-200 mt-4 italic font-serif">"{payload.message || "Welcome to ORA Club Dubai"}"</p>
          </div>
        )}

        {/* COUNTDOWN TIMER */}
        {commandType === "show_countdown" && (
          <div className="animate-fade-in text-center p-12 bg-black/80 backdrop-blur-md border border-[#d8aa55] rounded-3xl">
            <h3 className="text-sm font-bold text-[#d8aa55] uppercase tracking-widest">HEADLINE SHOW IN</h3>
            <div className="text-8xl font-black text-white font-mono my-4 tracking-widest">
              {payload.countdownSeconds || "00:30"}
            </div>
            <p className="text-lg text-gray-400 uppercase tracking-widest">{payload.eventTitle || "MAIN EVENT CELEBRATION"}</p>
          </div>
        )}
      </div>

      {/* ── Bottom Now Playing Ticker ── */}
      <footer className="relative z-10 px-12 py-6 bg-gradient-to-t from-black/90 via-black/60 to-transparent flex items-center justify-between border-t border-[#ffffff10]">
        {nowPlaying ? (
          <div className="flex items-center gap-6">
            <div className="w-4 h-4 rounded-full bg-[#57c98a] animate-pulse" />
            <div>
              <span className="text-[10px] text-gray-400 font-mono tracking-widest uppercase">NOW PLAYING</span>
              <div className="text-xl font-bold text-white tracking-wide">{nowPlaying.track_title}</div>
              <div className="text-sm text-[#d8aa55] font-medium">{nowPlaying.artist}</div>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3 text-gray-400 text-sm font-mono">
            <span className="w-3 h-3 rounded-full bg-[#d8aa55]" />
            <span>ORA CONTROL ROOM STAGE ACTIVE</span>
          </div>
        )}

        <div className="text-xs text-gray-500 font-mono">NIGHTOPS OS BROADCAST SYSTEM</div>
      </footer>
    </main>
  );
}
