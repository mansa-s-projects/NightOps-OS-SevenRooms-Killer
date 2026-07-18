"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { DJBoard } from "@/components/show-command/DJBoard";
import { ChampagneTeamView } from "@/components/show-command/ChampagneTeamView";
import { ShowAnalytics } from "@/components/show-command/ShowAnalytics";
import { ShowRequestModal } from "@/components/show-command/ShowRequestModal";
import type { ShowRequestFormData } from "@/components/show-command/ShowRequestModal";
import {
  ShowRequestsRepository,
  ShowRequestTracksRepository,
  ShowQueueItemsRepository,
  resolveVenue,
  type ShowRequestRow,
} from "@/lib/repositories/show-command-repository";

// ─── Types ───────────────────────────────────────────────────

type TabKey = "queue" | "dj-board" | "champagne-team" | "history" | "analytics";

interface TabDef {
  key: TabKey;
  label: string;
  icon: string;
}

const TABS: TabDef[] = [
  { key: "queue", label: "Show Queue", icon: "☰" },
  { key: "dj-board", label: "DJ Board", icon: "▶" },
  { key: "champagne-team", label: "Champagne Team", icon: "🥂" },
  { key: "history", label: "History", icon: "◷" },
  { key: "analytics", label: "Analytics", icon: "▥" },
];

// ─── Helpers ─────────────────────────────────────────────────

