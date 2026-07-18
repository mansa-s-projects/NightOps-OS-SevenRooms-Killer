"use client";

import { useState } from "react";

// ─── Types ───────────────────────────────────────────────────
interface TrackEntry {
  title: string;
  artist: string;
  source_url: string;
}

interface ShowRequestFormData {
  show_type: string;
  occasion: string;
  package_name: string;
  bottle_count: number;
  guest_message: string;
  preferred_start_at: string;
  priority: number;
  tracks: TrackEntry[];
}

interface ShowRequestModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (data: ShowRequestFormData) => Promise<void>;
  loading?: boolean;
}

const SHOW_TYPES = [
  { value: "champagne_parade", label: "Champagne Parade" },
  { value: "birthday_show", label: "Birthday Show" },
  { value: "anniversary_show", label: "Anniversary Show" },
  { value: "vip_arrival", label: "VIP Arrival" },
  { value: "proposal", label: "Proposal" },
  { value: "corporate_celebration", label: "Corporate Celebration" },
  { value: "artist_arrival", label: "Artist Arrival" },
  { value: "custom_show", label: "Custom Show" },
];

// ─── Form Field Components ───────────────────────────────────

function FormField({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-medium text-gray-400 mb-1">
        {label} {required && <span className="text-red-400">*</span>}
      </label>
      {children}
    </div>
  );
}

function Input({ value, onChange, placeholder, type = "text", required, min, max, rows }: {
  value: string | number;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  required?: boolean;
  min?: number;
  max?: number;
  rows?: number;
}) {
  if (rows && type === "text") {
    return (
      <textarea
        value={value as string}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={rows}
        className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm focus:border-[#d8aa55] focus:outline-none transition-colors resize-none"
      />
    );
  }
  return (
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      required={required}
      min={min}
      max={max}
      className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm focus:border-[#d8aa55] focus:outline-none transition-colors"
    />
  );
}

function Select({ value, onChange, options }: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm focus:border-[#d8aa55] focus:outline-none transition-colors"
    >
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>{opt.label}</option>
      ))}
    </select>
  );
}

// ─── Component ───────────────────────────────────────────────

export function ShowRequestModal({ open, onClose, onSave, loading }: ShowRequestModalProps) {
  const [form, setForm] = useState<ShowRequestFormData>({
    show_type: "champagne_parade",
    occasion: "",
    package_name: "",
    bottle_count: 0,
    guest_message: "",
    preferred_start_at: "",
    priority: 0,
    tracks: [],
  });
  const [error, setError] = useState("");
  const [songTitle, setSongTitle] = useState("");
  const [songArtist, setSongArtist] = useState("");
  const [songUrl, setSongUrl] = useState("");

  const update = (field: keyof ShowRequestFormData, value: any) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const addTrack = () => {
    if (!songTitle.trim() || !songArtist.trim()) return;
    update("tracks", [
      ...form.tracks,
      { title: songTitle.trim(), artist: songArtist.trim(), source_url: songUrl.trim() },
    ]);
    setSongTitle("");
    setSongArtist("");
    setSongUrl("");
  };

  const removeTrack = (i: number) => {
    update("tracks", form.tracks.filter((_, idx) => idx !== i));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (form.tracks.length === 0) {
      setError("At least one song is required");
      return;
    }

    try {
      await onSave(form);
      // Reset form
      setForm({
        show_type: "champagne_parade",
        occasion: "",
        package_name: "",
        bottle_count: 0,
        guest_message: "",
        preferred_start_at: "",
        priority: 0,
        tracks: [],
      });
    } catch (err: any) {
      setError(err?.message || "Failed to save show request");
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4" onClick={onClose}>
      <div
        className="w-full max-w-lg bg-[#1a1a1a] rounded-lg shadow-xl border border-[#ffffff0d] p-6 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-white">New Show Request</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-lg">
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Show Type */}
          <FormField label="Show Type" required>
            <Select
              value={form.show_type}
              onChange={(v) => update("show_type", v)}
              options={SHOW_TYPES}
            />
          </FormField>

          {/* Occasion */}
          <FormField label="Occasion / Notes">
            <Input
              value={form.occasion}
              onChange={(v) => update("occasion", v)}
              placeholder="e.g. Birthday celebration"
              rows={2}
            />
          </FormField>

          {/* Package & Bottles */}
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Package Name">
              <Input
                value={form.package_name}
                onChange={(v) => update("package_name", v)}
                placeholder="e.g. VIP Gold"
              />
            </FormField>
            <FormField label="Bottle Count">
              <Input
                type="number"
                value={form.bottle_count}
                onChange={(v) => update("bottle_count", parseInt(v) || 0)}
                min={0}
              />
            </FormField>
          </div>

          {/* Guest Message */}
          <FormField label="Guest Message">
            <Input
              value={form.guest_message}
              onChange={(v) => update("guest_message", v)}
              placeholder="Message from guest..."
              rows={3}
            />
          </FormField>

          {/* Preferred Time & Priority */}
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Preferred Start Time">
              <Input
                type="datetime-local"
                value={form.preferred_start_at}
                onChange={(v) => update("preferred_start_at", v)}
              />
            </FormField>
            <FormField label="Priority">
              <input
                type="range"
                min={0}
                max={10}
                value={form.priority}
                onChange={(e) => update("priority", parseInt(e.target.value))}
                className="w-full accent-[#d8aa55]"
              />
              <span className="text-xs text-gray-500 mt-1 block">{form.priority}/10</span>
            </FormField>
          </div>

          {/* Songs */}
          <div className="border-t border-[#ffffff0d] pt-4">
            <h3 className="text-sm font-semibold text-gray-300 mb-3">Songs</h3>

            {/* Track list */}
            {form.tracks.length > 0 && (
              <div className="space-y-2 mb-3">
                {form.tracks.map((track, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between bg-[#222] border border-[#333] rounded px-3 py-2"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-white truncate">{track.title}</p>
                      <p className="text-xs text-gray-500">{track.artist}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeTrack(i)}
                      className="text-red-400 hover:text-red-300 text-xs ml-2 flex-shrink-0"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Add song */}
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={songTitle}
                  onChange={(e) => setSongTitle(e.target.value)}
                  placeholder="Song title"
                  className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm focus:border-[#d8aa55] focus:outline-none transition-colors"
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addTrack())}
                />
                <input
                  value={songArtist}
                  onChange={(e) => setSongArtist(e.target.value)}
                  placeholder="Artist"
                  className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm focus:border-[#d8aa55] focus:outline-none transition-colors"
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addTrack())}
                />
              </div>
              <div className="flex gap-2">
                <input
                  value={songUrl}
                  onChange={(e) => setSongUrl(e.target.value)}
                  placeholder="YouTube / Spotify URL (optional)"
                  className="flex-1 px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm focus:border-[#d8aa55] focus:outline-none transition-colors"
                />
                <button
                  type="button"
                  onClick={addTrack}
                  disabled={!songTitle.trim() || !songArtist.trim()}
                  className="px-3 py-2 text-xs rounded bg-[#d8aa55]/20 border border-[#d8aa55]/30 text-[#d8aa55] font-medium hover:bg-[#d8aa55]/30 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  + Add
                </button>
              </div>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/30 rounded">
              <p className="text-red-400 text-xs">{error}</p>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3 justify-end pt-4 border-t border-[#ffffff0d]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm text-gray-300 hover:text-white transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 text-sm rounded bg-[#d8aa55] text-black font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              {loading ? "Saving..." : "Create Show Request"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export type { TrackEntry, ShowRequestFormData };
