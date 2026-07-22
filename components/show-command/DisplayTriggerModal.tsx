"use client";

import { useState } from "react";

interface DisplayTriggerModalProps {
  open: boolean;
  commandType: string | null;
  onClose: () => void;
  onConfirm: (commandType: string, payload: Record<string, any>) => Promise<void>;
}

export function DisplayTriggerModal({ open, commandType, onClose, onConfirm }: DisplayTriggerModalProps) {
  const [guestName, setGuestName] = useState("");
  const [tableNumber, setTableNumber] = useState("");
  const [packageName, setPackageName] = useState("");
  const [message, setMessage] = useState("");
  const [countdownSeconds, setCountdownSeconds] = useState("00:30");
  const [eventTitle, setEventTitle] = useState("Headline Show Drop");
  const [loading, setLoading] = useState(false);

  if (!open || !commandType) return null;

  const titleMap: Record<string, string> = {
    show_champagne: "🥂 Dispatch Champagne Bottle Parade Trigger",
    show_birthday: "🎂 Dispatch Birthday Celebration Banner",
    show_countdown: "⏱ Trigger Live Stage Countdown Timer",
    show_venue_logo: "🏛 Broadcast Venue Logo Watermark",
    fade_to_black: "⬛ Fade Screens to Black",
    clear_screen: "🧹 Clear Active Screen Overlay",
  };

  const handleConfirm = async () => {
    setLoading(true);
    let payload: Record<string, any> = {};

    if (commandType === "show_champagne") {
      payload = { guestName: guestName || "VIP Guest", tableNumber: tableNumber || "VIP 01", packageName: packageName || "Dom Pérignon Parade", message: message || "Celebrating Bottle Show" };
    } else if (commandType === "show_birthday") {
      payload = { guestName: guestName || "Birthday VIP", tableNumber: tableNumber || "VIP", message: message || "Happy Birthday!" };
    } else if (commandType === "show_countdown") {
      payload = { countdownSeconds, eventTitle };
    }

    try {
      await onConfirm(commandType, payload);
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#121417] border border-[#d8aa55]/30 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#ffffff0d] pb-3">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">{titleMap[commandType] || "Trigger Screen Command"}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-lg">✕</button>
        </div>

        {/* Dynamic Form Content */}
        {commandType === "show_champagne" && (
          <div className="space-y-3">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-gray-400 uppercase">Guest Name</label>
              <input type="text" value={guestName} onChange={(e) => setGuestName(e.target.value)} placeholder="Table 12 VIP" className="w-full bg-[#1a1c1e] border border-[#333] rounded-lg px-3 py-2 text-xs text-white" />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-gray-400 uppercase">Table #</label>
              <input type="text" value={tableNumber} onChange={(e) => setTableNumber(e.target.value)} placeholder="Table 12" className="w-full bg-[#1a1c1e] border border-[#333] rounded-lg px-3 py-2 text-xs text-white" />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-gray-400 uppercase">Package Name</label>
              <input type="text" value={packageName} onChange={(e) => setPackageName(e.target.value)} placeholder="Dom Pérignon Parade" className="w-full bg-[#1a1c1e] border border-[#333] rounded-lg px-3 py-2 text-xs text-white" />
            </div>
          </div>
        )}

        {commandType === "show_birthday" && (
          <div className="space-y-3">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-gray-400 uppercase">Birthday Guest Name</label>
              <input type="text" value={guestName} onChange={(e) => setGuestName(e.target.value)} placeholder="Alexander" className="w-full bg-[#1a1c1e] border border-[#333] rounded-lg px-3 py-2 text-xs text-white" />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-gray-400 uppercase">Table #</label>
              <input type="text" value={tableNumber} onChange={(e) => setTableNumber(e.target.value)} placeholder="VIP 04" className="w-full bg-[#1a1c1e] border border-[#333] rounded-lg px-3 py-2 text-xs text-white" />
            </div>
          </div>
        )}

        {commandType === "show_countdown" && (
          <div className="space-y-3">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-gray-400 uppercase">Countdown Seconds (MM:SS)</label>
              <input type="text" value={countdownSeconds} onChange={(e) => setCountdownSeconds(e.target.value)} placeholder="00:30" className="w-full bg-[#1a1c1e] border border-[#333] rounded-lg px-3 py-2 text-xs text-white" />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-gray-400 uppercase">Event Title</label>
              <input type="text" value={eventTitle} onChange={(e) => setEventTitle(e.target.value)} placeholder="Headline Show Drop" className="w-full bg-[#1a1c1e] border border-[#333] rounded-lg px-3 py-2 text-xs text-white" />
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button onClick={onClose} className="px-4 py-2 rounded-lg bg-[#222] text-gray-300 text-xs hover:text-white">Cancel</button>
          <button onClick={handleConfirm} disabled={loading} className="px-5 py-2 rounded-lg bg-[#d8aa55] text-black font-extrabold text-xs uppercase tracking-wider hover:bg-[#e8ba65] transition-colors">
            {loading ? "Dispatching..." : "⚡ Broadcast Trigger Now"}
          </button>
        </div>
      </div>
    </div>
  );
}
