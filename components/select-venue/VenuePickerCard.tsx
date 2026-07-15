"use client";

import { motion, useReducedMotion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";

export interface VenuePickerVenue {
  id: string;
  slug: string;
  displayName: string;
  location: string;
  accent: string;
  logoPath: string | null;
  venueRole: string;
}

interface VenuePickerCardProps {
  venue: VenuePickerVenue;
  variant: "desktop" | "mobile";
  index: number;
}

const arrowRightSvg = (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M5 12h14" />
    <path d="m12 5 7 7-7 7" />
  </svg>
);

export function VenuePickerCard({ venue, variant, index }: VenuePickerCardProps) {
  const shouldReduceMotion = useReducedMotion();

  const logoSize =
    variant === "mobile" ? "w-[72px] h-[72px]" : "w-[88px] h-[88px] md:w-[96px] md:h-[96px]";

  return (
    <motion.div
      className={
        variant === "desktop"
          ? "relative h-full"
          : "relative overflow-hidden rounded-lg border bg-[#0d0f0f]"
      }
      style={variant === "desktop" ? {} : { borderColor: `${venue.accent}33` }}
      initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: shouldReduceMotion ? 0.2 : 0.6,
        delay: index * 0.15,
        ease: "easeOut",
      }}
      whileHover={shouldReduceMotion ? {} : { y: -4 }}
    >
      {venue.logoPath && (
        <div
          className="absolute left-1/2 -translate-x-1/2"
          style={variant === "desktop" ? { bottom: "18%" } : { bottom: "16px" }}
        >
          <motion.div
            whileHover={shouldReduceMotion ? {} : { scale: 1.1, y: -4 }}
            transition={{ duration: 0.5 }}
          >
            <Image
              src={venue.logoPath}
              alt={`${venue.displayName} logo`}
              width={96}
              height={96}
              className={`${logoSize} object-contain`}
              style={{
                filter: `drop-shadow(0 10px 30px ${venue.accent}66)`,
              }}
            />
          </motion.div>
        </div>
      )}

      {variant === "desktop" && (
        <Link
          href={`/v/${venue.slug}`}
          className="absolute left-1/2 -translate-x-1/2 flex items-center justify-center gap-2 w-[88%] min-h-[52px] border rounded-md bg-transparent transition-all duration-300 focus-visible:outline-none"
          style={{
            borderColor: venue.accent,
            color: venue.accent,
            bottom: "4%",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.boxShadow = `0 0 20px ${venue.accent}44`;
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.boxShadow = `0 0 0px ${venue.accent}00`;
          }}
          onFocus={(e) => {
            e.currentTarget.style.boxShadow = `0 0 0 2px ${venue.accent}88`;
          }}
          onBlur={(e) => {
            e.currentTarget.style.boxShadow = `0 0 0px ${venue.accent}00`;
          }}
        >
          <span className="text-sm font-medium tracking-wide">Enter venue</span>
          {arrowRightSvg}
        </Link>
      )}

      {variant === "mobile" && (
        <>
          <div
            className="relative h-[240px] overflow-hidden"
            style={{ background: `linear-gradient(to bottom, ${venue.accent}18, ${venue.accent}08)` }}
          >
            <div className="absolute inset-0 bg-gradient-to-b from-white/5 to-transparent" />
          </div>

          <div className="p-4 flex flex-col gap-1">
            <h3 className="text-lg font-bold tracking-wide" style={{ color: venue.accent }}>
              {venue.displayName}
            </h3>
            <p className="text-sm text-gray-400">{venue.location}</p>

            <Link
              href={`/v/${venue.slug}`}
              className="mt-3 flex items-center justify-center gap-2 w-full min-h-[52px] border rounded-md bg-transparent transition-all duration-300 focus-visible:outline-none"
              style={{
                borderColor: venue.accent,
                color: venue.accent,
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.boxShadow = `0 0 20px ${venue.accent}44`;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.boxShadow = `0 0 0px ${venue.accent}00`;
              }}
              onFocus={(e) => {
                e.currentTarget.style.boxShadow = `0 0 0 2px ${venue.accent}88`;
              }}
              onBlur={(e) => {
                e.currentTarget.style.boxShadow = `0 0 0px ${venue.accent}00`;
              }}
            >
              <span className="text-sm font-medium tracking-wide">Enter venue</span>
              {arrowRightSvg}
            </Link>
          </div>
        </>
      )}
    </motion.div>
  );
}
