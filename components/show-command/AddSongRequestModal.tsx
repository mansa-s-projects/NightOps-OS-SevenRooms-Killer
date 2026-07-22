"use client";

import { useState } from "react";
import { parseMediaUrl } from "@/lib/utils/media-embed";

interface AddSongRequestModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (formData: {
    guest_name: string;
    table_number: string;
    reservation_ref: string;
    song_title: string;
    artist: string;
    source_url: string;
    celebration_type: string;
    dedication_message: string;
    priority: number;
  }) => Promise<void>;
}

export function AddSongRequestModal({ open, onClose, onSubmit }: AddSongRequestModalProps) {
  const [guestName, setGuestName] = useState("");
  const [tableNumber, setTableNumber] = useState("");
  const [reservationRef, setReservationRef] = useState("");
  const [songTitle, setSongTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [celebrationType, setCelebrationType] = useState("none");
  const [dedicationMessage, setDedicationMessage] = useState("");
  const [priority, setPriority] = useState(0);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  if (!open) return null;

  const parsedMedia = parseMediaUrl(sourceUrl);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!songTitle || !artist || !guestName) {
      setErrorMsg("Guest name, song title, and artist are required.");
      return;
    }

    setLoading(true);
    setErrorMsg("");

    try {
      await onSubmit({
        guest_name: guestName,
        table_number: tableNumber,
        reservation_ref: reservationRef,
        song_title: songTitle,
        artist: artist,
        source_url: sourceUrl,
        celebration_type: celebrationType,
        dedication_message: dedicationMessage,
        priority: priority,
      });

      // Reset and close
      setGuestName("");
      setTableNumber("");
      setSongTitle("");
      setArtist("");
      setSourceUrl("");
      setDedicationMessage("");
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to submit request.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#121417] border border-[#d8aa55]/30 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#ffffff0d] pb-3">
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">Fast Staff Song Request</h3>
            <p className="text-[11px] text-gray-400">Add a guest song or celebration request to stage queue</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-lg">✕</button>
        </div>

        {errorMsg && (
          <div className="p-3 bg-red-500/10 border border-red-500/30 rounded text-xs text-red-400">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-gray-400 uppercase">Guest Name *</label>
              <input
                type="text"
                required
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="Guest Name"
                className="w-full bg-[#1a1c1e] border border-[#333] rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-[#d8aa55]"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-gray-400 uppercase">Table #</label>
              <input
                type="text"
                value={tableNumber}
                onChange={(e) => setTableNumber(e.target.value)}
                placeholder="Table 12"
                className="w-full bg-[#1a1c1e] border border-[#333] rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-[#d8aa55]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-gray-400 uppercase">Song Title *</label>
              <input
                type="text"
                required
                value={songTitle}
                onChange={(e) => setSongTitle(e.target.value)}
                placeholder="Song Title"
                className="w-full bg-[#1a1c1e] border border-[#333] rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-[#d8aa55]"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-gray-400 uppercase">Artist *</label>
              <input
                type="text"
                required
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
                placeholder="Artist Name"
                className="w-full bg-[#1a1c1e] border border-[#333] rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-[#d8aa55]"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-gray-400 uppercase">YouTube Link (Optional)</label>
            <input
              type="url"
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              placeholder="https://youtu.be/..."
              className="w-full bg-[#1a1c1e] border border-[#333] rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-[#d8aa55]"
            />
            {parsedMedia.thumbnailUrl && (
              <div className="flex items-center gap-3 mt-2 p-2 bg-black border border-[#ffffff0a] rounded-lg">
                <img src={parsedMedia.thumbnailUrl} alt="Thumbnail Preview" className="w-12 h-9 object-cover rounded" />
                <span className="text-[10px] text-[#d8aa55] font-mono">YouTube Video Verified (ID: {parsedMedia.videoId})</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-gray-400 uppercase">Celebration Type</label>
              <select
                value={celebrationType}
                onChange={(e) => setCelebrationType(e.target.value)}
                className="w-full bg-[#1a1c1e] border border-[#333] rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-[#d8aa55]"
              >
                <option value="none">Standard Request</option>
                <option value="birthday">🎂 Birthday Celebration</option>
                <option value="anniversary">🥂 Anniversary</option>
                <option value="vip_arrival">👑 VIP Arrival</option>
                <option value="bottle_show">🍾 Champagne Bottle Show</option>
                <option value="custom">✨ Custom Celebration</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-gray-400 uppercase">Priority Level</label>
              <select
                value={priority}
                onChange={(e) => setPriority(Number(e.target.value))}
                className="w-full bg-[#1a1c1e] border border-[#333] rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-[#d8aa55]"
              >
                <option value={0}>Normal Priority</option>
                <option value={1}>High Priority (VIP)</option>
                <option value={2}>URGENT (Champagne Drop)</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-gray-400 uppercase">Dedication Message</label>
            <input
              type="text"
              value={dedicationMessage}
              onChange={(e) => setDedicationMessage(e.target.value)}
              placeholder="Shoutout note for DJ booth..."
              className="w-full bg-[#1a1c1e] border border-[#333] rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-[#d8aa55]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-[#222] text-gray-300 text-xs hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 rounded-lg bg-[#d8aa55] text-black font-extrabold text-xs uppercase tracking-wider hover:bg-[#e8ba65] transition-colors"
            >
              {loading ? "Submitting..." : "Submit to Stage Queue"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
