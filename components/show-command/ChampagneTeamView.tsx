"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  ShowTeamAssignmentsRepository,
  ShowRequestsRepository,
  type ShowRequestRow,
  type ShowTeamAssignmentRow,
} from "@/lib/repositories/show-command-repository";

// ─── Helpers ─────────────────────────────────────────────────

function formatCountdown(targetIso: string | null | undefined): { text: string; urgent: boolean } {
  if (!targetIso) return { text: "—", urgent: false };
  const diff = new Date(targetIso).getTime() - Date.now();
  if (diff <= 0) return { text: "NOW", urgent: true };
  const m = Math.floor(diff / 60000);
  const s = Math.floor((diff % 60000) / 1000);
  return { text: `${m}:${s.toString().padStart(2, "0")}`, urgent: m < 5 };
}

function formatTime(iso: string | null | undefined): string {
  if (!iso) return "";
  return new Date(iso).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false });
}

function showTypeLabel(t: string): string {
  return t.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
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

function statusColor(s: string): string {
  const map: Record<string, string> = {
    draft: "#6b7280",
    pending_approval: "#3b82f6",
    approved: "#57c98a",
    queued: "#a855f7",
    preparing: "#f59e0b",
    ready: "#57c98a",
    playing: "#a855f7",
    completed: "#6b7280",
    delayed: "#ef4444",
    rejected: "#ef4444",
    cancelled: "#ef4444",
  };
  return map[s] || "#6b7280";
}

// ─── Loading / Error / Empty ─────────────────────────────────

function LoadingState() {
  return (
    <div className="flex items-center justify-center py-16">
      <div className="flex items-center gap-3 text-gray-400">
        <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
        <span className="text-sm">Loading team view...</span>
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

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3">
      <span className="text-3xl opacity-30">🥂</span>
      <h3 className="text-gray-400 text-sm font-semibold">No Shows Assigned</h3>
      <p className="text-gray-600 text-xs max-w-xs text-center">Shows assigned to the champagne team will appear here</p>
    </div>
  );
}

// ─── Team Members ────────────────────────────────────────────

const TEAM_ROLES = [
  { value: "waiter", label: "Waiter", emoji: "🍽" },
  { value: "hostess", label: "Hostess", emoji: "👋" },
  { value: "champagne_team", label: "Champagne Team", emoji: "🥂" },
  { value: "floor_manager", label: "Floor Manager", emoji: "🎩" },
  { value: "security", label: "Security", emoji: "🛡" },
];

// ─── Champagne Team View ─────────────────────────────────────

interface ChampagneTeamViewProps {
  venueId: string;
  organizationId: string;
  supabase: any;
  venueSlug: string;
}

export function ChampagneTeamView({ venueId, organizationId, supabase, venueSlug }: ChampagneTeamViewProps) {
  const [shows, setShows] = useState<(ShowRequestRow & { assignments?: ShowTeamAssignmentRow[] })[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [showMemberModal, setShowMemberModal] = useState<string | null>(null);
  const timersRef = useRef<Map<string, any>>(new Map());

  // ── Load data ──
  const loadData = useCallback(async () => {
    if (!venueId || !organizationId) return;
    setLoading(true);
    setError("");
    try {
      // Get all requests that are approved/queued/preparing/ready/playing
      const { data: allShows } = await supabase
        .from("show_requests")
        .select("*")
        .eq("organization_id", organizationId)
        .eq("venue_id", venueId)
        .in("status", ["approved", "queued", "preparing", "ready", "playing"])
        .order("created_at", { ascending: false });

      // Enrich with team assignments
      const enriched = await Promise.all(
        (allShows || []).map(async (show: ShowRequestRow) => {
          try {
            const assignments = await ShowTeamAssignmentsRepository.list(supabase, show.id);
            return { ...show, assignments: assignments || [] };
          } catch {
            return { ...show, assignments: [] };
          }
        })
      );

      setShows(enriched);
    } catch (err) {
      console.error("Champagne team load error:", err);
      setError("Failed to load team view");
    } finally {
      setLoading(false);
    }
  }, [supabase, organizationId, venueId]);

  useEffect(() => { loadData(); }, [loadData]);

  // ── Countdown timers ──
  useEffect(() => {
    const intervals: any[] = [];
    shows.forEach((show) => {
      if (show.preferred_start_at) {
        const id = setInterval(() => {
          setShows((prev) => [...prev]); // force re-render for countdowns
        }, 1000);
        intervals.push(id);
      }
    });
    return () => intervals.forEach(clearInterval);
  }, [shows.length]);

  // ── Actions ──
  const handleMarkReady = async (assignmentId: string) => {
    setActionLoading(assignmentId);
    try {
      await ShowTeamAssignmentsRepository.updateReadiness(supabase, assignmentId, "ready");
      await loadData();
    } catch (err: any) {
      setError(err?.message || "Failed to update readiness");
    } finally {
      setActionLoading(null);
    }
  };

  const handleAssign = async (showId: string, staffUserId: string, role: string) => {
    setActionLoading(`assign-${showId}`);
    try {
      await ShowTeamAssignmentsRepository.assign(supabase, {
        show_request_id: showId,
        staff_user_id: staffUserId,
        role,
      });
      await loadData();
      setShowMemberModal(null);
    } catch (err: any) {
      setError(err?.message || "Failed to assign team member");
    } finally {
      setActionLoading(null);
    }
  };

  // ── Render ──
  if (loading) return <LoadingState />;
  if (error && shows.length === 0) return <ErrorState message={error} onRetry={loadData} />;

  const activeShows = shows.filter((s) => ["queued", "preparing", "ready", "playing"].includes(s.status));

  return (
    <div className="space-y-6">
      {/* Error banner */}
      {error && (
        <div className="p-3 bg-red-500/10 border border-red-500/30 rounded mb-4">
          <p className="text-red-400 text-xs">{error}</p>
        </div>
      )}

      {/* Active / Upcoming summary */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-[#1a1a1a] border border-[#ffffff0d] rounded-lg p-4 text-center">
          <div className="text-2xl font-bold text-white">{activeShows.length}</div>
          <div className="text-[10px] text-gray-500 uppercase tracking-wider mt-1">Active Shows</div>
        </div>
        <div className="bg-[#1a1a1a] border border-[#ffffff0d] rounded-lg p-4 text-center">
          <div className="text-2xl font-bold text-white">{shows.filter((s) => s.status === "ready").length}</div>
          <div className="text-[10px] text-gray-500 uppercase tracking-wider mt-1">Ready</div>
        </div>
        <div className="bg-[#1a1a1a] border border-[#ffffff0d] rounded-lg p-4 text-center">
          <div className="text-2xl font-bold text-[#57c98a]">{shows.filter((s) => s.status === "playing").length}</div>
          <div className="text-[10px] text-gray-500 uppercase tracking-wider mt-1">Playing</div>
        </div>
      </div>

      {/* Show list */}
      {shows.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="space-y-4">
          {shows.map((show) => {
            const countdown = formatCountdown(show.preferred_start_at);
            const assign = show.assignments || [];

            return (
              <div
                key={show.id}
                className="bg-[#1a1a1a] border border-[#ffffff0d] rounded-lg overflow-hidden"
              >
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-[#ffffff0d]">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span
                        className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase"
                        style={{ backgroundColor: `${statusColor(show.status)}20`, color: statusColor(show.status) }}
                      >
                        {show.status.replace(/_/g, " ")}
                      </span>
                      <h4 className="text-sm font-semibold text-white truncate">
                        {showTypeLabel(show.show_type)}
                      </h4>
                      {show.package_name && (
                        <span className="text-xs text-[#d8aa55]">{show.package_name}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 mt-1">
                      {show.preferred_start_at && (
                        <span className={`text-xs font-mono font-semibold ${countdown.urgent ? "text-red-400" : "text-gray-400"}`}>
                          {countdown.text}
                        </span>
                      )}
                      {show.bottle_count ? (
                        <span className="text-xs text-gray-500">{show.bottle_count} bottles</span>
                      ) : null}
                      <span className="text-xs text-gray-500">{show.guest_message || ""}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowMemberModal(show.id)}
                    className="px-2.5 py-1.5 text-xs rounded bg-[#d8aa55]/20 border border-[#d8aa55]/30 text-[#d8aa55] font-medium hover:bg-[#d8aa55]/30 transition-colors flex-shrink-0"
                  >
                    + Assign
                  </button>
                </div>

                {/* Team members */}
                <div className="p-4">
                  {assign.length === 0 ? (
                    <p className="text-xs text-gray-500 text-center py-2">No team members assigned yet</p>
                  ) : (
                    <div className="space-y-2">
                      {assign.map((member) => {
                        const roleDef = TEAM_ROLES.find((r) => r.value === member.role);
                        return (
                          <div key={member.id} className="flex items-center justify-between bg-[#222] rounded px-3 py-2">
                            <div className="flex items-center gap-2">
                              <span className="text-sm">{roleDef?.emoji || "👤"}</span>
                              <div>
                                <span className="text-xs text-white font-medium block">{roleDef?.label || member.role}</span>
                                <span className="text-[10px] text-gray-500">
                                  {new Date(member.assigned_at).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <span
                                className="px-1.5 py-0.5 rounded text-[10px] font-semibold"
                                style={{ backgroundColor: `${readinessColor(member.readiness_status)}20`, color: readinessColor(member.readiness_status) }}
                              >
                                {member.readiness_status.replace(/_/g, " ")}
                              </span>
                              {member.readiness_status !== "ready" && member.readiness_status !== "completed" && member.readiness_status !== "at_table" && (
                                <button
                                  onClick={() => handleMarkReady(member.id)}
                                  disabled={actionLoading === member.id}
                                  className="px-2 py-1 text-[10px] rounded bg-[#57c98a]/20 border border-[#57c98a]/30 text-[#57c98a] hover:bg-[#57c98a]/30 transition-colors disabled:opacity-50"
                                >
                                  {actionLoading === member.id ? "..." : "Ready"}
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Countdown bar */}
                {show.preferred_start_at && (
                  <div className="px-4 pb-4">
                    <div className="h-1 bg-[#222] rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-1000 ${countdown.urgent ? "bg-red-500" : "bg-[#d8aa55]"}`}
                        style={{ width: `${Math.max(0, Math.min(100, (new Date(show.preferred_start_at).getTime() - Date.now()) / 60000 * 5))}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Assign Member Modal */}
      {showMemberModal && (
        <AssignMemberModal
          showId={showMemberModal}
          showType={shows.find((s) => s.id === showMemberModal)?.show_type || ""}
          onAssign={handleAssign}
          onClose={() => setShowMemberModal(null)}
          loading={!!actionLoading}
        />
      )}
    </div>
  );
}

// ─── Assign Member Modal ─────────────────────────────────────

function AssignMemberModal({
  showId,
  showType,
  onAssign,
  onClose,
  loading,
}: {
  showId: string;
  showType: string;
  onAssign: (showId: string, staffUserId: string, role: string) => Promise<void>;
  onClose: () => void;
  loading: boolean;
}) {
  const [selectedRole, setSelectedRole] = useState("waiter");
  const [staffUserId, setStaffUserId] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffUserId.trim()) {
      setError("Staff user ID is required");
      return;
    }
    await onAssign(showId, staffUserId.trim(), selectedRole);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4" onClick={onClose}>
      <div
        className="w-full max-w-sm bg-[#1a1a1a] rounded-lg shadow-xl border border-[#ffffff0d] p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-bold text-white">Assign Team Member</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-lg">✕</button>
        </div>
        <p className="text-xs text-gray-500 mb-4">For: {showType.replace(/_/g, " ")}</p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1">Role</label>
            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm focus:border-[#d8aa55] focus:outline-none transition-colors"
            >
              {TEAM_ROLES.map((r) => (
                <option key={r.value} value={r.value}>{r.emoji} {r.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1">Staff User ID</label>
            <input
              value={staffUserId}
              onChange={(e) => setStaffUserId(e.target.value)}
              placeholder="auth.users UUID"
              className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm focus:border-[#d8aa55] focus:outline-none transition-colors"
            />
          </div>
          {error && (
            <div className="p-2 bg-red-500/10 border border-red-500/30 rounded">
              <p className="text-red-400 text-xs">{error}</p>
            </div>
          )}
          <div className="flex gap-3 justify-end pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 text-sm text-gray-300 hover:text-white transition-colors">
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 text-sm rounded bg-[#d8aa55] text-black font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              {loading ? "Assigning..." : "Assign"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