function formatTime(iso: string | null | undefined): string {
  if (!iso) return "";
  return new Date(iso).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false });
}

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function showTypeLabel(t: string): string {
  return t.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function statusColor(status: string): string {
  const map: Record<string, string> = {
    draft: "#6b7280", pending_approval: "#3b82f6", approved: "#57c98a",
    queued: "#a855f7", preparing: "#f59e0b", ready: "#57c98a",
    playing: "#a855f7", completed: "#57c98a", delayed: "#ef4444",
    rejected: "#ef4444", cancelled: "#ef4444",
  };
  return map[status] || "#6b7280";
}

// ─── Loading / Error / Empty States ──────────────────────────

function LoadingState({ text = "Loading..." }: { text?: string }) {
  return (
    <div className="flex items-center justify-center py-20">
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
    <div className="flex flex-col items-center justify-center py-20 gap-4">
      <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-lg">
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

function EmptyState({ icon, title, description, action }: { icon?: string; title: string; description: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3">
      {icon && <span className="text-3xl opacity-30">{icon}</span>}
      <h3 className="text-gray-400 text-sm font-semibold">{title}</h3>
      <p className="text-gray-600 text-xs max-w-xs text-center">{description}</p>
      {action}
    </div>
  );
}

// ─── MAIN PAGE ───────────────────────────────────────────────

export default function ShowCommandPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";

  // ── Tab state from URL ──
  const activeTab = (searchParams?.get("tab") as TabKey) || "queue";
  const setActiveTab = useCallback(
    (tab: TabKey) => {
      const sp = new URLSearchParams(searchParams?.toString() || "");
      sp.set("tab", tab);
      router.push(`/v/${venueSlug}/show-command?${sp.toString()}`);
    },
    [router, venueSlug, searchParams]
  );

  // ── Venue resolution ──
  const [venueId, setVenueId] = useState("");
  const [organizationId, setOrganizationId] = useState("");
  const [venueLoading, setVenueLoading] = useState(true);
  const [venueError, setVenueError] = useState("");

  useEffect(() => {
    let cancelled = false;
    const timeout = setTimeout(() => {
      if (!cancelled) { setVenueError("Venue lookup timed out"); setVenueLoading(false); }
    }, 10000);

    (async () => {
      try {
        const result = await resolveVenue(supabase, venueSlug);
        if (!cancelled) {
          if (result) {
            setVenueId(result.venueId);
            setOrganizationId(result.organizationId);
          } else {
            setVenueError("Venue not found");
          }
          setVenueLoading(false);
          clearTimeout(timeout);
        }
      } catch {
        if (!cancelled) { setVenueError("Failed to load venue"); setVenueLoading(false); clearTimeout(timeout); }
      }
    })();

    return () => { cancelled = true; clearTimeout(timeout); };
  }, [venueSlug, supabase]);

  // ── Shared state ──
  const [query, setQuery] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [modalLoading, setModalLoading] = useState(false);

  // ── Show Queue tab data ──
  const [showRequests, setShowRequests] = useState<ShowRequestRow[]>([]);
  const [queueLoading, setQueueLoading] = useState(false);
  const [queueError, setQueueError] = useState("");

  const loadShowRequests = useCallback(async () => {
    if (!venueId || !organizationId) return;
    setQueueLoading(true);
    setQueueError("");
    try {
      const data = await ShowRequestsRepository.list(supabase, { organizationId, venueId });
      setShowRequests(data || []);
    } catch {
      setQueueError("Failed to load show requests");
    } finally {
      setQueueLoading(false);
    }
  }, [supabase, organizationId, venueId]);

  useEffect(() => {
    if (venueId && organizationId) loadShowRequests();
  }, [venueId, organizationId, loadShowRequests]);

  // ── Create show request ──
  const handleCreateShow = async (formData: ShowRequestFormData) => {
    if (!venueId || !organizationId) throw new Error("Venue not resolved");
    setModalLoading(true);
    try {
      const show = await ShowRequestsRepository.create(supabase, {
        organization_id: organizationId,
        venue_id: venueId,
        event_id: null,
        reservation_id: null,
        guest_id: null,
        table_id: null,
        show_type: formData.show_type,
        occasion: formData.occasion || null,
        package_name: formData.package_name || null,
        bottle_count: formData.bottle_count,
        guest_message: formData.guest_message || null,
        preferred_start_at: formData.preferred_start_at ? new Date(formData.preferred_start_at).toISOString() : null,
        priority: formData.priority,
        status: "pending_approval",
        approval_status: "pending",
        payment_verified: false,
        requested_by: null,
        approved_by: null,
        approved_at: null,
        dj_user_id: null,
        assigned_team_id: null,
        started_at: null,
        completed_at: null,
        cancelled_at: null,
      } as any);

      for (const track of formData.tracks) {
        await ShowRequestTracksRepository.create(supabase, {
          show_request_id: show.id,
          title: track.title,
          artist: track.artist,
          source_platform: track.source_url ? "youtube" : "manual",
          source_url: track.source_url || null,
          source_id: null,
          thumbnail_url: null,
          duration_seconds: null,
          version_label: null,
          explicit_status: "unknown",
          selected_by: null,
        } as any);
      }

      await loadShowRequests();
      setShowModal(false);
    } catch (err) {
      console.error("Failed to create show:", err);
      throw err;
    } finally {
      setModalLoading(false);
    }
  };

  // ── Approval actions ──
  const handleApprove = async (id: string, approve: boolean) => {
    if (!organizationId) return;
    try {
      await ShowRequestsRepository.updateStatus(supabase, id, organizationId, approve ? "approved" : "rejected");
      await loadShowRequests();
    } catch (err: any) {
      setQueueError(err?.message || "Failed to update approval");
    }
  };

  const handleAddToQueue = async (showRequestId: string) => {
    if (!organizationId || !venueId) return;
    try {
      await ShowQueueItemsRepository.addToQueue(supabase, {
        organization_id: organizationId,
        venue_id: venueId,
        show_request_id: showRequestId,
        added_by: null,
      });
      await ShowRequestsRepository.updateStatus(supabase, showRequestId, organizationId, "queued");
      await loadShowRequests();
    } catch (err: any) {
      setQueueError(err?.message || "Failed to add to queue");
    }
  };

  const handleDeleteShow = async (id: string) => {
    if (!organizationId) return;
    try {
      await ShowRequestsRepository.delete(supabase, id, organizationId);
      await loadShowRequests();
    } catch (err: any) {
      setQueueError(err?.message || "Failed to delete show");
    }
  };

  // ── Filtered requests ──
  const filteredRequests = useMemo(() => {
    return showRequests.filter((r) => {
      if (!query) return true;
      const q = query.toLowerCase();
      return (
        r.show_type.toLowerCase().includes(q) ||
        (r.package_name || "").toLowerCase().includes(q) ||
        (r.occasion || "").toLowerCase().includes(q) ||
        (r.guest_message || "").toLowerCase().includes(q)
      );
    });
  }, [showRequests, query]);

  const pendingRequests = filteredRequests.filter((r) => r.status === "draft" || r.status === "pending_approval");
  const approvedRequests = filteredRequests.filter((r) => r.status === "approved" || r.status === "queued");
  const activeRequests = filteredRequests.filter((r) => ["preparing", "ready", "playing"].includes(r.status));
  const completedRequests = filteredRequests.filter((r) => r.status === "completed");
  const closedRequests = filteredRequests.filter((r) => ["delayed", "rejected", "cancelled"].includes(r.status));

  // ── Render ──
  if (venueLoading) {
    return (
      <section className="workspace">
        <CommandHeader title="Show Command" subtitle="SHOW MANAGEMENT" query={query} onQueryChange={setQuery} onAlertsClick={() => {}} />
        <PageWrapper style={{ padding: "40px" }}>
          <LoadingState text="Loading venue..." />
        </PageWrapper>
      </section>
    );
  }

  if (venueError) {
    return (
      <section className="workspace">
        <CommandHeader title="Show Command" subtitle="SHOW MANAGEMENT" query={query} onQueryChange={setQuery} onAlertsClick={() => {}} />
        <PageWrapper style={{ padding: "40px" }}>
          <ErrorState message={venueError} onRetry={() => window.location.reload()} />
        </PageWrapper>
      </section>
    );
  }

  return (
    <section className="workspace">
      <CommandHeader
        title="Show Command"
        subtitle="SHOW MANAGEMENT"
        query={query}
        onQueryChange={setQuery}
        onAlertsClick={() => {}}
        actions={
          <button
            onClick={() => setShowModal(true)}
            className="px-3 py-1.5 text-xs rounded bg-[#d8aa55]/20 border border-[#d8aa55]/30 text-[#d8aa55] font-medium hover:bg-[#d8aa55]/30 transition-colors"
          >
            ＋ New Show Request
          </button>
        }
      />

      <PageWrapper style={{ padding: "0", display: "flex", flexDirection: "column", height: "100%" }}>
        {/* Tab Navigation */}
        <div
          className="flex gap-0 border-b border-[#ffffff0d] overflow-x-auto px-6 shrink-0"
          style={{ backgroundColor: "#0b0d0e" }}
        >
          {TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-1.5 px-4 py-3 text-xs font-semibold uppercase tracking-wider whitespace-nowrap transition-colors border-b-2 ${
                activeTab === tab.key
                  ? "text-[#d8aa55] border-[#d8aa55]"
                  : "text-gray-500 border-transparent hover:text-gray-300 hover:border-gray-500"
              }`}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="flex-1 p-6" style={{ backgroundColor: "#0b0d0e" }}>
          {/* ── SHOW QUEUE TAB ── */}
          {activeTab === "queue" && (
            <div className="space-y-6">
              {queueError && (
                <div className="p-3 bg-red-500/10 border border-red-500/30 rounded">
                  <p className="text-red-400 text-xs">{queueError}</p>
                </div>
              )}

              <div className="grid grid-cols-4 gap-4">
                <div className="bg-[#1a1a1a] border border-[#ffffff0d] rounded-lg p-4 text-center">
                  <div className="text-2xl font-bold text-white">{pendingRequests.length}</div>
                  <div className="text-[10px] text-gray-500 uppercase tracking-wider mt-1">Pending</div>
                </div>
                <div className="bg-[#1a1a1a] border border-[#ffffff0d] rounded-lg p-4 text-center">
                  <div className="text-2xl font-bold text-[#57c98a]">{approvedRequests.length}</div>
                  <div className="text-[10px] text-gray-500 uppercase tracking-wider mt-1">Approved</div>
                </div>
                <div className="bg-[#1a1a1a] border border-[#ffffff0d] rounded-lg p-4 text-center">
                  <div className="text-2xl font-bold text-[#a855f7]">{activeRequests.length}</div>
                  <div className="text-[10px] text-gray-500 uppercase tracking-wider mt-1">Active</div>
                </div>
                <div className="bg-[#1a1a1a] border border-[#ffffff0d] rounded-lg p-4 text-center">
                  <div className="text-2xl font-bold text-[#6b7280]">{completedRequests.length + closedRequests.length}</div>
                  <div className="text-[10px] text-gray-500 uppercase tracking-wider mt-1">Done</div>
                </div>
              </div>

              {pendingRequests.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-gray-300 mb-3 uppercase tracking-wider">Pending Approval</h3>
                  <div className="space-y-2">
                    {pendingRequests.map((show) => (
                      <ShowRequestCard
                        key={show.id}
                        show={show}
                        onApprove={() => handleApprove(show.id, true)}
                        onReject={() => handleApprove(show.id, false)}
                        onDelete={() => handleDeleteShow(show.id)}
                      />
                    ))}
                  </div>
                </div>
              )}

              {approvedRequests.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-gray-300 mb-3 uppercase tracking-wider">Approved / Queued</h3>
                  <div className="space-y-2">
                    {approvedRequests.map((show) => (
                      <ShowRequestCard
                        key={show.id}
                        show={show}
                        onAddToQueue={() => handleAddToQueue(show.id)}
                        onDelete={() => handleDeleteShow(show.id)}
                      />
                    ))}
                  </div>
                </div>
              )}

              {activeRequests.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-gray-300 mb-3 uppercase tracking-wider">Active</h3>
                  <div className="space-y-2">
                    {activeRequests.map((show) => (
                      <ShowRequestCard key={show.id} show={show} />
                    ))}
                  </div>
                </div>
              )}

              {filteredRequests.length === 0 && !queueLoading && (
                <EmptyState
                  icon="🎭"
                  title="No Show Requests"
                  description="Create a new show request to get started"
                  action={
                    <button
                      onClick={() => setShowModal(true)}
                      className="px-4 py-2 text-xs rounded bg-[#d8aa55]/20 border border-[#d8aa55]/30 text-[#d8aa55] font-medium hover:bg-[#d8aa55]/30 transition-colors"
                    >
                      ＋ New Show Request
                    </button>
                  }
                />
              )}

              {queueLoading && <LoadingState text="Loading show requests..." />}
            </div>
          )}

          {/* ── DJ BOARD TAB ── */}
          {activeTab === "dj-board" && (
            <DJBoard venueId={venueId} organizationId={organizationId} supabase={supabase} venueSlug={venueSlug} />
          )}

          {/* ── CHAMPAGNE TEAM TAB ── */}
          {activeTab === "champagne-team" && (
            <ChampagneTeamView venueId={venueId} organizationId={organizationId} supabase={supabase} venueSlug={venueSlug} />
          )}

          {/* ── HISTORY TAB ── */}
          {activeTab === "history" && (
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wider mb-4">Completed Shows</h3>
              {completedRequests.length === 0 ? (
                <EmptyState icon="◷" title="No History" description="Completed shows will appear here" />
              ) : (
                <div className="space-y-2">
                  {completedRequests.map((show) => (
                    <div key={show.id} className="bg-[#1a1a1a] border border-[#ffffff0d] rounded-lg p-4 flex items-center justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-white">{showTypeLabel(show.show_type)}</span>
                          {show.package_name && <span className="text-xs text-[#d8aa55]">{show.package_name}</span>}
                        </div>
                        <div className="flex items-center gap-3 mt-1">
                          <span className="text-xs text-gray-500">{formatDate(show.completed_at)}</span>
                          {show.bottle_count ? <span className="text-xs text-gray-500">{show.bottle_count} bottles</span> : null}
                          {show.occasion && <span className="text-xs text-gray-500 italic">{show.occasion}</span>}
                        </div>
                      </div>
                      <span className="text-xs text-gray-500">{formatTime(show.completed_at)}</span>
                    </div>
                  ))}
                </div>
              )}

              {closedRequests.length > 0 && (
                <div className="pt-4">
                  <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">Rejected / Cancelled</h3>
                  <div className="space-y-2">
                    {closedRequests.map((show) => (
                      <div key={show.id} className="bg-[#1a1a1a] border border-[#ffffff0d] rounded-lg p-4 flex items-center justify-between opacity-60">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-white">{showTypeLabel(show.show_type)}</span>
                            <span className="text-xs text-red-400">{show.status}</span>
                          </div>
                          <div className="flex items-center gap-3 mt-1">
                            <span className="text-xs text-gray-500">{formatDate(show.created_at)}</span>
                            {show.occasion && <span className="text-xs text-gray-500 italic">{show.occasion}</span>}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ── ANALYTICS TAB ── */}
          {activeTab === "analytics" && (
            <ShowAnalytics venueId={venueId} organizationId={organizationId} supabase={supabase} venueSlug={venueSlug} />
          )}
        </div>
      </PageWrapper>

      <ShowRequestModal open={showModal} onClose={() => setShowModal(false)} onSave={handleCreateShow} loading={modalLoading} />
    </section>
  );
}

// ─── Show Request Card ───────────────────────────────────────

function ShowRequestCard({
  show, onApprove, onReject, onAddToQueue, onDelete,
}: {
  show: ShowRequestRow;
  onApprove?: () => void;
  onReject?: () => void;
  onAddToQueue?: () => void;
  onDelete?: () => void;
}) {
  return (
    <div className="bg-[#1a1a1a] border border-[#ffffff0d] rounded-lg p-4">
      <div className="flex items-center justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span
              className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase"
              style={{ backgroundColor: `${statusColor(show.status)}20`, color: statusColor(show.status) }}
            >
              {show.status.replace(/_/g, " ")}
            </span>
            <span className="text-sm font-semibold text-white">{showTypeLabel(show.show_type)}</span>
            {show.package_name && <span className="text-xs text-[#d8aa55]">{show.package_name}</span>}
            {show.priority > 0 && <span className="text-[10px] text-yellow-400 font-semibold">P{show.priority}</span>}
          </div>
          <div className="flex items-center gap-3 mt-1">
            {show.preferred_start_at && (
              <span className="text-xs text-gray-500">{formatDate(show.preferred_start_at)} {formatTime(show.preferred_start_at)}</span>
            )}
            {show.bottle_count > 0 && <span className="text-xs text-gray-500">{show.bottle_count} bottles</span>}
            {show.occasion && <span className="text-xs text-gray-500 italic truncate">{show.occasion}</span>}
          </div>
          {show.guest_message && <p className="text-xs text-gray-500 mt-1 italic truncate">"{show.guest_message}"</p>}
        </div>

        <div className="flex gap-1.5 flex-shrink-0">
          {onApprove && (
            <>
              <button onClick={onApprove} className="px-2.5 py-1.5 text-xs rounded bg-[#57c98a]/20 border border-[#57c98a]/30 text-[#57c98a] font-medium hover:bg-[#57c98a]/30 transition-colors">
                ✓ Approve
              </button>
              <button onClick={onReject} className="px-2.5 py-1.5 text-xs rounded bg-red-500/20 border border-red-500/30 text-red-400 font-medium hover:bg-red-500/30 transition-colors">
                ✕ Reject
              </button>
            </>
          )}
          {onAddToQueue && (
            <button onClick={onAddToQueue} className="px-2.5 py-1.5 text-xs rounded bg-[#a855f7]/20 border border-[#a855f7]/30 text-[#a855f7] font-medium hover:bg-[#a855f7]/30 transition-colors">
              + Queue
            </button>
          )}
          {onDelete && (
            <button onClick={onDelete} className="px-2.5 py-1.5 text-xs rounded bg-[#222] border border-[#333] text-gray-400 hover:text-red-400 transition-colors">
              ✕
            </button>
          )}
        </div>
      </div>
    </div>
  );
}