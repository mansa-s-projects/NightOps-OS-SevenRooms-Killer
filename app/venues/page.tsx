"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const VENUES = [
  {
    id: "ora",
    name: "Ora",
    description: "Rooftop lounge with panoramic city views",
    guests: 1247,
    staff: 34,
    status: "open",
    color: "#d8aa55",
  },
  {
    id: "avenue",
    name: "Avenue",
    description: "Underground nightclub with premium sound system",
    guests: 892,
    staff: 28,
    status: "open",
    color: "#d64949",
  },
  {
    id: "tape",
    name: "Tape",
    description: "Intimate speakeasy with craft cocktails",
    guests: 156,
    staff: 12,
    status: "open",
    color: "#c9cbd0",
  },
];

export default function VenuesPage() {
  const router = useRouter();
  const [selectedVenue, setSelectedVenue] = useState<string | null>(null);

  function handleVenueSelect(venueId: string) {
    setSelectedVenue(venueId);
    setTimeout(() => {
      router.push(`/v/${venueId}`);
    }, 300);
  }

  return (
    <div className="min-h-screen bg-[#070808] text-white">
      {/* Header */}
      <header className="border-b border-[#202424] bg-[#0a0c0c] px-8 py-6">
        <div className="mx-auto max-w-6xl">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-[#d8aa55]">NightOps OS</h1>
              <p className="mt-1 text-sm text-gray-400">
                Select a venue to continue
              </p>
            </div>
            <button
              onClick={() => router.push("/auth/login")}
              className="rounded border border-[#444] bg-transparent px-4 py-2 text-sm text-gray-300 hover:border-[#d8aa55] hover:text-[#d8aa55]"
            >
              Switch Account
            </button>
          </div>
        </div>
      </header>

      {/* Venues Grid */}
      <main className="px-8 py-12">
        <div className="mx-auto max-w-6xl">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {VENUES.map((venue) => (
              <button
                key={venue.id}
                onClick={() => handleVenueSelect(venue.id)}
                className={`group rounded-lg border-2 bg-[#0d0f0f] p-6 text-left transition-all duration-300 ${
                  selectedVenue === venue.id
                    ? "border-[#d8aa55] shadow-lg"
                    : "border-[#202424] hover:border-[#d8aa55]"
                }`}
                style={{
                  borderColor: selectedVenue === venue.id ? venue.color : undefined,
                }}
              >
                {/* Venue Icon */}
                <div
                  className="mb-4 inline-block rounded-lg p-3"
                  style={{ backgroundColor: `${venue.color}20` }}
                >
                  <div
                    className="h-8 w-8 rounded-md"
                    style={{ backgroundColor: venue.color }}
                  />
                </div>

                {/* Venue Name */}
                <h2
                  className="mb-2 text-xl font-bold transition-colors"
                  style={{
                    color:
                      selectedVenue === venue.id ? venue.color : "#f2f2ed",
                  }}
                >
                  {venue.name}
                </h2>

                {/* Description */}
                <p className="mb-4 text-sm text-gray-400">
                  {venue.description}
                </p>

                {/* Stats */}
                <div className="space-y-2 border-t border-[#202424] pt-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Guests Now</span>
                    <span className="font-medium text-white">
                      {venue.guests.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Staff</span>
                    <span className="font-medium text-white">
                      {venue.staff}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Status</span>
                    <span
                      className="inline-block rounded-full px-2 py-1 text-xs font-medium"
                      style={{
                        backgroundColor: `${venue.color}20`,
                        color: venue.color,
                      }}
                    >
                      {venue.status}
                    </span>
                  </div>
                </div>

                {/* CTA */}
                <div className="mt-4 flex items-center text-sm font-medium text-[#d8aa55] opacity-0 transition-opacity group-hover:opacity-100">
                  Enter →
                </div>

                {/* Loading Indicator */}
                {selectedVenue === venue.id && (
                  <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-black/20">
                    <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#d8aa55] border-t-transparent" />
                  </div>
                )}
              </button>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
