"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { IncidentsRepository } from "@/lib/repositories/incidents";
import { PageSkeleton, PageError, PageEmpty } from "@/components/layout/PageStates";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Table, type TableColumn, type TableRow } from "@/components/theatre/Table";

// ── Types ──────────────────────────────────────────────────────────────────
type Severity = "low" | "medium" | "high";
type IncidentStatus = "open" | "resolved" | "closed";
type IncidentCategory = "minor_issue" | "safety_concern" | "accident" | "conflict" | "facility" | "medical";

interface Incident {
  id: string;
  organization_id: string;
  venue_id: string;
  reported_by: string;
  category: string;
  severity: string;
  location: string | null;
  description: string;
  status: string;
  assigned_to: string | null;
  resolution: string | null;
  created_at: string;
  resolved_at: string | null;
  /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
  profiles?: any;
}

// ── Constants ───────────────────────────────────────────────────────────────
const TIMEOUT_MS = 15000;

const CATEGORIES: { value: IncidentCategory; label: string }[] = [
  { value: "minor_issue", label: "Minor Issue" },
  { value: "safety_concern", label: "Safety Concern" },
  { value: "accident", label: "Accident" },
  { value: "conflict", label: "Conflict" },
  { value: "facility", label: "Facility" },
  { value: "medical", label: "Medical" },
];

const SEVERITIES: { value: Severity; label: string }[] = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];

const STATUS_LABELS: Record<IncidentStatus, string> = {
  open: "Open",
  resolved: "Resolved",
  closed: "Closed",
};

const SEVERITY_COLORS: Record<Severity, string> = {
  low: "#57c98a",
  medium: "#f59e0b",
  high: "#ef4444",
};

const STATUS_COLORS: Record<IncidentStatus, string> = {
  open: "#3b82f6",
  resolved: "#57c98a",
  closed: "#6b7280",
};

// ── Helpers ─────────────────────────────────────────────────────────────────
function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

function getReporterName(incident: Incident): string {
  const p = incident.profiles;
  if (!p) return "—";
  const profile = Array.isArray(p) ? p[0] : p;
  return profile?.full_name || profile?.email || "—";
}

// ── Severity Badge Component ────────────────────────────────────────────────
function SeverityBadge({ severity }: { severity: string }) {
  const color = SEVERITY_COLORS[severity as Severity] || SEVERITY_COLORS.low;
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-[0.3px]"
      style={{ backgroundColor: `${color}20`, color }}
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: color }} />
      {severity}
    </span>
  );
}

// ── Status Badge Component ──────────────────────────────────────────────────
function StatusBadge({ status }: { status: string }) {
  const color = STATUS_COLORS[status as IncidentStatus] || STATUS_COLORS.open;
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-[0.3px]"
      style={{ backgroundColor: `${color}20`, color }}
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: color }} />
      {status}
    </span>
  );
}

// ── Loading Skeleton ────────────────────────────────────────────────────────
function IncidentSkeleton() {
  return (
    <div className="page-scroll">
      <PageSkeleton venue="ora" lines={6} />
    </div>
  );
}

