"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  ShowQueueItemsRepository,
  ShowTeamAssignmentsRepository,
  ShowRequestsRepository,
  NowPlayingSessionsRepository,
  type ShowQueueItemRow,
  type ShowRequestRow,
  type ShowTeamAssignmentRow,
  type NowPlayingSessionRow,
} from "@/lib/repositories/show-command-repository";

// ─── Helpers ─────────────────────────────────────────────────

function formatElapsed(startedAt: string): string {
  const diff = Date.now() - new Date(startedAt).getTime();
  const m = Math.floor(diff / 60000);
  const s = Math.floor((diff % 60000) / 1000);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function formatTime(iso: string | null | undefined): string {
  if (!iso) return "";
  return new Date(iso).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false });
}

function statusColor(status: string): string {
  const map: Record<string, string> = {
    queued: "#3b82f6",
    preparing: "#f59e0b",
    ready: "#57c98a",
    playing: "#a855f7",
    completed: "#6b7280",
    delayed: "#ef4444",
    cancelled: "#ef4444",
  };
  return map[status] || "#6b7280";
}

function readinessColor(s: string): string {
  const map: Record<string, string> = {
    not_assigned: "#5d6463",
    assigned: "#3b82f6",
    preparing: "#f59e0b",
    ready: "#57c98a",
    moving: "#a855f7",
    at_table: "#d8aa55",
    completed: "#6b7280",
  };
  return map[s] || "#5d6463";
}

function shortenStatus(s: string): string {
  return s.replace(/_/g, " ");
}

// ─── Loading / Error / Empty ─────────────────────────────────

function LoadingState({ text = "Loading..." }: { text?: string }) {
  return (
    <div className="flex items-center justify-center py-16">
      <div className="flex items-center gap-3 text-gray-400">
        <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
        <span className="text-sm">{text}</span>
      </div>
    </div>
  );
}

function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3">
      <div className="p-3 bg-red-500/10 border border-red-500/30 rounded">
        <p className="text-red-400 text-sm">{message}</p>
      </div>
      {onRetry && (
        <button onClick={onRetry} className="px-4 py-2 bg-[#222] border border-[#333] rounded text-gray-300 hover:text-white text-sm transition-colors">
          Retry
        </button>
      )}
    </div>
  );
}

function EmptyState({ icon, title, description }: { icon?: string; title: string; description: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3">
      {icon && <span className="text-3xl opacity-30">{icon}</span>}
      <h3 className="text-gray-400 text-sm font-semibold">{title}</h3>
      <p className="text-gray-600 text-xs max-w-xs text-center">{description}</p>
    </div>
  );
}

// ─── DJ Board Component ──────────────────────────────────────

interface DJBoardProps {
  venueId: string;
  organizationId: string;
  supabase: any;
  venueSlug: string;
}

