"use client";

import { useState, FormEvent } from "react";

export function BookingForm({
  venueSlug,
  accent,
}: {
  venueSlug: string;
  accent: string;
}) {
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [partySize, setPartySize] = useState("2");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("21:00");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    if (!date || !guestName) {
      setError("Please add your name and a date.");
      return;
    }
    setLoading(true);
    try {
      const reservationDate = new Date(`${date}T${time || "21:00"}`).toISOString();
      const res = await fetch("/api/booking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          venueSlug,
          guestName,
          guestPhone: guestPhone || undefined,
          guestEmail: guestEmail || undefined,
          partySize: Number(partySize) || 1,
          reservationDate,
          notes: notes || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Booking failed.");
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Booking failed.");
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className="rounded-xl border border-green-800/40 bg-green-950/30 px-4 py-5 text-sm text-green-200">
        Request received. We&apos;ll confirm your reservation by message shortly.
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-3">
      <input
        type="text"
        value={guestName}
        onChange={(e) => setGuestName(e.target.value)}
        placeholder="Your name"
        className="h-11 rounded-lg border border-white/10 bg-black/30 px-3 text-sm text-[#f7f0e5] outline-none focus:border-white/30"
      />
      <div className="grid grid-cols-2 gap-3">
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="h-11 rounded-lg border border-white/10 bg-black/30 px-3 text-sm text-[#f7f0e5] outline-none focus:border-white/30 [color-scheme:dark]"
        />
        <input
          type="time"
          value={time}
          onChange={(e) => setTime(e.target.value)}
          className="h-11 rounded-lg border border-white/10 bg-black/30 px-3 text-sm text-[#f7f0e5] outline-none focus:border-white/30 [color-scheme:dark]"
        />
      </div>
      <input
        type="number"
        min="1"
        value={partySize}
        onChange={(e) => setPartySize(e.target.value)}
        placeholder="Party size"
        className="h-11 rounded-lg border border-white/10 bg-black/30 px-3 text-sm text-[#f7f0e5] outline-none focus:border-white/30"
      />
      <input
        type="tel"
        value={guestPhone}
        onChange={(e) => setGuestPhone(e.target.value)}
        placeholder="Phone (for WhatsApp confirm)"
        className="h-11 rounded-lg border border-white/10 bg-black/30 px-3 text-sm text-[#f7f0e5] outline-none focus:border-white/30"
      />
      <input
        type="email"
        value={guestEmail}
        onChange={(e) => setGuestEmail(e.target.value)}
        placeholder="Email (optional)"
        className="h-11 rounded-lg border border-white/10 bg-black/30 px-3 text-sm text-[#f7f0e5] outline-none focus:border-white/30"
      />
      <textarea
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="Notes (occasion, preferences…)"
        rows={2}
        className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-[#f7f0e5] outline-none focus:border-white/30"
      />
      {error && <p className="text-xs text-red-400">{error}</p>}
      <button
        type="submit"
        disabled={loading}
        className="h-11 rounded-lg font-medium text-black transition disabled:opacity-50"
        style={{ background: accent }}
      >
        {loading ? "Sending…" : "Request reservation"}
      </button>
    </form>
  );
}
