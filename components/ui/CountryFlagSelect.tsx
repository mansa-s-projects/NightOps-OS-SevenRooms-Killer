"use client";

import { useState } from "react";
import { COUNTRIES, searchCountries, getCountryByCode } from "@/lib/utils/country-flags";

interface CountryFlagSelectProps {
  value?: string;
  onChange: (countryCode: string) => void;
  label?: string;
  showPrivacyOptions?: boolean;
  privacyLevel?: string;
  onPrivacyChange?: (privacy: string) => void;
}

export function CountryFlagSelect({
  value = "AE",
  onChange,
  label = "Guest Nationality / Flag",
  showPrivacyOptions = false,
  privacyLevel = "screen_approved",
  onPrivacyChange,
}: CountryFlagSelectProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const currentCountry = getCountryByCode(value);
  const filtered = searchCountries(search);

  return (
    <div className="space-y-1 relative">
      {label && <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">{label}</label>}

      {/* Selected Box */}
      <div
        onClick={() => setOpen(!open)}
        className="w-full bg-[#1a1c1e] border border-[#333] hover:border-[#d8aa55]/50 rounded-lg px-3 py-2 text-xs text-white cursor-pointer flex items-center justify-between transition-colors"
      >
        <div className="flex items-center gap-2">
          <span className="text-base">{currentCountry.flag}</span>
          <span className="font-medium">{currentCountry.name}</span>
          <span className="text-[10px] text-gray-500 font-mono">({currentCountry.nationality})</span>
        </div>
        <span className="text-gray-500 text-[10px]">▼</span>
      </div>

      {/* Dropdown Menu */}
      {open && (
        <div className="absolute left-0 right-0 top-full mt-1 z-50 bg-[#121417] border border-[#d8aa55]/30 rounded-xl p-2 shadow-2xl space-y-2 max-h-60 overflow-y-auto">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search country, nationality, or code..."
            className="w-full bg-[#1a1c1e] border border-[#333] rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#d8aa55]"
            autoFocus
          />

          <div className="space-y-1">
            {filtered.map((c) => (
              <div
                key={c.code}
                onClick={() => {
                  onChange(c.code);
                  setOpen(false);
                  setSearch("");
                }}
                className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs cursor-pointer transition-colors ${
                  c.code === value ? "bg-[#d8aa55]/20 text-[#d8aa55] font-bold" : "hover:bg-[#1a1c1e] text-gray-200"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-base">{c.flag}</span>
                  <span>{c.name}</span>
                </div>
                <span className="text-[10px] text-gray-500 font-mono">{c.nationality}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Optional Screen Privacy Options */}
      {showPrivacyOptions && onPrivacyChange && (
        <div className="pt-1 flex items-center justify-between text-[10px]">
          <span className="text-gray-500">Screen Display Permission:</span>
          <select
            value={privacyLevel}
            onChange={(e) => onPrivacyChange(e.target.value)}
            className="bg-[#1a1c1e] border border-[#333] rounded px-2 py-0.5 text-gray-300 focus:outline-none"
          >
            <option value="screen_approved">Visible on Celebration Screen</option>
            <option value="staff_only">Staff Only (Internal)</option>
            <option value="never_public">Never Display Publicly</option>
          </select>
        </div>
      )}
    </div>
  );
}
