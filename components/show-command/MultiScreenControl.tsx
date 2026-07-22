"use client";

import { useState, useEffect } from "react";
import {
  DisplayTargetsRepository,
  DisplayCommandsRepository,
  type DisplayTargetRow,
} from "@/lib/repositories/show-command-repository";
import { DisplayTriggerModal } from "@/components/show-command/DisplayTriggerModal";

interface MultiScreenControlProps {
  venueId: string;
  organizationId: string;
  supabase: any;
  onLaunchTVMode: () => void;
}

export function MultiScreenControl({
  venueId,
  organizationId,
  supabase,
  onLaunchTVMode,
}: MultiScreenControlProps) {
  const [screens, setScreens] = useState<DisplayTargetRow[]>([]);
  const [selectedScreenId, setSelectedScreenId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");

  // Modal Trigger state
  const [activeModalCommand, setActiveModalCommand] = useState<string | null>(null);

  // Default preset screens if database is empty
  const defaultScreens: Partial<DisplayTargetRow>[] = [
    { screen_name: "Main Stage LED Wall", screen_type: "main_led", zone_name: "Main Room", orientation: "landscape", is_online: true },
    { screen_name: "DJ Booth Monitor", screen_type: "dj_booth", zone_name: "DJ Stage", orientation: "landscape", is_online: true },
    { screen_name: "VIP Lounge Display", screen_type: "vip_screen", zone_name: "VIP Mezzanine", orientation: "landscape", is_online: true },
    { screen_name: "Entrance Arrival Screen", screen_type: "entrance", zone_name: "Foyer", orientation: "portrait", is_online: true },
    { screen_name: "Main Bar Display", screen_type: "bar_screen", zone_name: "Bar 1", orientation: "landscape", is_online: false },
  ];

  useEffect(() => {
    if (!venueId) return;
    (async () => {
      const data = await DisplayTargetsRepository.list(supabase, venueId);
      if (data && data.length > 0) {
        setScreens(data);
      } else {
        setScreens(defaultScreens as DisplayTargetRow[]);
      }
    })();
  }, [venueId, supabase]);

  const handleSendCommand = async (commandType: string, payload: Record<string, any> = {}) => {
    if (!venueId || !organizationId) return;
    setLoading(true);
    try {
      await DisplayCommandsRepository.sendCommand(supabase, {
        organization_id: organizationId,
        venue_id: venueId,
        target_screen_id: selectedScreenId,
        command_type: commandType,
        payload,
      });
      setStatusMsg(`Dispatched '${commandType.replace(/_/g, " ")}' to ${selectedScreenId ? "Selected Screen" : "ALL SCREENS"}`);
      setTimeout(() => setStatusMsg(""), 4000);
    } catch (err: any) {
      setStatusMsg(err?.message || "Failed to dispatch display command");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Action Header */}
      <div className="flex items-center justify-between bg-[#121417] p-4 rounded-xl border border-[#ffffff0d]">
        <div>
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">Multi-Screen Stage Matrix</h3>
          <p className="text-xs text-gray-400">Control venue displays, LED walls, and presentation routes in real time</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={onLaunchTVMode}
            className="px-4 py-2 text-xs rounded bg-[#d8aa55]/20 border border-[#d8aa55]/40 text-[#d8aa55] font-bold hover:bg-[#d8aa55]/30 transition-colors flex items-center gap-2"
          >
            📺 Launch Venue TV Mode Route
          </button>
          <button
            onClick={() => handleSendCommand("emergency_hide")}
            className="px-4 py-2 text-xs rounded bg-red-500/20 border border-red-500/40 text-red-400 font-bold hover:bg-red-500/30 transition-colors"
          >
            🛑 Emergency Hide All Screens
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="p-3 bg-[#d8aa55]/10 border border-[#d8aa55]/30 rounded text-xs text-[#d8aa55]">
          {statusMsg}
        </div>
      )}

      {/* Screen Target Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <div
          onClick={() => setSelectedScreenId(null)}
          className={`p-4 rounded-xl border cursor-pointer transition-all ${
            selectedScreenId === null
              ? "bg-[#d8aa55]/15 border-[#d8aa55]"
              : "bg-[#15171a] border-[#ffffff0d] hover:border-gray-600"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-white uppercase">ALL SCREENS</span>
            <span className="w-2.5 h-2.5 rounded-full bg-[#57c98a]" />
          </div>
          <p className="text-[10px] text-gray-400 mt-2">Broadcast to entire venue display matrix</p>
        </div>

        {screens.map((screen, idx) => (
          <div
            key={screen.id || idx}
            onClick={() => setSelectedScreenId(screen.id || null)}
            className={`p-4 rounded-xl border cursor-pointer transition-all ${
              selectedScreenId === screen.id
                ? "bg-[#d8aa55]/15 border-[#d8aa55]"
                : "bg-[#15171a] border-[#ffffff0d] hover:border-gray-600"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white truncate">{screen.screen_name}</span>
              <span
                className={`w-2 h-2 rounded-full ${screen.is_online ? "bg-[#57c98a]" : "bg-gray-600"}`}
              />
            </div>
            <div className="text-[10px] text-[#d8aa55] font-mono mt-1 uppercase">{screen.zone_name || "Zone 1"}</div>
            <div className="flex items-center justify-between mt-3 text-[10px] text-gray-500 font-mono">
              <span>{screen.orientation}</span>
              <span>{screen.is_online ? "ONLINE" : "STANDBY"}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Instant Command Dispatcher Controls */}
      <div className="bg-[#121417] p-5 rounded-xl border border-[#ffffff0d] space-y-4">
        <h4 className="text-xs font-bold text-gray-300 uppercase tracking-wider">
          Instant Display Triggers ({selectedScreenId ? "Selected Screen" : "Broadcast All Screens"})
        </h4>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <button
            disabled={loading}
            onClick={() => setActiveModalCommand("show_champagne")}
            className="p-3 rounded-lg bg-[#1a1c1e] border border-[#d8aa55]/30 hover:bg-[#d8aa55]/20 text-[#d8aa55] font-semibold text-xs transition-colors flex items-center justify-center gap-2"
          >
            🥂 Champagne Show
          </button>

          <button
            disabled={loading}
            onClick={() => setActiveModalCommand("show_birthday")}
            className="p-3 rounded-lg bg-[#1a1c1e] border border-purple-500/30 hover:bg-purple-500/20 text-purple-400 font-semibold text-xs transition-colors flex items-center justify-center gap-2"
          >
            🎂 Birthday Banner
          </button>

          <button
            disabled={loading}
            onClick={() => setActiveModalCommand("show_countdown")}
            className="p-3 rounded-lg bg-[#1a1c1e] border border-[#57c98a]/30 hover:bg-[#57c98a]/20 text-[#57c98a] font-semibold text-xs transition-colors flex items-center justify-center gap-2"
          >
            ⏱ Stage Countdown
          </button>

          <button
            disabled={loading}
            onClick={() => handleSendCommand("show_venue_logo")}
            className="p-3 rounded-lg bg-[#1a1c1e] border border-[#333] hover:bg-[#222] text-gray-300 font-semibold text-xs transition-colors"
          >
            🏛 Venue Logo
          </button>

          <button
            disabled={loading}
            onClick={() => handleSendCommand("fade_to_black")}
            className="p-3 rounded-lg bg-[#1a1c1e] border border-red-500/20 hover:bg-red-500/20 text-red-400 font-semibold text-xs transition-colors"
          >
            ⬛ Fade to Black
          </button>

          <button
            disabled={loading}
            onClick={() => handleSendCommand("clear_screen")}
            className="p-3 rounded-lg bg-[#1a1c1e] border border-[#333] hover:bg-[#222] text-gray-300 font-semibold text-xs transition-colors"
          >
            🧹 Clear Overlay
          </button>
        </div>
      </div>

      <DisplayTriggerModal
        open={Boolean(activeModalCommand)}
        commandType={activeModalCommand}
        onClose={() => setActiveModalCommand(null)}
        onConfirm={handleSendCommand}
      />
    </div>
  );
}
