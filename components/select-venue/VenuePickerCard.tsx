"use client";

import { useReducedMotion } from "framer-motion";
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
  const shouldReduceMotion = useReducedMotion();

  return (
    <article
      className="group relative isolate flex flex-col min-w-0 overflow-hidden rounded-[28px] border bg-[#08090b] shadow-2xl"
      style={{
        borderColor: `${venue.accent}18`,
        boxShadow: `0 25px 80px rgba(0,0,0,0.6), 0 0 40px ${venue.accent}0c`,
      }}
    >
      {/* Hover effect layers */}
      <div
        className="absolute inset-0 transition-all duration-500 pointer-events-none"
        style={{
          opacity: 0,
          transition: "opacity 0.5s ease",
        }}
        onMouseEnter={(e) => {
          if (!shouldReduceMotion) {
            e.currentTarget.style.opacity = "1";
            e.currentTarget.parentElement!.style.transform = "translateY(-4px)";
          }
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.opacity = "0";
          e.currentTarget.parentElement!.style.transform = "translateY(0)";
        }}
      />

      {/* ── Image Section ── */}
      <div className="relative w-full overflow-hidden" style={{ aspectRatio: "16/10" }}>
        {/* Background image */}
        <div
          className="absolute inset-0 bg-cover bg-center transition-transform duration-700 ease-out"
          style={{
            backgroundImage: venue.backgroundImage
              ? `url("${venue.backgroundImage}")`
              : `linear-gradient(145deg, ${venue.accent}22, #08090b)`,
            transform: "scale(1)",
          }}
          onMouseEnter={(e) => {
            if (!shouldReduceMotion) e.currentTarget.style.transform = "scale(1.025)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = "scale(1)";
          }}
        />

        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-black/30 to-[#08090b]" />
        <div className="absolute inset-0" style={{ background: `linear-gradient(to top, ${venue.accent}12, transparent 40%)` }} />

        {/* Top accent line */}
        <div className="absolute top-0 left-0 right-0 h-px" style={{ background: `${venue.accent}60` }} />

        {/* ── Status Bar (overlaid on image) ── */}
        <div className="absolute top-0 left-0 right-0 z-10 flex items-center justify-between p-4">
          <div
            className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[9px] font-semibold tracking-[0.18em] backdrop-blur-sm"
            style={{
              borderColor: `${venue.accent}60`,
              color: venue.accent,
              backgroundColor: `${venue.accent}10`,
            }}
          >
            <span className="relative inline-flex w-1.5 h-1.5">
              <span className="absolute inset-0 rounded-full bg-current opacity-75 animate-ping" style={{ animationDuration: "2s" }} />
              <span className="relative inline-block w-1.5 h-1.5 rounded-full bg-current" />
            </span>
            {venue.status}
          </div>

          <span className="rounded-full border border-white/8 bg-black/40 px-2.5 py-1 text-[9px] uppercase tracking-[0.18em] text-white/60 backdrop-blur-sm">
            Command Ready
          </span>
        </div>

        {/* ── Venue Title (overlaid on image) ── */}
        <div className="absolute bottom-0 left-0 right-0 p-5 pb-4">
          <h2
            className="text-[clamp(20px,2.2vw,28px)] font-bold tracking-[-0.01em] leading-none"
            style={{ color: venue.accent }}
          >
            {venue.displayName.toUpperCase()}
          </h2>
        </div>
      </div>

      {/* ── Content Section ── */}
      <div className="flex flex-col gap-4 p-5 pt-3">
        {/* Location */}
        <p className="text-[11px] text-gray-500 leading-relaxed tracking-wide">
          {venue.subtitle}
        </p>

        {/* ── Stats Panel ── */}
        <div className="grid grid-cols-3 overflow-hidden rounded-xl border border-white/8 bg-black/40">
          <Stat label="Guests now" value={venue.guests.toLocaleString()} />
          <Stat label="Staff" value={String(venue.staff)} bordered />
          <Stat label="Capacity" value={`${venue.capacity}%`} />
        </div>

        {/* ── Enter Venue Button ── */}
        <Link
          href={isLive ? `/v/${venue.slug}/command` : "#"}
          aria-disabled={!isLive}
          tabIndex={isLive ? 0 : -1}
          className="relative flex items-center justify-center gap-2.5 w-full min-h-[56px] rounded-xl border text-sm font-semibold tracking-wide transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#08090b] overflow-hidden"
          style={{
            borderColor: `${venue.accent}70`,
            color: venue.accent,
            background: `linear-gradient(180deg, ${venue.accent}18, ${venue.accent}06)`,
            boxShadow: `inset 0 1px 0 ${venue.accent}30`,
          }}
          onMouseEnter={(e) => {
            if (!shouldReduceMotion) {
              e.currentTarget.style.boxShadow = `inset 0 1px 0 ${venue.accent}40, 0 0 24px ${venue.accent}20`;
              e.currentTarget.style.borderColor = `${venue.accent}99`;
            }
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.boxShadow = `inset 0 1px 0 ${venue.accent}30`;
            e.currentTarget.style.borderColor = `${venue.accent}70`;
          }}
          onFocus={(e) => {
            e.currentTarget.style.boxShadow = `0 0 0 2px ${venue.accent}66`;
          }}
          onBlur={(e) => {
            e.currentTarget.style.boxShadow = `inset 0 1px 0 ${venue.accent}30`;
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