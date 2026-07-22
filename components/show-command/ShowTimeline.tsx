"use client";

import { useState, useEffect } from "react";
import { ShowCuesRepository, type ShowCueRow } from "@/lib/repositories/show-command-repository";

interface ShowTimelineProps {
  venueId: string;
  supabase: any;
}

export function ShowTimeline({ venueId, supabase }: ShowTimelineProps) {
  const [cues, setCues] = useState<ShowCueRow[]>([]);
  const [loading, setLoading] = useState(false);

  // Pre-populated default cues if database has no rows
  const defaultCues: Partial<ShowCueRow>[] = [
    { cue_title: "DJ Warmup & Opening Set", cue_type: "dj_opening", scheduled_time: new Date(Date.now() - 3600000).toISOString(), status: "completed", lighting_cue: "Golden Amber Ambient", screen_cue: "Venue Logo Loop" },
    { cue_title: "VIP Arrival Parade — Table 04", cue_type: "vip_entrance", scheduled_time: new Date(Date.now() - 1200000).toISOString(), status: "completed", table_number: "VIP 04", guest_name: "Sheikh Al Maktoum Party", lighting_cue: "Strobe Blast & Spotlights" },
    { cue_title: "Champagne Show — Table 12", cue_type: "champagne_parade", scheduled_time: new Date(Date.now() + 600000).toISOString(), status: "preparing", table_number: "Table 12", guest_name: "Mr. Henderson", lighting_cue: "Sparkler Parade Flash", screen_cue: "Champagne Animation" },
    { cue_title: "Birthday Celebration — Table 18", cue_type: "birthday_show", scheduled_time: new Date(Date.now() + 2400000).toISOString(), status: "scheduled", table_number: "Table 18", guest_name: "Sarah Miller", lighting_cue: "Purple & Gold Pulse", screen_cue: "Birthday Banner" },
    { cue_title: "Headline Guest DJ Set", cue_type: "headline_dj", scheduled_time: new Date(Date.now() + 4800000).toISOString(), status: "scheduled", lighting_cue: "Full Club Laser & Fog", screen_cue: "Artist Visuals Stream" },
  ];

  useEffect(() => {
    if (!venueId) return;
    (async () => {
      setLoading(true);
      const data = await ShowCuesRepository.list(supabase, venueId);
      if (data && data.length > 0) {
        setCues(data);
      } else {
        setCues(defaultCues as ShowCueRow[]);
      }
      setLoading(false);
    })();
  }, [venueId, supabase]);

  const handleUpdateStatus = async (id: string, status: string) => {
    if (!id) return;
    try {
      await ShowCuesRepository.updateStatus(supabase, id, status);
      const data = await ShowCuesRepository.list(supabase, venueId);
      if (data) setCues(data);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">Tonight's Entertainment Timeline</h3>
          <p className="text-xs text-gray-400">Live sequence of show cues, VIP entrances, and DJ sets</p>
        </div>
      </div>

      <div className="relative border-l-2 border-[#d8aa55]/30 ml-4 pl-6 space-y-6">
        {cues.map((cue, idx) => {
          const isLive = cue.status === "live" || cue.status === "preparing";
          const isDone = cue.status === "completed";

          return (
            <div key={cue.id || idx} className="relative group">
              {/* Dot indicator */}
              <div
                className={`absolute -left-[31px] top-1.5 w-3.5 h-3.5 rounded-full border-2 border-black ${
                  isLive
                    ? "bg-[#d8aa55] ring-4 ring-[#d8aa55]/30 animate-pulse"
                    : isDone
                    ? "bg-[#57c98a]"
                    : "bg-gray-600"
                }`}
              />

              <div className="bg-[#121417] border border-[#ffffff0d] rounded-xl p-4 space-y-2 hover:border-[#d8aa55]/40 transition-all">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold text-[#d8aa55]">
                      {new Date(cue.scheduled_time).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true })}
                    </span>
                    <span className="text-sm font-bold text-white">{cue.cue_title}</span>
                  </div>

                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      isLive
                        ? "bg-[#d8aa55]/20 text-[#d8aa55] border border-[#d8aa55]/40 animate-pulse"
                        : isDone
                        ? "bg-[#57c98a]/20 text-[#57c98a]"
                        : "bg-gray-800 text-gray-400"
                    }`}
                  >
                    {cue.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 pt-2 text-[11px] text-gray-400 font-mono">
                  {cue.table_number && <div>TABLE: <span className="text-white font-bold">{cue.table_number}</span></div>}
                  {cue.guest_name && <div>GUEST: <span className="text-white font-bold">{cue.guest_name}</span></div>}
                  {cue.lighting_cue && <div>LIGHTING: <span className="text-[#d8aa55]">{cue.lighting_cue}</span></div>}
                  {cue.screen_cue && <div>SCREEN: <span className="text-[#d8aa55]">{cue.screen_cue}</span></div>}
                </div>

                {/* Status action buttons */}
                {!isDone && (
                  <div className="flex items-center gap-2 pt-2 border-t border-[#ffffff0a]">
                    <button
                      onClick={() => handleUpdateStatus(cue.id, "live")}
                      className="px-2.5 py-1 rounded text-[11px] bg-[#d8aa55]/20 border border-[#d8aa55]/30 text-[#d8aa55] font-semibold hover:bg-[#d8aa55]/30 transition-colors"
                    >
                      ▶ Trigger Live Cue
                    </button>
                    <button
                      onClick={() => handleUpdateStatus(cue.id, "completed")}
                      className="px-2.5 py-1 rounded text-[11px] bg-[#57c98a]/20 border border-[#57c98a]/30 text-[#57c98a] font-semibold hover:bg-[#57c98a]/30 transition-colors"
                    >
                      ✓ Complete
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
