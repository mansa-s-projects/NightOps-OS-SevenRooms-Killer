"use client";

import Link from "next/link";
import { ArrowUpRight, Radio } from "lucide-react";

export type VenuePickerVenue = {
  slug: string;
  name: string;
  subtitle: string;
  status: "LIVE" | "CLOSED";
  guests: number;
  staff: number;
  capacity: number;
  accent: string;
  backgroundImage?: string;
  logoImage?: string;
};

type Props = {
  venue: VenuePickerVenue;
};

export default function VenuePickerCard({ venue }: Props) {
  const isLive = venue.status === "LIVE";

  return (
    <article
      className="group relative isolate flex min-h-[560px] overflow-hidden rounded-[28px] border bg-[#090c0e] shadow-2xl transition duration-500 hover:-translate-y-1"
      style={{
        borderColor: `${venue.accent}70`,
        boxShadow: `0 25px 80px rgba(0,0,0,.55), 0 0 35px ${venue.accent}18`,
      }}
    >
      <div
        className="absolute inset-0 scale-100 bg-cover bg-center transition duration-700 group-hover:scale-105"
        style={{
          backgroundImage: venue.backgroundImage
            ? `url("${venue.backgroundImage}")`
            : undefined,
        }}
      />

      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,.15)_0%,rgba(0,0,0,.42)_38%,rgba(3,5,6,.98)_77%)]" />
      <div
        className="absolute inset-x-0 top-0 h-px"
        style={{ background: venue.accent }}
      />
      <div
        className="absolute -left-16 top-16 h-40 w-40 rounded-full blur-3xl"
        style={{ backgroundColor: `${venue.accent}24` }}
      />

      <div className="relative z-10 flex w-full flex-col justify-end p-5 sm:p-6 lg:p-7">
        <div className="mb-auto flex items-start justify-between">
          <div
            className="inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[10px] font-semibold tracking-[0.22em]"
            style={{
              borderColor: `${venue.accent}70`,
              color: venue.accent,
              backgroundColor: `${venue.accent}12`,
            }}
          >
            <Radio className="h-3.5 w-3.5" />
            {venue.status}
          </div>

          <span className="rounded-full border border-white/10 bg-black/30 px-3 py-1.5 text-[10px] uppercase tracking-[0.2em] text-white/55 backdrop-blur-xl">
            Command Ready
          </span>
        </div>

        <div className="mb-6 flex flex-col items-center text-center">
          {venue.logoImage ? (
            <div
              className="mb-5 grid h-32 w-32 place-items-center overflow-hidden rounded-full border bg-black/65 p-4 backdrop-blur-xl sm:h-36 sm:w-36"
              style={{
                borderColor: `${venue.accent}85`,
                boxShadow: `0 0 30px ${venue.accent}28`,
              }}
            >
              <img
                src={venue.logoImage}
                alt={`${venue.name} logo`}
                className="h-full w-full object-contain"
                onError={(event) => {
                  event.currentTarget.style.display = "none";
                }}
              />
            </div>
          ) : null}

          <h2
            className="text-3xl font-light tracking-[0.18em] sm:text-4xl"
            style={{ color: venue.accent }}
          >
            {venue.name}
          </h2>
          <p className="mt-3 text-sm text-slate-300/80">{venue.subtitle}</p>
        </div>

        <div className="grid grid-cols-3 overflow-hidden rounded-2xl border border-white/10 bg-black/45 backdrop-blur-xl">
          <Metric label="Guests now" value={venue.guests.toLocaleString()} />
          <Metric label="Staff" value={String(venue.staff)} bordered />
          <Metric label="Capacity" value={`${venue.capacity}%`} />
        </div>

        <Link
          href={`/v/${venue.slug}/command`}
          aria-disabled={!isLive}
          className="mt-4 flex min-h-14 items-center justify-center gap-3 rounded-2xl border text-base font-semibold transition duration-300 hover:brightness-125 focus:outline-none focus:ring-2 focus:ring-white/30"
          style={{
            borderColor: `${venue.accent}90`,
            color: venue.accent,
            background: `linear-gradient(180deg, ${venue.accent}22, ${venue.accent}0c)`,
            boxShadow: `inset 0 1px 0 ${venue.accent}35`,
          }}
        >
          Enter venue
          <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </Link>
      </div>
    </article>
  );
}

function Metric({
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
      className={`px-3 py-4 text-center ${bordered ? "border-x border-white/10" : ""}`}
    >
      <p className="text-[10px] uppercase tracking-[0.14em] text-slate-500">
        {label}
      </p>
      <p className="mt-1 text-xl font-light text-white sm:text-2xl">{value}</p>
    </div>
  );
}