export function DJBoard({ venueId, organizationId, supabase, venueSlug }: DJBoardProps) {
  const [nowPlaying, setNowPlaying] = useState<NowPlayingSessionRow | null>(null);
  const [queueItems, setQueueItems] = useState<(ShowQueueItemRow & { show_request?: ShowRequestRow; tracks?: any[]; team?: ShowTeamAssignmentRow[] })[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [elapsed, setElapsed] = useState("0:00");
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [expandedItem, setExpandedItem] = useState<string | null>(null);
  const [djNote, setDjNote] = useState("");
  const timerRef = useRef<any>(null);

  // ── Load data ──
  const loadData = useCallback(async () => {
    if (!venueId || !organizationId) return;
    setLoading(true);
    setError("");
    try {
      const [queueData, currentPlaying] = await Promise.all([
        ShowQueueItemsRepository.list(supabase, { organizationId, venueId }),
        NowPlayingSessionsRepository.getCurrent(supabase, venueId),
      ]);

      // Enrich queue items with show_request data
      const enriched = await Promise.all(
        (queueData || []).map(async (item) => {
          try {
            const showReq = await ShowRequestsRepository.getById(supabase, item.show_request_id);
            return { ...item, show_request: showReq || undefined };
          } catch {
            return item;
          }
        })
      );

      setQueueItems(enriched.sort((a, b) => a.queue_position - b.queue_position));
      setNowPlaying(currentPlaying);
    } catch (err) {
      console.error("DJ Board load error:", err);
      setError("Failed to load DJ board data");
    } finally {
      setLoading(false);
    }
  }, [supabase, organizationId, venueId]);

  useEffect(() => { loadData(); }, [loadData]);

  // Elapsed timer
  useEffect(() => {
    if (nowPlaying?.started_at && !nowPlaying.ended_at) {
      timerRef.current = setInterval(() => {
        setElapsed(formatElapsed(nowPlaying.started_at));
      }, 1000);
      setElapsed(formatElapsed(nowPlaying.started_at));
    } else {
      setElapsed("—");
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [nowPlaying?.started_at, nowPlaying?.ended_at]);

  // ── Actions ──
  const handleAction = async (action: string, item?: ShowQueueItemRow & { show_request?: ShowRequestRow }) => {
    const actionId = `${action}-${item?.id || "np"}`;
    setActionLoading(actionId);
    try {
      switch (action) {
        case "play": {
          if (!item?.show_request) break;
          // Start now playing
          const tracks = item.show_request?.id
            ? await supabase.from("show_request_tracks").select("*").eq("show_request_id", item.show_request.id)
            : { data: [] };
          const track = tracks?.data?.[0] || { title: "Show Track", artist: "Various" };
          await NowPlayingSessionsRepository.start(supabase, {
            organization_id: organizationId,
            venue_id: venueId,
            track_title: item.show_request?.package_name || track.title,
            artist: track.artist,
            show_request_id: item.show_request?.id || null,
          });
          // Update queue item and show request status
          await ShowQueueItemsRepository.update(supabase, item.id, organizationId, { status: "playing" });
          await ShowRequestsRepository.updateStatus(supabase, item.show_request.id, organizationId, "playing");
          break;
        }
        case "complete": {
          if (!item) break;
          await ShowQueueItemsRepository.update(supabase, item.id, organizationId, { status: "completed", completed_at: new Date().toISOString() });
          if (item.show_request) {
            await ShowRequestsRepository.updateStatus(supabase, item.show_request.id, organizationId, "completed");
          }
          break;
        }
        case "delay": {
          if (!item) break;
          await ShowQueueItemsRepository.update(supabase, item.id, organizationId, { status: "delayed" });
          if (item.show_request) {
            await ShowRequestsRepository.updateStatus(supabase, item.show_request.id, organizationId, "delayed");
          }
          break;
        }
        case "remove-from-queue": {
          if (!item) break;
          await ShowQueueItemsRepository.removeFromQueue(supabase, item.id, organizationId);
          break;
        }
        case "add-note": {
          if (!item) break;
          await ShowQueueItemsRepository.update(supabase, item.id, organizationId, { dj_note: djNote } as any);
          setDjNote("");
          setExpandedItem(null);
          break;
        }
        case "end-playing": {
          await NowPlayingSessionsRepository.end(supabase, venueId);
          setNowPlaying(null);
          break;
        }
        case "end-playing-complete": {
          // End current and mark show as completed
          if (nowPlaying?.show_request_id) {
            await ShowRequestsRepository.updateStatus(supabase, nowPlaying.show_request_id, organizationId, "completed");
          }
          await NowPlayingSessionsRepository.end(supabase, venueId);
          setNowPlaying(null);
          break;
        }
      }
      await loadData();
    } catch (err: any) {
      console.error(`Action ${action} failed:`, err);
      setError(err?.message || `Failed to ${action}`);
    } finally {
      setActionLoading(null);
    }
  };

  const moveItem = async (fromIndex: number, toIndex: number) => {
    const items = [...queueItems];
    const [moved] = items.splice(fromIndex, 1);
    items.splice(toIndex, 0, moved);

    const reorderPayload = items.map((item, idx) => ({
      id: item.id,
      queue_position: idx + 1,
    }));

    try {
      await ShowQueueItemsRepository.reorder(supabase, organizationId, reorderPayload);
      setQueueItems(items);
    } catch (err) {
      console.error("Reorder failed:", err);
    }
  };

  // ── Render ──
  if (loading) return <LoadingState text="Loading DJ Board..." />;
  if (error && queueItems.length === 0 && !nowPlaying) return <ErrorState message={error} onRetry={loadData} />;

  return (
    <div className="space-y-6">
      {/* Error banner */}
      {error && (
        <div className="p-3 bg-red-500/10 border border-red-500/30 rounded">
          <p className="text-red-400 text-xs">{error}</p>
        </div>
      )}

      {/* Now Playing */}
      <div className="bg-gradient-to-r from-[#1a1a2e] to-[#1a1a1a] border border-[#ffffff0d] rounded-lg p-6">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-[#a855f7] mb-2">NOW PLAYING</div>
        {nowPlaying ? (
          <div>
            <div className="flex items-center gap-4 mb-4">
              <div className="w-16 h-16 bg-[#a855f7]/20 border border-[#a855f7]/30 rounded-lg flex items-center justify-center flex-shrink-0">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#a855f7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="5 3 19 12 5 21 5 3" />
                </svg>
              </div>
              <div className="min-w-0">
                <h3 className="text-lg font-bold text-white truncate">{nowPlaying.track_title}</h3>
                <p className="text-sm text-gray-400">{nowPlaying.artist}</p>
                <div className="flex items-center gap-3 mt-1">
                  <span className="text-2xl font-mono font-bold text-[#a855f7]">{elapsed}</span>
                  {nowPlaying.duration_seconds && (
                    <span className="text-xs text-gray-500">/ {Math.floor(nowPlaying.duration_seconds / 60)}:{(nowPlaying.duration_seconds % 60).toString().padStart(2, "0")}</span>
                  )}
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => handleAction("end-playing")}
                disabled={actionLoading === "end-playing-np"}
                className="px-3 py-1.5 text-xs rounded bg-red-500/20 border border-red-500/30 text-red-400 font-medium hover:bg-red-500/30 transition-colors disabled:opacity-50"
              >
                {actionLoading === "end-playing-np" ? "..." : "End Track"}
              </button>
              {nowPlaying.show_request_id && (
                <button
                  onClick={() => handleAction("end-playing-complete")}
                  disabled={actionLoading === "end-playing-complete-np"}
                  className="px-3 py-1.5 text-xs rounded bg-[#57c98a]/20 border border-[#57c98a]/30 text-[#57c98a] font-medium hover:bg-[#57c98a]/30 transition-colors disabled:opacity-50"
                >
                  {actionLoading === "end-playing-complete-np" ? "..." : "Complete & End"}
                </button>
              )}
            </div>
          </div>
        ) : (
          <EmptyState icon="▶" title="Nothing Playing" description="Select a track from the queue to start playing" />
        )}
      </div>

      {/* Queue */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wider">
            Queue ({queueItems.length})
          </h3>
        </div>

        {queueItems.length === 0 ? (
          <EmptyState icon="☰" title="Queue is empty" description="Add approved show requests to the queue" />
        ) : (
          <div className="space-y-2">
            {queueItems.map((item, idx) => {
              const showReq = item.show_request;
              const isExpanded = expandedItem === item.id;
              const isLoading = actionLoading && actionLoading.includes(item.id);

              return (
                <div
                  key={item.id}
                  className="bg-[#1a1a1a] border border-[#ffffff0d] rounded-lg overflow-hidden"
                >
                  {/* Main row */}
                  <div className="flex items-center gap-3 p-4">
                    {/* Drag handle */}
                    <div className="flex flex-col gap-0.5 cursor-grab opacity-30 hover:opacity-60">
                      <div className="w-3 h-0.5 bg-gray-400 rounded" />
                      <div className="w-3 h-0.5 bg-gray-400 rounded" />
                      <div className="w-3 h-0.5 bg-gray-400 rounded" />
                    </div>

                    {/* Position */}
                    <div className="w-6 text-center text-xs font-mono text-gray-500">#{item.queue_position}</div>

                    {/* Info */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span
                          className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase"
                          style={{ backgroundColor: `${statusColor(item.status)}20`, color: statusColor(item.status) }}
                        >
                          {shortenStatus(item.status)}
                        </span>
                        <span className="text-sm font-semibold text-white truncate">
                          {showReq?.package_name || showReq?.show_type?.replace(/_/g, " ") || "Show"}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-xs text-gray-500">{showReq?.show_type?.replace(/_/g, " ") || ""}</span>
                        {showReq?.bottle_count ? <span className="text-xs text-[#d8aa55]">{showReq.bottle_count} bottles</span> : null}
                        {item.estimated_start_at && (
                          <span className="text-xs text-gray-500">Est. {formatTime(item.estimated_start_at)}</span>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-1.5 flex-shrink-0">
                      <button
                        onClick={() => handleAction("play", item)}
                        disabled={!!isLoading}
                        className="px-2.5 py-1.5 text-xs rounded bg-[#a855f7]/20 border border-[#a855f7]/30 text-[#a855f7] font-medium hover:bg-[#a855f7]/30 transition-colors disabled:opacity-50"
                        title="Play now"
                      >
                        ▶ Play
                      </button>
                      <button
                        onClick={() => handleAction("complete", item)}
                        disabled={!!isLoading}
                        className="px-2.5 py-1.5 text-xs rounded bg-[#57c98a]/20 border border-[#57c98a]/30 text-[#57c98a] font-medium hover:bg-[#57c98a]/30 transition-colors disabled:opacity-50"
                        title="Mark complete"
                      >
                        ✓ Done
                      </button>
                      <button
                        onClick={() => { setExpandedItem(isExpanded ? null : item.id); }}
                        className="px-2.5 py-1.5 text-xs rounded bg-[#222] border border-[#333] text-gray-400 hover:text-white transition-colors"
                      >
                        ···
                      </button>
                    </div>
                  </div>

                  {/* Expanded: notes, team, move */}
                  {isExpanded && (
                    <div className="border-t border-[#ffffff0d] px-4 py-3 bg-[#141414] space-y-3">
                      {/* DJ Note */}
                      <div className="flex gap-2">
                        <input
                          value={djNote}
                          onChange={(e) => setDjNote(e.target.value)}
                          placeholder="Add a DJ note..."
                          className="flex-1 px-3 py-1.5 bg-[#222] border border-[#444] rounded text-white text-xs focus:border-[#d8aa55] focus:outline-none transition-colors"
                          onKeyDown={(e) => e.key === "Enter" && handleAction("add-note", item)}
                        />
                        <button
                          onClick={() => handleAction("add-note", item)}
                          className="px-2.5 py-1.5 text-xs rounded bg-[#d8aa55]/20 border border-[#d8aa55]/30 text-[#d8aa55] hover:bg-[#d8aa55]/30 transition-colors"
                        >
                          Save
                        </button>
                      </div>
                      {item.dj_note && (
                        <p className="text-xs text-gray-400 italic">Note: {item.dj_note}</p>
                      )}

                      {/* Reorder */}
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-gray-500 uppercase font-semibold">Move:</span>
                        {idx > 0 && (
                          <button
                            onClick={() => moveItem(idx, idx - 1)}
                            className="px-2 py-1 text-[10px] rounded bg-[#222] border border-[#333] text-gray-400 hover:text-white"
                          >
                            ▲ Up
                          </button>
                        )}
                        {idx < queueItems.length - 1 && (
                          <button
                            onClick={() => moveItem(idx, idx + 1)}
                            className="px-2 py-1 text-[10px] rounded bg-[#222] border border-[#333] text-gray-400 hover:text-white"
                          >
                            ▼ Down
                          </button>
                        )}
                        <div className="flex-1" />
                        <button
                          onClick={() => handleAction("delay", item)}
                          className="px-2 py-1 text-[10px] rounded bg-yellow-500/20 border border-yellow-500/30 text-yellow-400 hover:bg-yellow-500/30 transition-colors"
                        >
                          Delay
                        </button>
                        <button
                          onClick={() => handleAction("remove-from-queue", item)}
                          className="px-2 py-1 text-[10px] rounded bg-red-500/20 border border-red-500/30 text-red-400 hover:bg-red-500/30 transition-colors"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
