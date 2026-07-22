"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import {
  ShowRequestsRepository,
  type ShowRequestRow,
} from "@/lib/repositories/show-command-repository";

// ─── Helpers ─────────────────────────────────────────────────

function LoadingState() {
  return (
    <div className="flex items-center justify-center py-16">
      <div className="flex items-center gap-3 text-gray-400">
        <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
        <span className="text-sm">Loading analytics...</span>
      </div>
    </div>
  );
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3">
      <div className="p-3 bg-red-500/10 border border-red-500/30 rounded">
        <p className="text-red-400 text-sm">{message}</p>
      </div>
      <button onClick={onRetry} className="px-4 py-2 bg-[#222] border border-[#333] rounded text-gray-300 hover:text-white text-sm transition-colors">
        Retry
      </button>
    </div>
  );
}

function StatCard({ label, value, color }: { label: string; value: string | number; color?: string }) {
  return (
    <div className="bg-[#1a1a1a] border border-[#ffffff0d] rounded-lg p-4">
      <div className="text-2xl font-bold" style={{ color: color || "#e0e0e0" }}>{value}</div>
      <div className="text-[10px] text-gray-500 uppercase tracking-wider mt-1">{label}</div>
    </div>
  );
}

function ProgressBar({ value, max, color }: { value: number; max: number; color: string }) {
  const pct = max > 0 ? (value / max) * 100 : 0;
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-[#222] rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
      <span className="text-xs text-gray-400 w-8 text-right">{value}</span>
    </div>
  );
}