// ── Main Page ───────────────────────────────────────────────────────────────
export default function IncidentsPage() {
  const params = useParams();
  const router = useRouter();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";

  // State
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [venueId, setVenueId] = useState("");
  const [organizationId, setOrganizationId] = useState("");

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingIncident, setEditingIncident] = useState<Incident | null>(null);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    category: "minor_issue" as string,
    description: "",
    severity: "low" as string,
    location: "",
    people_involved: "",
  });

  // Detail drawer state
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);

  // ── Venue Lookup (with 15s timeout) ──────────────────────────────────────
  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      if (!cancelled) {
        setError("Venue lookup timed out. Please try again.");
        setLoading(false);
      }
    }, TIMEOUT_MS);

    (async () => {
      try {
        let venueRow: any = null;
        // Try Supabase first
        try {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const r = await (supabase as any)
            .from("venues")
            .select("id, organization_id")
            .eq("slug", venueSlug)
            .maybeSingle();
          venueRow = r.data;
        } catch {
          // fall through
        }
        // Fallback to API
        if (!venueRow) {
          try {
            const r = await fetch(`/api/venues?slug=${encodeURIComponent(venueSlug)}`);
            if (r.ok) {
              const j = await r.json();
              venueRow = j.venues?.[0];
            }
          } catch {
            // fall through
          }
        }
        if (!cancelled) {
          if (venueRow) {
            setVenueId(venueRow.id);
            setOrganizationId(venueRow.organization_id);
          } else {
            setError("Venue not found");
            setLoading(false);
          }
        }
      } catch {
        if (!cancelled) {
          setError("Failed to load venue");
          setLoading(false);
        }
      } finally {
        clearTimeout(timer);
      }
    })();

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [venueSlug, supabase]);

  // ── Load Incidents (with 15s query timeout) ──────────────────────────────
  // Must be defined before the useEffect that calls it
  const loadIncidents = useCallback(async () => {
    if (!organizationId) return;
    try {
      setLoading(true);
      setError("");

      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("Request timed out")), TIMEOUT_MS)
      );

      const data = await Promise.race([
        IncidentsRepository.list(supabase, {
          organizationId,
          venueId: venueId || undefined,
          status: statusFilter || undefined,
        }),
        timeoutPromise,
      ]);

      setIncidents((data as Incident[]) || []);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to load incidents";
      setError(message);
      setIncidents([]);
    } finally {
      setLoading(false);
    }
  }, [supabase, organizationId, venueId, statusFilter]);

  // ── Trigger load when venue resolved or filter changes ───────────────────
  useEffect(() => {
    if (organizationId) {
      loadIncidents();
    }
    // Intentionally only trigger on organizationId and statusFilter changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [organizationId, statusFilter]);

  // ── Quick action: open modal for new incident ────────────────────────────
  const handleQuickAction = useCallback(() => {
    setEditingIncident(null);
    setFormData({ category: "minor_issue", description: "", severity: "low", location: "", people_involved: "" });
    setIsModalOpen(true);
  }, []);

  // ── Open modal to edit ───────────────────────────────────────────────────
  const handleEdit = useCallback((incident: Incident) => {
    setEditingIncident(incident);
    setFormData({
      category: incident.category,
      description: incident.description,
      severity: incident.severity,
      location: incident.location || "",
      people_involved: "",
    });
    setIsModalOpen(true);
  }, []);

  // ── Save incident (create or update) ─────────────────────────────────────
  const handleSaveIncident = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!formData.description.trim()) {
        setError("Description is required");
        return;
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data } = await (supabase as any).auth.getUser();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const userId = (data?.user as any)?.id || "";

      try {
        setSaving(true);
        setError("");

        if (editingIncident) {
          await IncidentsRepository.update(supabase, editingIncident.id, organizationId, {
            resolution: editingIncident.resolution || "",
          });
        } else {
          await IncidentsRepository.create(supabase, {
            organization_id: organizationId,
            venue_id: venueId,
            reported_by: userId,
            category: formData.category,
            severity: formData.severity,
            location: formData.location || undefined,
            description: formData.description,
          });
        }

        setEditingIncident(null);
        setIsModalOpen(false);
        setFormData({ category: "minor_issue", description: "", severity: "low", location: "", people_involved: "" });
        loadIncidents();
      } catch {
        setError("Failed to save incident");
      } finally {
        setSaving(false);
      }
    },
    [editingIncident, organizationId, venueId, formData, supabase, loadIncidents]
  );

  // ── Resolve incident ─────────────────────────────────────────────────────
  const handleResolve = useCallback(
    async (incident: Incident) => {
      try {
        setError("");
        await IncidentsRepository.resolve(
          supabase,
          incident.id,
          organizationId,
          "Resolved by operator"
        );
        loadIncidents();
        if (selectedIncident?.id === incident.id) {
          setSelectedIncident(null);
        }
      } catch {
        setError("Failed to resolve incident");
      }
    },
    [supabase, organizationId, loadIncidents, selectedIncident]
  );

  // ── Close incident ───────────────────────────────────────────────────────
  const handleClose = useCallback(
    async (incident: Incident) => {
      try {
        setError("");
        await IncidentsRepository.update(
          supabase,
          incident.id,
          organizationId,
          { status: "closed" }
        );
        loadIncidents();
        if (selectedIncident?.id === incident.id) {
          setSelectedIncident(null);
        }
      } catch {
        setError("Failed to close incident");
      }
    },
    [supabase, organizationId, loadIncidents, selectedIncident]
  );

  // ── Select incident for detail view ──────────────────────────────────────
  const handleSelectIncident = useCallback((row: TableRow) => {
    const incident = incidents.find((i) => i.id === row.id);
    if (incident) {
      setSelectedIncident((prev) => (prev?.id === incident.id ? null : incident));
    }
  }, [incidents]);

  // ── Filter by query ──────────────────────────────────────────────────────
  const filteredIncidents = useMemo(() => {
    if (!query) return incidents;
    return incidents.filter(
      (i) =>
        i.description?.toLowerCase().includes(query.toLowerCase()) ||
        i.category?.toLowerCase().includes(query.toLowerCase()) ||
        i.location?.toLowerCase().includes(query.toLowerCase())
    );
  }, [incidents, query]);

  // ── Status counts ────────────────────────────────────────────────────────
  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { open: 0, resolved: 0, closed: 0 };
    for (const inc of incidents) {
      if (counts[inc.status] !== undefined) counts[inc.status]++;
    }
    return counts;
  }, [incidents]);

  // ── Severity counts (for metric cards) ───────────────────────────────────
  const severityCounts = useMemo(() => {
    const counts: Record<string, number> = { low: 0, medium: 0, high: 0 };
    for (const inc of incidents) {
      if (counts[inc.severity] !== undefined) counts[inc.severity]++;
    }
    return counts;
  }, [incidents]);

  // ── Table columns ────────────────────────────────────────────────────────
  const columns: TableColumn[] = [
    { key: "category", label: "CATEGORY", width: "120px" },
    { key: "description", label: "DESCRIPTION", width: "1fr" },
    { key: "location", label: "LOCATION", width: "120px" },
    { key: "severity", label: "SEVERITY", width: "100px", align: "center" },
    { key: "status", label: "STATUS", width: "100px", align: "center" },
    { key: "reported_by", label: "REPORTED BY", width: "120px" },
    { key: "actions", label: "", width: "80px", align: "center" },
  ];

  const renderCell = (row: TableRow, col: TableColumn) => {
    const incident = incidents.find((i) => i.id === row.id);
    if (!incident) return "—";

    switch (col.key) {
      case "severity":
        return <SeverityBadge severity={incident.severity} />;
      case "status":
        return <StatusBadge status={incident.status} />;
      case "reported_by":
        return (
          <span className="text-[11px] text-gray-400">
            {getReporterName(incident)}
          </span>
        );
      case "actions":
        return (
          <div className="flex gap-1 items-center justify-center">
            {incident.status === "open" && (
              <button
                onClick={(e) => { e.stopPropagation(); handleResolve(incident); }}
                className="px-2 py-1 text-[10px] font-medium rounded bg-[#57c98a]/15 text-[#57c98a] hover:bg-[#57c98a]/25 transition-colors"
                title="Resolve"
              >
                ✓
              </button>
            )}
            {incident.status === "resolved" && (
              <button
                onClick={(e) => { e.stopPropagation(); handleClose(incident); }}
                className="px-2 py-1 text-[10px] font-medium rounded bg-[#6b7280]/15 text-[#6b7280] hover:bg-[#6b7280]/25 transition-colors"
                title="Close"
              >
                ✕
              </button>
            )}
          </div>
        );
      default:
        return row[col.key] || "—";
    }
  };

  const tableRows = filteredIncidents.map((i) => ({
    id: i.id,
    category: i.category ? i.category.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) : "—",
    description: i.description || "—",
    location: i.location || "—",
    severity: i.severity,
    status: i.status,
    reported_by: "",
  }));

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const tableData = tableRows as any;

  // ── Build mock activity timeline from incident data ──────────────────────
  const activityTimeline = useMemo(() => {
    if (!selectedIncident) return [];
    const events: { time: string; action: string; actor: string }[] = [];
    events.push({
      time: selectedIncident.created_at,
      action: `Incident reported: ${selectedIncident.description.substring(0, 60)}${selectedIncident.description.length > 60 ? "…" : ""}`,
      actor: getReporterName(selectedIncident),
    });
    if (selectedIncident.resolved_at) {
      events.push({
        time: selectedIncident.resolved_at,
        action: `Incident resolved: ${selectedIncident.resolution || "Resolved"}`,
        actor: "System",
      });
    }
    events.sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime());
    return events;
  }, [selectedIncident]);

  // ── Render early states (loading / error when no venue) ──────────────────
  if (loading && !organizationId) {
    return (
      <section className="workspace">
        <CommandHeader
          title="Incidents"
          subtitle="SAFETY & COMPLIANCE TRACKING"
          query={query}
          onQueryChange={setQuery}
          onAlertsClick={() => {}}
          onQuickActionClick={handleQuickAction}
        />
        <IncidentSkeleton />
      </section>
    );
  }

  if (error && !organizationId && !loading) {
    return (
      <section className="workspace">
        <CommandHeader
          title="Incidents"
          subtitle="SAFETY & COMPLIANCE TRACKING"
          query={query}
          onQueryChange={setQuery}
          onAlertsClick={() => {}}
          onQuickActionClick={handleQuickAction}
        />
        <PageWrapper style={{ padding: "40px", display: "flex", flexDirection: "column", gap: "24px" }}>
          <div className="error-state">
            <PageError message={error} onRetry={() => { setError(""); setLoading(true); setOrganizationId(""); setVenueId(""); }} />
          </div>
        </PageWrapper>
      </section>
    );
  }

  // ── Main render ──────────────────────────────────────────────────────────
  return (
    <section className="workspace">
      <CommandHeader
        title="Incidents"
        subtitle="SAFETY & COMPLIANCE TRACKING"
        query={query}
        onQueryChange={setQuery}
        onAlertsClick={() => {}}
        onQuickActionClick={handleQuickAction}
      />

      <div className="page-scroll">
        {/* Error banner */}
        {error && (
          <div
            className="flex items-center gap-3 px-4 py-3 mb-4 rounded-lg text-sm"
            style={{ backgroundColor: "rgba(239, 68, 68, 0.1)", border: "1px solid rgba(239, 68, 68, 0.3)", color: "#ef4444" }}
          >
            <span className="flex-1">{error}</span>
            <button
              onClick={() => setError("")}
              className="px-3 py-1 text-xs font-medium rounded bg-red-500/20 hover:bg-red-500/30 transition-colors"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Metric cards: severity counts */}
        <div className="metric-grid" style={{ marginBottom: "20px" }}>
          {SEVERITIES.map((sev) => {
            const count = severityCounts[sev.value] || 0;
            const color = SEVERITY_COLORS[sev.value];
            return (
              <div key={sev.value} className="metric-card" style={{ padding: "16px 18px" }}>
                <div className="metric-card-label" style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
                  {sev.label}
                </div>
                <div className="metric-card-value" style={{ color }}>{count}</div>
              </div>
            );
          })}
        </div>

        {/* Status filter bar */}
        <div className="filter-bar">
          {(["open", "resolved", "closed"] as IncidentStatus[]).map((status) => {
            const count = statusCounts[status] || 0;
            const active = statusFilter === status;
            const color = STATUS_COLORS[status];
            return (
              <button
                key={status}
                className={`filter-chip ${active ? "active" : ""}`}
                onClick={() => setStatusFilter(active ? null : status)}
                style={
                  active
                    ? { backgroundColor: `${color}20`, borderColor: `${color}50`, color }
                    : undefined
                }
              >
                {STATUS_LABELS[status]} ({count})
              </button>
            );
          })}
          {statusFilter && (
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => setStatusFilter(null)}
            >
              Clear
            </button>
          )}
        </div>

        {/* Loading skeleton */}
        {loading && (
          <div className="card" style={{ padding: "24px" }}>
            <PageSkeleton venue="ora" lines={5} />
          </div>
        )}

        {/* Empty state */}
        {!loading && tableRows.length === 0 && !error && (
          <div className="card">
            <PageEmpty
              message={statusFilter ? `No ${statusFilter} incidents found` : "No incidents recorded yet"}
              action={handleQuickAction}
              actionLabel="Create Incident"
            />
          </div>
        )}

        {/* Incidents table + detail panel */}
        {!loading && tableRows.length > 0 && (
          <div className="flex gap-4" style={{ minHeight: "400px" }}>
            {/* Table */}
            <div className="flex-1 card" style={{ overflow: "hidden" }}>
              <Table
                columns={columns}
                rows={tableData}
                renderCell={renderCell}
                onRowClick={handleSelectIncident}
                striped
              />
            </div>

            {/* Detail panel */}
            {selectedIncident && (
              <div
                className="card"
                style={{
                  width: "340px",
                  flexShrink: 0,
                  display: "flex",
                  flexDirection: "column",
                  maxHeight: "500px",
                }}
              >
                {/* Header */}
                <div className="card-head">
                  <h3>Incident Details</h3>
                  <button
                    onClick={() => setSelectedIncident(null)}
                    className="modal-close"
                  >
                    ✕
                  </button>
                </div>

                <div className="card-body" style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: "12px" }}>
                  {/* Status & Severity */}
                  <div className="flex gap-2 items-center">
                    <StatusBadge status={selectedIncident.status} />
                    <SeverityBadge severity={selectedIncident.severity} />
                  </div>

                  {/* Description */}
                  <div>
                    <div className="form-label">Description</div>
                    <p className="supporting-text" style={{ color: "var(--text2)", lineHeight: "1.6" }}>
                      {selectedIncident.description}
                    </p>
                  </div>

                  {/* Category */}
                  <div>
                    <div className="form-label">Category</div>
                    <p className="supporting-text" style={{ color: "var(--text2)", textTransform: "capitalize" }}>
                      {selectedIncident.category?.replace(/_/g, " ") || "—"}
                    </p>
                  </div>

                  {/* Location */}
                  <div>
                    <div className="form-label">Location</div>
                    <p className="supporting-text" style={{ color: "var(--text2)" }}>
                      {selectedIncident.location || "—"}
                    </p>
                  </div>

                  {/* Reported by */}
                  <div>
                    <div className="form-label">Reported By</div>
                    <p className="supporting-text" style={{ color: "var(--text2)" }}>
                      {getReporterName(selectedIncident)}
                    </p>
                  </div>

                  {/* Created */}
                  <div>
                    <div className="form-label">Created</div>
                    <p className="supporting-text" style={{ color: "var(--text2)" }}>
                      {formatDate(selectedIncident.created_at)}
                    </p>
                  </div>

                  {/* Resolution */}
                  {selectedIncident.resolution && (
                    <div>
                      <div className="form-label">Resolution</div>
                      <p className="supporting-text" style={{ color: "var(--text2)" }}>
                        {selectedIncident.resolution}
                      </p>
                    </div>
                  )}

                  {/* Activity Timeline */}
                  <div>
                    <div className="form-label" style={{ marginBottom: "8px" }}>
                      Activity Timeline
                    </div>
                    <div className="flex flex-col gap-3">
                      {activityTimeline.length === 0 ? (
                        <p className="tiny-text">No activity recorded</p>
                      ) : (
                        activityTimeline.map((event, idx) => (
                          <div key={idx} className="flex gap-3">
                            {/* Timeline dot & line */}
                            <div className="flex flex-col items-center gap-0.5" style={{ width: "12px", flexShrink: 0 }}>
                              <span
                                className="w-2 h-2 rounded-full"
                                style={{
                                  backgroundColor: idx === 0 ? "var(--accent)" : "var(--muted2)",
                                }}
                              />
                              {idx < activityTimeline.length - 1 && (
                                <span className="w-px flex-1" style={{ backgroundColor: "var(--line)", minHeight: "16px" }} />
                              )}
                            </div>
                            {/* Content */}
                            <div className="flex-1 min-w-0">
                              <p className="text-[11px] text-gray-300 leading-snug">
                                {event.action}
                              </p>
                              <p className="tiny-text" style={{ marginTop: "2px" }}>
                                {formatDate(event.time)} · {event.actor}
                              </p>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2 pt-2 border-t" style={{ borderColor: "var(--line)" }}>
                    {selectedIncident.status === "open" && (
                      <button
                        onClick={() => handleResolve(selectedIncident)}
                        className="btn btn-sm"
                        style={{
                          background: "rgba(87, 201, 138, 0.12)",
                          border: "1px solid rgba(87, 201, 138, 0.3)",
                          color: "var(--green)",
                        }}
                      >
                        ✓ Resolve
                      </button>
                    )}
                    {selectedIncident.status === "resolved" && (
                      <button
                        onClick={() => handleClose(selectedIncident)}
                        className="btn btn-sm btn-secondary"
                      >
                        ✕ Close
                      </button>
                    )}
                    <button
                      onClick={() => handleEdit(selectedIncident)}
                      className="btn btn-sm btn-ghost"
                    >
                      Edit
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── Create/Edit Incident Modal ───────────────────────────────────── */}
      {isModalOpen && (
        <div className="modal-backdrop" onClick={() => !saving && setIsModalOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingIncident ? "Edit Incident" : "Create Incident"}</h2>
              <button
                className="modal-close"
                onClick={() => !saving && setIsModalOpen(false)}
                disabled={saving}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveIncident}>
              <div className="modal-body">
                {/* Description */}
                <div>
                  <label className="form-label">Description *</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="form-input"
                    rows={3}
                    required
                    placeholder="Describe the incident..."
                  />
                </div>

                {/* Category & Severity */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="form-label">Category</label>
                    <select
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      className="form-select"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c.value} value={c.value}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="form-label">Severity</label>
                    <select
                      value={formData.severity}
                      onChange={(e) => setFormData({ ...formData, severity: e.target.value })}
                      className="form-select"
                    >
                      {SEVERITIES.map((s) => (
                        <option key={s.value} value={s.value}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Location */}
                <div>
                  <label className="form-label">Location</label>
                  <input
                    type="text"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className="form-input"
                    placeholder="e.g., VIP Section, Main Bar, Entrance"
                  />
                </div>

                {/* People Involved */}
                <div>
                  <label className="form-label">People Involved</label>
                  <input
                    type="text"
                    value={formData.people_involved}
                    onChange={(e) => setFormData({ ...formData, people_involved: e.target.value })}
                    className="form-input"
                    placeholder="Names or descriptions of involved parties"
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => !saving && setIsModalOpen(false)}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn"
                  style={{
                    background: "rgba(239, 68, 68, 0.15)",
                    border: "1px solid rgba(239, 68, 68, 0.4)",
                    color: "#ef4444",
                  }}
                  disabled={saving}
                >
                  {saving ? "Saving..." : editingIncident ? "Update Incident" : "Create Incident"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}