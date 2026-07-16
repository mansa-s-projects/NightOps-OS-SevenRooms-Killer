"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export type VenuePickerVenue = {
  slug: string;
  name: string;
  displayName: string;
  subtitle: string;
  status: "LIVE" | "CLOSED";
  guests: number;
  staff: number;
  capacity: number;
  accent: string;
  backgroundImage: string | null;
};

type Props = {
  venue: VenuePickerVenue;
};

export function VenuePickerCard({ venue }: Props) {
  const isLive = venue.status === "LIVE";

  return (
    <article
      className="group relative isolate flex flex-col min-w-0 overflow-hidden rounded-2xl border bg-[#0a0b0d] shadow-2xl transition-transform duration-500 hover:-translate-y-1.5"
      style={{
        borderColor: `${venue.accent}26`,
        boxShadow: `0 30px 80px rgba(0,0,0,0.65), 0 0 40px ${venue.accent}0c`,
      }}
    >
      {/* ── Logo Panel ── */}
      <div
        className="relative w-full overflow-hidden flex items-center justify-center"
        style={{
          aspectRatio: "16/10",
          background: `radial-gradient(ellipse 80% 70% at 50% 44%, ${venue.accent}1f 0%, ${venue.accent}0d 28%, #0d0f12 58%, #0a0b0d 100%)`,
        }}
      >
        {/* Soft themed aura that melts into the background */}
        <div
          className="absolute left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[70px]"
          style={{ width: "72%", height: "72%", background: venue.accent, opacity: 0.1 }}
        />
        <div
          className="absolute left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[120px]"
          style={{ width: "90%", height: "90%", background: venue.accent, opacity: 0.06 }}
        />

        {/* Venue logo (centered) */}
        {venue.backgroundImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={venue.backgroundImage}
            alt={`${venue.displayName} logo`}
            className="relative z-10 h-[68%] w-auto max-w-[78%] object-contain drop-shadow-[0_12px_30px_rgba(0,0,0,0.55)]"
            draggable={false}
          />
        ) : (
          <div
            className="relative z-10 flex h-[68%] w-[68%] items-center justify-center rounded-full border text-4xl font-bold"
            style={{ borderColor: `${venue.accent}55`, color: venue.accent, background: `${venue.accent}14` }}
          >
            {venue.displayName.charAt(0)}
          </div>
        )}

        {/* Top accent line */}
        <div
          className="absolute top-0 left-0 right-0 h-px"
          style={{ background: `${venue.accent}66` }}
        />

        {/* ── Status badges (overlaid) ── */}
        <div className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between p-4">
          <div
            className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[9px] font-semibold tracking-[0.18em] backdrop-blur-sm"
            style={{
              borderColor: `${venue.accent}60`,
              color: venue.accent,
              backgroundColor: `${venue.accent}14`,
            }}
          >
            <span className="relative inline-flex w-1.5 h-1.5">
              <span
                className="absolute inset-0 rounded-full bg-current opacity-75 animate-ping"
                style={{ animationDuration: "2s" }}
              />
              <span className="relative inline-block w-1.5 h-1.5 rounded-full bg-current" />
            </span>
            {venue.status}
          </div>

          <span className="rounded-full border border-white/10 bg-black/45 px-2.5 py-1 text-[9px] uppercase tracking-[0.18em] text-white/60 backdrop-blur-sm">
            Command Ready
          </span>
        </div>
      </div>

      {/* ── Body ── */}
      <div className="flex flex-col gap-4 p-5 pt-4">
        {/* Venue name (theme color) */}
        <h2
          className="text-[clamp(22px,2.4vw,30px)] font-bold tracking-[-0.01em] leading-none"
          style={{ color: venue.accent }}
        >
          {venue.displayName.toUpperCase()}
        </h2>

        {/* Location */}
        <p className="text-[11px] text-gray-500 leading-relaxed tracking-wide">
          {venue.subtitle}
        </p>

        {/* ── Stats panel ── */}
        <div className="grid grid-cols-3 overflow-hidden rounded-xl border border-white/8 bg-black/40">
          <Stat label="Guests now" value={venue.guests.toLocaleString()} />
          <Stat label="Staff" value={String(venue.staff)} bordered />
          <Stat label="Capacity" value={`${venue.capacity}%`} />
        </div>

        {/* ── Enter venue button ── */}
        <Link
          href={isLive ? `/v/${venue.slug}/command` : "#"}
          aria-disabled={!isLive}
          tabIndex={isLive ? 0 : -1}
          className="relative flex items-center justify-center gap-2.5 w-full min-h-[56px] rounded-xl border text-sm font-semibold tracking-wide transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0b0d] overflow-hidden"
          style={{
            borderColor: `${venue.accent}70`,
            color: venue.accent,
            background: `linear-gradient(180deg, ${venue.accent}1a, ${venue.accent}06)`,
            boxShadow: `inset 0 1px 0 ${venue.accent}30`,
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.boxShadow = `inset 0 1px 0 ${venue.accent}40, 0 0 24px ${venue.accent}22`;
            e.currentTarget.style.borderColor = `${venue.accent}99`;
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.boxShadow = `inset 0 1px 0 ${venue.accent}30`;
            e.currentTarget.style.borderColor = `${venue.accent}70`;
          }}
        >
          {isLive ? "Enter venue" : "Currently closed"}
          {isLive && (
            <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          )}
        </Link>
      </div>
    </article>
  );
}

function Stat({
  label,
  value,
  bordered = false,
}: {
  label: string;
  value: string;
  bordered?: boolean;
}) {
  return (
    <div
      className={`px-2 py-3.5 text-center ${bordered ? "border-x border-white/8" : ""}`}
    >
      <p className="text-[9px] uppercase tracking-[0.14em] text-gray-500 font-medium">
        {label}
      </p>
      <p className="mt-1 text-lg font-semibold text-white tabular-nums leading-none">
        {value}
      </p>
    </div>
  );
}