function showTypeLabel(t: string): string {
  return t.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

// ─── Show Analytics Component ────────────────────────────────

interface ShowAnalyticsProps {
  venueId: string;
  organizationId: string;
  supabase: any;
  venueSlug: string;
}

export function ShowAnalytics({ venueId, organizationId, supabase, venueSlug }: ShowAnalyticsProps) {
  // ── 1. ALL HOOK DECLARATIONS AT TOP LEVEL (NO CONDITIONAL HOOKS) ──
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [shows, setShows] = useState<ShowRequestRow[]>([]);
  const [trackData, setTrackData] = useState<{ title: string; artist: string }[]>([]);

  const loadData = useCallback(async () => {
    if (!venueId || !organizationId) return;
    setLoading(true);
    setError("");
    try {
      const data = await ShowRequestsRepository.list(supabase, { organizationId, venueId });
      setShows(data || []);
    } catch (err) {
      console.error("Analytics load error:", err);
      setError("Failed to load analytics data");
    } finally {
      setLoading(false);
    }
  }, [supabase, organizationId, venueId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Fetch track details for top songs
  useEffect(() => {
    if (!shows || shows.length === 0) {
      setTrackData([]);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const trackPromises = shows.slice(0, 30).map(async (show) => {
          try {
            const { data: tracks } = await supabase
              .from("show_request_tracks")
              .select("title, artist")
              .eq("show_request_id", show.id);
            return tracks || [];
          } catch {
            return [];
          }
        });
        const results = await Promise.all(trackPromises);
        if (!cancelled) {
          setTrackData(results.flat());
        }
      } catch {
        if (!cancelled) setTrackData([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [shows, supabase]);

  // ── 2. COMPUTED MEMOIZED STATS (MUST BE CALLABLE ON EVERY RENDER) ──
  const totalShows = shows.length;
  const completedShows = useMemo(() => shows.filter((s) => s.status === "completed").length, [shows]);
  const activeShows = useMemo(
    () => shows.filter((s) => ["approved", "queued", "preparing", "ready", "playing"].includes(s.status)).length,
    [shows]
  );
  const cancelledShows = useMemo(
    () => shows.filter((s) => s.status === "cancelled" || s.status === "rejected").length,
    [shows]
  );

  const { sortedTypes, maxTypeCount } = useMemo(() => {
    const byType: Record<string, number> = {};
    shows.forEach((s) => {
      byType[s.show_type] = (byType[s.show_type] || 0) + 1;
    });
    const sorted = Object.entries(byType).sort((a, b) => b[1] - a[1]);
    const max = sorted.length > 0 ? sorted[0][1] : 1;
    return { sortedTypes: sorted, maxTypeCount: max };
  }, [shows]);

  const byStatus = useMemo(() => {
    const map: Record<string, number> = {};
    shows.forEach((s) => {
      map[s.status] = (map[s.status] || 0) + 1;
    });
    return map;
  }, [shows]);

  const topSongs = useMemo(() => {
    const songCounts: Record<string, { title: string; artist: string; count: number }> = {};
    trackData.forEach((t) => {
      const key = `${t.title}|${t.artist}`;
      if (!songCounts[key]) {
        songCounts[key] = { title: t.title, artist: t.artist, count: 0 };
      }
      songCounts[key].count++;
    });
    return Object.values(songCounts).sort((a, b) => b.count - a.count).slice(0, 10);
  }, [trackData]);

  // ── 3. CONDITIONAL RENDER RETURN (ONLY AFTER ALL HOOKS ARE DECLARED) ──
  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  return (
    <div className="space-y-6">
      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Total Shows" value={totalShows} color="#e0e0e0" />
        <StatCard label="Completed" value={completedShows} color="#57c98a" />
        <StatCard label="Active" value={activeShows} color="#a855f7" />
        <StatCard label="Cancelled" value={cancelledShows} color="#ef4444" />
      </div>

      {/* By Type */}
      <div className="bg-[#1a1a1a] border border-[#ffffff0d] rounded-lg p-5">
        <h3 className="text-sm font-semibold text-gray-300 mb-4 uppercase tracking-wider">Shows by Type</h3>
        {sortedTypes.length === 0 ? (
          <p className="text-xs text-gray-500 text-center py-4">No shows found</p>
        ) : (
          <div className="space-y-2">
            {sortedTypes.map(([type, count]) => (
              <div key={type}>
                <div className="flex justify-between items-center mb-0.5">
                  <span className="text-xs text-gray-300">{showTypeLabel(type)}</span>
                  <span className="text-xs text-gray-500">{count}</span>
                </div>
                <ProgressBar value={count} max={maxTypeCount} color="#d8aa55" />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* By Status */}
      <div className="bg-[#1a1a1a] border border-[#ffffff0d] rounded-lg p-5">
        <h3 className="text-sm font-semibold text-gray-300 mb-4 uppercase tracking-wider">Shows by Status</h3>
        {Object.keys(byStatus).length === 0 ? (
          <p className="text-xs text-gray-500 text-center py-4">No shows found</p>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {Object.entries(byStatus).sort((a, b) => b[1] - a[1]).map(([status, count]) => {
              const colorMap: Record<string, string> = {
                draft: "#6b7280",
                pending_approval: "#3b82f6",
                approved: "#57c98a",
                queued: "#a855f7",
                preparing: "#f59e0b",
                ready: "#57c98a",
                playing: "#a855f7",
                completed: "#57c98a",
                delayed: "#ef4444",
                rejected: "#ef4444",
                cancelled: "#ef4444",
              };
              return (
                <div key={status} className="flex items-center justify-between bg-[#222] rounded px-3 py-2">
                  <span className="text-xs text-gray-300">{status.replace(/_/g, " ")}</span>
                  <span className="text-xs font-semibold" style={{ color: colorMap[status] || "#6b7280" }}>{count}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Top Songs */}
      <div className="bg-[#1a1a1a] border border-[#ffffff0d] rounded-lg p-5">
        <h3 className="text-sm font-semibold text-gray-300 mb-4 uppercase tracking-wider">Most Requested Songs</h3>
        {topSongs.length === 0 ? (
          <p className="text-xs text-gray-500 text-center py-4">No song data available yet</p>
        ) : (
          <div className="space-y-2">
            {topSongs.map((song, i) => (
              <div key={`${song.title}|${song.artist}`} className="flex items-center gap-3">
                <span className="text-xs text-gray-500 w-6 text-right font-mono">{i + 1}.</span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-white truncate">{song.title}</p>
                  <p className="text-[10px] text-gray-500">{song.artist}</p>
                </div>
                <span className="text-xs text-[#d8aa55] font-semibold">{song.count}x</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent Shows */}
      <div className="bg-[#1a1a1a] border border-[#ffffff0d] rounded-lg p-5">
        <h3 className="text-sm font-semibold text-gray-300 mb-4 uppercase tracking-wider">Recent Shows</h3>
        {shows.length === 0 ? (
          <p className="text-xs text-gray-500 text-center py-4">No shows found</p>
        ) : (
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {shows.slice(0, 20).map((show) => (
              <div key={show.id} className="flex items-center justify-between bg-[#222] rounded px-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-white truncate">{showTypeLabel(show.show_type)}</p>
                  <p className="text-[10px] text-gray-500">
                    {show.created_at ? new Date(show.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : ""}
                    {show.package_name ? ` · ${show.package_name}` : ""}
                  </p>
                </div>
                <span
                  className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase flex-shrink-0"
                  style={{
                    backgroundColor: `${({
                      draft: "#6b7280",
                      pending_approval: "#3b82f6",
                      approved: "#57c98a",
                      queued: "#a855f7",
                      preparing: "#f59e0b",
                      ready: "#57c98a",
                      playing: "#a855f7",
                      completed: "#57c98a",
                      delayed: "#ef4444",
                      rejected: "#ef4444",
                      cancelled: "#ef4444",
                    }[show.status] || "#6b7280")}20`,
                    color: {
                      draft: "#6b7280",
                      pending_approval: "#3b82f6",
                      approved: "#57c98a",
                      queued: "#a855f7",
                      preparing: "#f59e0b",
                      ready: "#57c98a",
                      playing: "#a855f7",
                      completed: "#57c98a",
                      delayed: "#ef4444",
                      rejected: "#ef4444",
                      cancelled: "#ef4444",
                    }[show.status] || "#6b7280",
                  }}
                >
                  {show.status.replace(/_/g, " ")}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}