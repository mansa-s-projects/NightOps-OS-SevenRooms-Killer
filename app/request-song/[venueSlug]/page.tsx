"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { SongRequestsRepository, resolveVenue } from "@/lib/repositories/show-command-repository";

export default function GuestSongRequestPage() {
  const params = useParams();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";

  const [venueId, setVenueId] = useState("");
  const [orgId, setOrgId] = useState("");
  const [loadingVenue, setLoadingVenue] = useState(true);

  // Form State
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [tableNumber, setTableNumber] = useState("");
  const [reservationRef, setReservationRef] = useState("");
  const [songTitle, setSongTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [celebrationType, setCelebrationType] = useState("none");
  const [dedicationMessage, setDedicationMessage] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    (async () => {
      const res = await resolveVenue(supabase, venueSlug);
      if (res) {
        setVenueId(res.venueId);
        setOrgId(res.organizationId);
      }
      setLoadingVenue(false);
    })();
  }, [venueSlug, supabase]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!songTitle || !artist || !guestName) {
      setErrorMsg("Please provide your name, song title, and artist.");
      return;
    }

    setSubmitting(true);
    setErrorMsg("");

    try {
      await SongRequestsRepository.createPublic(supabase, {
        organization_id: orgId || "00000000-0000-0000-0000-000000000000",
        venue_id: venueId || null,
        show_request_id: null,
        guest_name: guestName,
        guest_phone: guestPhone || null,
        table_number: tableNumber || null,
        reservation_ref: reservationRef || null,
        song_title: songTitle,
        artist: artist,
        source_url: sourceUrl || null,
        youtube_video_id: null,
        embeddable: true,
        thumbnail_url: null,
        duration_seconds: null,
        dedication_message: dedicationMessage || null,
        celebration_type: celebrationType,
        request_notes: null,
        status: "submitted",
      });

      setSubmittedSuccess(true);
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to submit request. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingVenue) {
    return (
      <div className="min-h-screen bg-[#0b0d0e] text-white flex items-center justify-center p-6">
        <p className="text-gray-400 text-sm">Loading venue request portal...</p>
      </div>
    );
  }

  if (submittedSuccess) {
    return (
      <div className="min-h-screen bg-[#0b0d0e] text-white flex items-center justify-center p-6 select-none">
        <div className="bg-[#121417] border border-[#d8aa55]/30 rounded-2xl p-8 max-w-md w-full text-center space-y-4 shadow-2xl">
          <div className="w-16 h-16 rounded-full bg-[#57c98a]/20 border border-[#57c98a] text-[#57c98a] text-3xl mx-auto flex items-center justify-center">
            ✓
          </div>
          <h2 className="text-2xl font-bold text-white">Request Received!</h2>
          <p className="text-xs text-gray-400">
            Your song request for <span className="text-[#d8aa55] font-semibold">&quot;{songTitle}&quot;</span> has been sent to the DJ booth for moderation.
          </p>
          <button
            onClick={() => {
              setSubmittedSuccess(false);
              setSongTitle("");
              setArtist("");
              setSourceUrl("");
              setDedicationMessage("");
            }}
            className="w-full py-3 rounded-xl bg-[#d8aa55]/20 border border-[#d8aa55]/40 text-[#d8aa55] text-xs font-bold uppercase tracking-wider hover:bg-[#d8aa55]/30 transition-colors mt-4"
          >
            + Submit Another Song Request
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b0d0e] text-white font-sans flex flex-col justify-between p-4 md:p-8">
      <div className="max-w-md mx-auto w-full space-y-6">
        {/* Header */}
        <div className="text-center space-y-2 pt-4">
          <div className="w-14 h-14 rounded-full border border-[#d8aa55] bg-[#121417] mx-auto flex items-center justify-center text-xl font-bold text-[#d8aa55]">
            ORA
          </div>
          <h1 className="text-2xl font-black text-[#d8aa55] uppercase tracking-widest">ORA CLUB DUBAI</h1>
          <p className="text-xs text-gray-400 font-mono">GUEST MUSIC & CELEBRATION PORTAL</p>
        </div>

        {/* Request Form */}
        <form onSubmit={handleSubmit} className="bg-[#121417] border border-[#ffffff10] rounded-2xl p-6 space-y-4 shadow-2xl">
          {errorMsg && (
            <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-xs text-red-400">
              {errorMsg}
            </div>
          )}

          <div className="space-y-1">
            <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Song Title *</label>
            <input
              type="text"
              required
              value={songTitle}
              onChange={(e) => setSongTitle(e.target.value)}
              placeholder="e.g. Pepas"
              className="w-full bg-[#1a1c1e] border border-[#333] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#d8aa55]"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Artist Name *</label>
            <input
              type="text"
              required
              value={artist}
              onChange={(e) => setArtist(e.target.value)}
              placeholder="e.g. Farruko"
              className="w-full bg-[#1a1c1e] border border-[#333] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#d8aa55]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Your Name *</label>
              <input
                type="text"
                required
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="Name"
                className="w-full bg-[#1a1c1e] border border-[#333] rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#d8aa55]"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Table #</label>
              <input
                type="text"
                value={tableNumber}
                onChange={(e) => setTableNumber(e.target.value)}
                placeholder="Table 12"
                className="w-full bg-[#1a1c1e] border border-[#333] rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#d8aa55]"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">YouTube / Music URL (Optional)</label>
            <input
              type="url"
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              placeholder="https://youtu.be/..."
              className="w-full bg-[#1a1c1e] border border-[#333] rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#d8aa55]"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Celebration Type</label>
            <select
              value={celebrationType}
              onChange={(e) => setCelebrationType(e.target.value)}
              className="w-full bg-[#1a1c1e] border border-[#333] rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#d8aa55]"
            >
              <option value="none">Standard Song Request</option>
              <option value="birthday">🎂 Birthday Celebration</option>
              <option value="anniversary">🥂 Anniversary</option>
              <option value="vip_arrival">👑 VIP Arrival</option>
              <option value="bottle_show">🍾 Bottle Show</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Dedication / Message</label>
            <textarea
              rows={2}
              value={dedicationMessage}
              onChange={(e) => setDedicationMessage(e.target.value)}
              placeholder="Shoutout message or notes for DJ..."
              className="w-full bg-[#1a1c1e] border border-[#333] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#d8aa55]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-xl bg-[#d8aa55] text-black font-extrabold text-sm uppercase tracking-wider hover:bg-[#e8ba65] transition-colors shadow-lg mt-2"
          >
            {submitting ? "Submitting Request..." : "🎵 Submit Song Request to DJ"}
          </button>
        </form>
      </div>

      <footer className="text-center py-6 text-[10px] text-gray-500 font-mono">
        POWERED BY NIGHTOPS OS CONTROL ROOM
      </footer>
    </div>
  );
}
