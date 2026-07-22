"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useParams } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { CommandHeader } from "@/components/layout/CommandHeader";

// ──────────────────────────────────────────────────
// Types
// ──────────────────────────────────────────────────
interface Deployment {
  id: string;
  staff_id: string;
  staff_name: string;
  department: string;
  role: string;
  zone_id: string;
  zone: string;
  started_at: string;
  status: string;
  shift_id?: string;
}

interface StaffOption {
  id: string;
  full_name: string;
  department: string | null;
  job_title: string | null;
}

interface ZoneOption {
  id: string;
  name: string;
}

interface ConfirmDialog {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => Promise<void>;
}

// ──────────────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────────────
function formatTime(iso: string | null): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
}

function badgeClass(status: string): string {
  switch (status) {
    case "active":
      return "badge-green";
    case "on_break":
      return "badge-amber";
    case "completed":
      return "badge-gray";
    default:
      return "badge-gray";
  }
}

function badgeLabel(status: string): string {
  switch (status) {
    case "active":
      return "Live";
    case "on_break":
      return "On Break";
    case "completed":
      return "Completed";
    default:
      return status.replace(/_/g, " ");
  }
}

// ──────────────────────────────────────────────────
// Resolve venue
// ──────────────────────────────────────────────────
async function resolveVenue(
  supabase: any,
  slug: string
): Promise<{ id: string; organization_id: string } | null> {
  const { data: venue } = await (supabase as any)
    .from("venues")
    .select("id, organization_id")
    .eq("slug", slug)
    .maybeSingle();
  if (venue) return venue;

  try {
    const res = await fetch(`/api/venues?slug=${encodeURIComponent(slug)}`);
    if (res.ok) {
      const body = await res.json();
      const v = body?.venues?.[0] || body?.venue || body?.data;
      if (v) return { id: v.id, organization_id: v.organization_id };
    }
  } catch {
    /* swallow */
  }
  return null;
}

// ──────────────────────────────────────────────────
// Confirm Dialog Component
// ──────────────────────────────────────────────────
function ConfirmDialog({
  dialog,
  onClose,
}: {
  dialog: ConfirmDialog;
  onClose: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleConfirm = async () => {
    setLoading(true);
    setError("");
    try {
      await dialog.onConfirm();
      onClose();
    } catch (err: unknown) {
          setError(err instanceof Error ? err.message : "Action failed");
        } finally {
      setLoading(false);
    }
  };

  if (!dialog.open) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-content"
        style={{ maxWidth: "420px" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="confirm-body">
          <svg
            width="36"
            height="36"
            viewBox="0 0 24 24"
            fill="none"
            stroke="var(--amber)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
          <h3 style={{ color: "var(--text)", fontSize: 16, fontWeight: 600, marginTop: 12 }}>
            {dialog.title}
          </h3>
          <p>{dialog.description}</p>
        </div>
        {error && (
          <div
            style={{
              padding: "8px 12px",
              background: "rgba(239,68,68,0.1)",
              border: "1px solid rgba(239,68,68,0.3)",
              borderRadius: 6,
              fontSize: 12,
              color: "var(--red)",
              marginBottom: 12,
            }}
          >
            {error}
          </div>
        )}
        <div className="confirm-actions">
          <button
            className="btn btn-secondary btn-sm"
            onClick={onClose}
            disabled={loading}
          >
            Cancel
          </button>
          <button
            className="btn btn-danger btn-sm"
            onClick={handleConfirm}
            disabled={loading}
          >
            {loading ? `${dialog.confirmLabel}...` : dialog.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────
// Create Deployment Modal
// ──────────────────────────────────────────────────
function CreateDeploymentModal({
  open,
  onClose,
  onSave,
  staffList,
  zones,
}: {
    open: boolean;
    onClose: () => void;
    onSave: (data: {
      staff_id: string;
      zone_id: string;
      status: string;
    }) => Promise<void>;
    staffList: StaffOption[];
    zones: ZoneOption[];
  }) {
  const [staffId, setStaffId] = useState("");
  const [zoneId, setZoneId] = useState("");
  const [status, setStatus] = useState("active");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSave = async (evt: React.FormEvent) => {
      evt.preventDefault();
      if (!staffId || !zoneId) {
      setError("Please select a staff member and zone");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await onSave({ staff_id: staffId, zone_id: zoneId, status });
      setStaffId("");
      setZoneId("");
      setStatus("active");
      onClose();
    } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to create deployment");
      } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2>Create Deployment</h2>
          <button className="modal-close" onClick={onClose}>
            ✕
          </button>
        </div>

        <form onSubmit={handleSave}>
          <div className="modal-body">
            {error && <p className="form-error">{error}</p>}

            <div>
              <label className="form-label">Staff Member *</label>
              <select
                className="form-select"
                value={staffId}
                onChange={(e) => setStaffId(e.target.value)}
                required
              >
                <option value="">Select staff member...</option>
                {staffList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.full_name}
                    {s.department ? ` — ${s.department}` : ""}
                    {s.job_title ? ` (${s.job_title})` : ""}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="form-label">Zone / Area *</label>
              <select
                className="form-select"
                value={zoneId}
                onChange={(e) => setZoneId(e.target.value)}
                required
              >
                <option value="">Select zone...</option>
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="form-label">Status</label>
              <select
                className="form-select"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="active">Active</option>
                <option value="on_break">On Break</option>
              </select>
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={saving}
            >
              {saving ? "Deploying..." : "Deploy"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────
// Reassign Modal
// ──────────────────────────────────────────────────
function ReassignModal({
  open,
  onClose,
  onSave,
  deployment,
  zones,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (deploymentId: string, zoneId: string) => Promise<void>;
  deployment: Deployment | null;
  zones: ZoneOption[];
}) {
  const [zoneId, setZoneId] = useState(deployment?.zone_id || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSave = async () => {
    if (!deployment || !zoneId) {
      setError("Please select a zone");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await onSave(deployment.id, zoneId);
      onClose();
    } catch (err: unknown) {
          setError(err instanceof Error ? err.message : "Failed to reassign");
        } finally {
      setSaving(false);
    }
  };

  if (!open || !deployment) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-content"
        style={{ maxWidth: "420px" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2>Reassign Staff</h2>
          <button className="modal-close" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="modal-body">
          {error && <p className="form-error">{error}</p>}

          <div>
            <span className="form-label">Staff Member</span>
            <p className="text-sm text-white font-medium">
              {deployment.staff_name}
            </p>
          </div>

          <div>
            <span className="form-label">Current Zone</span>
            <p className="text-sm text-zinc-400">{deployment.zone}</p>
          </div>

          <div>
            <label className="form-label">New Zone *</label>
            <select
              className="form-select"
              value={zoneId}
              onChange={(e) => setZoneId(e.target.value)}
              required
            >
              <option value="">Select zone...</option>
              {zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="modal-footer">
          <button
            className="btn btn-secondary btn-sm"
            onClick={onClose}
            disabled={saving}
          >
            Cancel
          </button>
          <button
            className="btn btn-primary btn-sm"
            disabled={saving}
            onClick={handleSave}
          >
            {saving ? "Reassigning..." : "Reassign"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────
// Send Instruction Modal
// ──────────────────────────────────────────────────
function SendInstructionModal({
  open,
  onClose,
  onSend,
  deployment,
}: {
  open: boolean;
  onClose: () => void;
  onSend: (deploymentId: string, instruction: string) => Promise<void>;
  deployment: Deployment | null;
}) {
  const [instruction, setInstruction] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const handleSend = async () => {
    if (!deployment || !instruction.trim()) {
      setError("Please enter an instruction");
      return;
    }
    setSending(true);
    setError("");
    try {
      await onSend(deployment.id, instruction.trim());
      setInstruction("");
      onClose();
    } catch (err: unknown) {
          setError(err instanceof Error ? err.message : "Failed to send instruction");
        } finally {
      setSending(false);
    }
  };

  if (!open || !deployment) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-content"
        style={{ maxWidth: "420px" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2>Send Instruction</h2>
          <button className="modal-close" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="modal-body">
          {error && <p className="form-error">{error}</p>}

          <div>
            <span className="form-label">To</span>
            <p className="text-sm text-white font-medium">
              {deployment.staff_name}
            </p>
          </div>

          <div>
            <span className="form-label">Current Zone</span>
            <p className="text-sm text-zinc-400">{deployment.zone}</p>
          </div>

          <div>
            <label className="form-label">Instruction *</label>
            <textarea
              className="form-input"
              rows={4}
              placeholder="Type your instruction here..."
              value={instruction}
              onChange={(e) => setInstruction(e.target.value)}
              style={{ resize: "vertical" }}
              autoFocus
            />
          </div>
        </div>

        <div className="modal-footer">
          <button
            className="btn btn-secondary btn-sm"
            onClick={onClose}
            disabled={sending}
          >
            Cancel
          </button>
          <button
            className="btn btn-primary btn-sm"
            disabled={sending || !instruction.trim()}
            onClick={handleSend}
          >
            {sending ? "Sending..." : "Send Instruction"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────
// Deployment Card
// ──────────────────────────────────────────────────
function DeploymentCard({
  d,
  onEnd,
  onReassign,
  onSendInstruction,
}: {
  d: Deployment;
  onEnd: (d: Deployment) => void;
  onReassign: (d: Deployment) => void;
  onSendInstruction: (d: Deployment) => void;
}) {
  return (
    <div
      className="card"
      style={{
        borderLeft: `3px solid ${
          d.status === "active"
            ? "var(--green)"
            : d.status === "on_break"
            ? "var(--amber)"
            : "var(--muted)"
        }`,
      }}
    >
      <div style={{ padding: "14px 16px" }}>
        {/* Top row: name + status */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            marginBottom: 8,
          }}
        >
          <div style={{ minWidth: 0 }}>
            <p
              style={{
                fontSize: 14,
                fontWeight: 600,
                color: "var(--text)",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {d.staff_name}
            </p>
            {d.role && d.role !== "—" && (
              <p className="tiny-text" style={{ marginTop: 1 }}>
                {d.role}
              </p>
            )}
          </div>
          <span className={`badge ${badgeClass(d.status)}`}>
            <span className="badge-dot" />
            {badgeLabel(d.status)}
          </span>
        </div>

        {/* Details */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "12px",
            fontSize: 11,
            color: "var(--muted)",
            marginBottom: 10,
          }}
        >
          <span>
            <span style={{ color: "var(--muted2)" }}>Dept: </span>
            {d.department}
          </span>
          <span>
            <span style={{ color: "var(--muted2)" }}>Zone: </span>
            {d.zone}
          </span>
          <span>
            <span style={{ color: "var(--muted2)" }}>Since: </span>
            {formatTime(d.started_at)}
          </span>
        </div>

        {/* Actions */}
        <div
          style={{
            display: "flex",
            gap: 6,
            flexWrap: "wrap",
            paddingTop: 8,
            borderTop: "1px solid var(--line)",
          }}
        >
          {d.status === "active" && (
            <>
              <button
                className="btn btn-ghost btn-sm"
                style={{ fontSize: 10, color: "var(--red)" }}
                onClick={() => onEnd(d)}
              >
                End
              </button>
              <button
                className="btn btn-ghost btn-sm"
                style={{ fontSize: 10 }}
                onClick={() => onReassign(d)}
              >
                Reassign
              </button>
            </>
          )}
          <button
            className="btn btn-ghost btn-sm"
            style={{ fontSize: 10 }}
            onClick={() => onSendInstruction(d)}
          >
            Send Instruction
          </button>
        </div>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────
// Main Page Component
// ──────────────────────────────────────────────────
export default function LiveDeploymentPage() {
  const params = useParams();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";

  // ── State ──
  const [venueId, setVenueId] = useState("");
  const [orgId, setOrgId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");

  // Data
  const [deployments, setDeployments] = useState<Deployment[]>([]);

  // Filters
  const [statusFilter, setStatusFilter] = useState("all");
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [zoneFilter, setZoneFilter] = useState("all");

  // Create modal
    const [showCreate, setShowCreate] = useState(false);
  const [staffList, setStaffList] = useState<StaffOption[]>([]);
  const [zones, setZones] = useState<ZoneOption[]>([]);

  // Reassign modal
  const [showReassign, setShowReassign] = useState(false);
  const [reassignTarget, setReassignTarget] = useState<Deployment | null>(null);

  // Instruction modal
  const [showInstruction, setShowInstruction] = useState(false);
  const [instructionTarget, setInstructionTarget] = useState<Deployment | null>(null);

  // Confirm dialog
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialog>({
    open: false,
    title: "",
    description: "",
    confirmLabel: "",
    onConfirm: async () => {},
  });

  const cancelledRef = useRef(false);

  // ── Resolve venue on mount ──
  useEffect(() => {
    cancelledRef.current = false;
    const timeout = setTimeout(() => {
      if (!cancelledRef.current) {
        setError("Request timed out");
        setLoading(false);
      }
    }, 15000);

    (async () => {
      try {
        const venue = await resolveVenue(supabase, venueSlug);
        if (cancelledRef.current) return;
        if (!venue) {
          setError("Venue not found");
          setLoading(false);
          return;
        }
        setVenueId(venue.id);
        setOrgId(venue.organization_id);
      } catch {
              if (!cancelledRef.current) {
                setError("Failed to load venue");
                setLoading(false);
              }
            }
          })();

    return () => {
      cancelledRef.current = true;
      clearTimeout(timeout);
    };
  }, [venueSlug, supabase]);

  // ── Load deployments ──
  const loadDeployments = useCallback(async () => {
    if (!venueId) return;
    try {
      setLoading(true);
      setError("");

      const { data, error: dbError } = await (supabase as any)
        .from("staff_deployments")
        .select(
          `id, staff_id, status, started_at, zone_id, shift_id,
          venue_zones!inner(name),
          staff_profiles!inner(full_name, department, job_title)`
        )
        .eq("venue_id", venueId)
        .order("started_at", { ascending: false });

      if (dbError) throw dbError;

      const mapped: Deployment[] = (data || []).map((d: any) => ({
        id: d.id,
        staff_id: d.staff_id,
        staff_name: d.staff_profiles?.full_name || "Unknown",
        department: d.staff_profiles?.department || "—",
        role: d.staff_profiles?.job_title || "—",
        zone_id: d.zone_id,
        zone: d.venue_zones?.name || "Unassigned",
        started_at: d.started_at || new Date().toISOString(),
        status: d.status || "active",
        shift_id: d.shift_id,
      }));

      if (!cancelledRef.current) {
        setDeployments(mapped);
      }
    } catch (err: any) {
      if (!cancelledRef.current) {
        if (
          err?.code === "42P01" ||
          err?.message?.includes("does not exist")
        ) {
          setDeployments([]);
        } else {
          console.error("Failed to load deployments:", err);
          setError("Failed to load live deployments");
        }
      }
    } finally {
      if (!cancelledRef.current) {
        setLoading(false);
      }
    }
  }, [venueId, supabase]);

  useEffect(() => {
    if (venueId) loadDeployments();
  }, [venueId, loadDeployments]);

  // ── Derive filter options ──
    const departments = useMemo(() => {
      const deptSet = new Set<string>();
      deployments.forEach((d) => {
        if (d.department && d.department !== "—") deptSet.add(d.department);
      });
      return Array.from(deptSet).sort();
    }, [deployments]);

    const zoneNames = useMemo(() => {
      const zoneSet = new Set<string>();
      deployments.forEach((d) => {
        if (d.zone && d.zone !== "Unassigned") zoneSet.add(d.zone);
      });
      return Array.from(zoneSet).sort();
    }, [deployments]);

  // ── Stats ──
  const stats = useMemo(
    () => ({
      active: deployments.filter((d) => d.status === "active").length,
      on_break: deployments.filter((d) => d.status === "on_break").length,
      completed: deployments.filter((d) => d.status === "completed").length,
    }),
    [deployments]
  );

  // ── Filtered data ──
  const filteredDeployments = useMemo(() => {
    let result = deployments;

    if (query) {
      const q = query.toLowerCase();
      result = result.filter(
        (d) =>
          d.staff_name.toLowerCase().includes(q) ||
          d.department.toLowerCase().includes(q) ||
          d.zone.toLowerCase().includes(q) ||
          d.role.toLowerCase().includes(q)
      );
    }

    if (statusFilter !== "all") {
      result = result.filter((d) => d.status === statusFilter);
    }

    if (departmentFilter !== "all") {
      result = result.filter((d) => d.department === departmentFilter);
    }

    if (zoneFilter !== "all") {
      result = result.filter((d) => d.zone === zoneFilter);
    }

    return result;
  }, [deployments, query, statusFilter, departmentFilter, zoneFilter]);

  // ── Group by zone ──
  const groupedByZone = useMemo(() => {
    const groups: Record<string, Deployment[]> = {};
    filteredDeployments.forEach((d) => {
      const key = d.zone || "Unassigned";
      if (!groups[key]) groups[key] = [];
      groups[key].push(d);
    });
    return groups;
  }, [filteredDeployments]);

  // ── Open Create Modal ──
  const openCreate = async () => {
    setShowCreate(true);
    if (!venueId || !orgId) return;
    const [staffRes, zonesRes] = await Promise.all([
      (supabase as any)
        .from("staff_profiles")
        .select("id, full_name, department, job_title")
        .eq("org_id", orgId),
      (supabase as any)
        .from("venue_zones")
        .select("id, name")
        .eq("venue_id", venueId),
    ]);
    setStaffList(staffRes.data || []);
    setZones(zonesRes.data || []);
  };

  // ── Actions ──
  const handleCreate = async (data: {
    staff_id: string;
    zone_id: string;
    status: string;
  }) => {
    const { error: insertError } = await (supabase as any)
      .from("staff_deployments")
      .insert({
        venue_id: venueId,
        staff_id: data.staff_id,
        zone_id: data.zone_id,
        status: data.status,
        started_at: new Date().toISOString(),
      });
    if (insertError) throw insertError;
    loadDeployments();
  };

  const handleEnd = async (d: Deployment) => {
    await (supabase as any)
      .from("staff_deployments")
      .update({ status: "completed" })
      .eq("id", d.id);
    loadDeployments();
  };

  const handleReassign = async (deploymentId: string, zoneId: string) => {
    await (supabase as any)
      .from("staff_deployments")
      .update({ zone_id: zoneId })
      .eq("id", deploymentId);
    loadDeployments();
  };

  const handleSendInstruction = async (
    deploymentId: string,
    instruction: string
  ) => {
    // Log instruction — in production this would send via notification/WhatsApp
    console.log(
      `[INSTRUCTION] Deployment ${deploymentId}: ${instruction}`
    );
    // Simulate a small delay so user sees the sending state
    await new Promise((r) => setTimeout(r, 600));
  };

  const handleRetry = () => {
    setError("");
    setLoading(true);
    loadDeployments();
  };

  // ── Confirm end dialog ──
  const promptEnd = (d: Deployment) => {
    setConfirmDialog({
      open: true,
      title: "End Deployment",
      description: `Are you sure you want to end ${d.staff_name}'s deployment at ${d.zone}? Their status will be set to completed.`,
      confirmLabel: "End Deployment",
      onConfirm: () => handleEnd(d),
    });
  };

  // ── Open reassign ──
  const openReassign = (d: Deployment) => {
    setReassignTarget(d);
    // Load zones if not loaded
    if (zones.length === 0 && venueId) {
      (supabase as any)
        .from("venue_zones")
        .select("id, name")
        .eq("venue_id", venueId)
        .then((res: any) => setZones(res.data || []));
    }
    setShowReassign(true);
  };

  // ── Open instruction ──
  const openInstruction = (d: Deployment) => {
    setInstructionTarget(d);
    setShowInstruction(true);
  };

  // ── Render: Loading ──
  if (loading && deployments.length === 0) {
    return (
      <section className="workspace">
        <CommandHeader
          title="Live Deployment"
          subtitle="STAFF · REAL-TIME ASSIGNMENTS"
        />
        <div className="page-scroll">
          {/* Skeleton stats */}
          <div className="metric-grid">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="metric-card">
                <div
                  className="skeleton-line"
                  style={{ width: "50%", marginBottom: 8 }}
                />
                <div className="skeleton-block" style={{ width: "30%" }} />
              </div>
            ))}
          </div>

          {/* Skeleton filters */}
          <div className="filter-bar">
            <div className="skeleton-block" style={{ width: 120 }} />
            <div className="skeleton-block" style={{ width: 140 }} />
            <div className="skeleton-block" style={{ width: 140 }} />
          </div>

          {/* Skeleton zone grid */}
          <div
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
          >
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="card">
                <div
                  className="card-head"
                  style={{ justifyContent: "flex-start", gap: 8 }}
                >
                  <div
                    className="skeleton-block"
                    style={{ width: 120, height: 14 }}
                  />
                  <div
                    className="skeleton-line"
                    style={{ width: 30 }}
                  />
                </div>
                <div className="card-body">
                  {Array.from({ length: 2 }).map((_, j) => (
                    <div
                      key={j}
                      style={{
                        padding: "10px 0",
                        borderBottom: j < 1 ? "1px solid var(--line)" : "none",
                      }}
                    >
                      <div
                        className="skeleton-line"
                        style={{ width: "60%", marginBottom: 6 }}
                      />
                      <div
                        className="skeleton-line"
                        style={{ width: "40%" }}
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  // ── Render: Error ──
  if (error && deployments.length === 0) {
    return (
      <section className="workspace">
        <CommandHeader
          title="Live Deployment"
          subtitle="STAFF · REAL-TIME ASSIGNMENTS"
        />
        <div className="page-scroll">
          <div className="error-state">
            <svg
              width="36"
              height="36"
              viewBox="0 0 24 24"
              fill="none"
              stroke="var(--red)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <p className="error-state-message">{error}</p>
            <div className="empty-state-actions">
              <button className="btn btn-primary btn-sm" onClick={handleRetry}>
                Retry
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // ── Derived state ──
  const isEmpty = !loading && deployments.length === 0;
  const isFilteredEmpty =
    !isEmpty && !loading && filteredDeployments.length === 0;

  // ── Render: Main ──
  return (
    <section className="workspace">
      <CommandHeader
        title="Live Deployment"
        subtitle="STAFF · REAL-TIME ASSIGNMENTS"
        query={query}
        onQueryChange={setQuery}
        actions={
          <button className="btn btn-primary btn-sm" onClick={openCreate}>
            ＋ Create Deployment
          </button>
        }
      />

      <div className="page-scroll">
        {/* ── Stats Cards ── */}
        <div className="metric-grid">
          <div className="metric-card">
            <span className="metric-card-label">Live Now</span>
            <p
              className="metric-card-value"
              style={{ color: "var(--green)" }}
            >
              {stats.active}
            </p>
            <span className="metric-card-sub">
              {stats.active === 1
                ? "1 staff member deployed"
                : `${stats.active} staff deployed`}
            </span>
          </div>
          <div className="metric-card">
            <span className="metric-card-label">On Break</span>
            <p
              className="metric-card-value"
              style={{ color: "var(--amber)" }}
            >
              {stats.on_break}
            </p>
            <span className="metric-card-sub">
              {stats.on_break === 1
                ? "1 staff on break"
                : `${stats.on_break} staff on break`}
            </span>
          </div>
          <div className="metric-card">
            <span className="metric-card-label">Completed</span>
            <p
              className="metric-card-value"
              style={{ color: "var(--muted)" }}
            >
              {stats.completed}
            </p>
            <span className="metric-card-sub">
              {stats.completed === 1
                ? "1 deployment completed"
                : `${stats.completed} deployments completed`}
            </span>
          </div>
        </div>

        {/* ── Inline error banner ── */}
        {error && (
          <div
            style={{
              padding: "8px 16px",
              background: "rgba(239,68,68,0.1)",
              border: "1px solid rgba(239,68,68,0.3)",
              borderRadius: 6,
              marginBottom: 16,
              display: "flex",
              alignItems: "center",
              gap: 12,
            }}
          >
            <span className="error-state-message" style={{ fontSize: 12 }}>
              {error}
            </span>
            <button
              className="btn btn-ghost btn-sm"
              onClick={handleRetry}
              style={{ color: "var(--red)", marginLeft: "auto" }}
            >
              Retry
            </button>
          </div>
        )}

        {/* ── Empty State ── */}
        {isEmpty && (
          <div className="empty-state">
            <div className="empty-state-icon">🗺️</div>
            <h3 className="empty-state-title">No Live Deployments</h3>
            <p className="empty-state-desc">
              No staff are currently deployed. Create a deployment to assign
              staff members to specific zones and floor areas. Deployments help
              you track who is working where in real time.
            </p>
            <div className="empty-state-actions">
              <button className="btn btn-primary btn-sm" onClick={openCreate}>
                Create Deployment
              </button>
            </div>
          </div>
        )}

        {/* ── Filtered Empty State ── */}
        {isFilteredEmpty && (
          <div className="empty-state">
            <div className="empty-state-icon">🔍</div>
            <h3 className="empty-state-title">No Matching Deployments</h3>
            <p className="empty-state-desc">
              No deployments match your current filters. Try adjusting the
              status, department, or zone filter, or clear your search query.
            </p>
            <div className="empty-state-actions">
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setStatusFilter("all");
                  setDepartmentFilter("all");
                  setZoneFilter("all");
                  setQuery("");
                }}
              >
                Clear Filters
              </button>
            </div>
          </div>
        )}

        {/* ── Filter Bar ── */}
        {!isEmpty && (
          <>
            <div className="filter-bar">
              {/* Status chips */}
              <div
                style={{
                  display: "flex",
                  gap: 6,
                  flexWrap: "wrap",
                  alignItems: "center",
                }}
              >
                <span className="tiny-text" style={{ marginRight: 4 }}>
                  Status:
                </span>
                {["all", "active", "on_break", "completed"].map((s) => (
                  <button
                    key={s}
                    className={`filter-chip ${statusFilter === s ? "active" : ""}`}
                    onClick={() => setStatusFilter(s)}
                  >
                    {s === "all"
                      ? "All"
                      : s === "on_break"
                      ? "On Break"
                      : s.charAt(0).toUpperCase() + s.slice(1)}
                    &nbsp;(
                    {s === "all"
                      ? deployments.length
                      : deployments.filter((d) => d.status === s).length}
                    )
                  </button>
                ))}
              </div>

              {/* Department filter */}
              {departments.length > 0 && (
                <select
                  className="form-select"
                  style={{ width: 160 }}
                  value={departmentFilter}
                  onChange={(e) => setDepartmentFilter(e.target.value)}
                >
                  <option value="all">All Departments</option>
                  {departments.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              )}

              {/* Zone filter */}
              {zoneNames.length > 0 && (
                <select
                  className="form-select"
                  style={{ width: 160 }}
                  value={zoneFilter}
                  onChange={(e) => setZoneFilter(e.target.value)}
                >
                  <option value="all">All Zones</option>
                  {zoneNames.map((z) => (
                    <option key={z} value={z}>
                      {z}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* ── Zone Grid ── */}
            <div
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
            >
              {Object.entries(groupedByZone).map(([zone, items]) => (
                <div key={zone} className="card">
                  <div className="card-head">
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                      }}
                    >
                      <h3>{zone}</h3>
                      <span
                        className="badge badge-gray"
                        style={{ fontSize: 9, padding: "2px 7px" }}
                      >
                        {items.length}
                      </span>
                    </div>
                  </div>
                  <div style={{ maxHeight: 400, overflowY: "auto" }}>
                    {items.map((d) => (
                      <DeploymentCard
                        key={d.id}
                        d={d}
                        onEnd={promptEnd}
                        onReassign={openReassign}
                        onSendInstruction={openInstruction}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* ── Result count ── */}
            <p className="tiny-text" style={{ marginTop: 12 }}>
              Showing {filteredDeployments.length} of {deployments.length}{" "}
              deployment{deployments.length !== 1 ? "s" : ""}
              {query ? ` matching "${query}"` : ""}
            </p>
          </>
        )}
      </div>

      {/* ── Confirm End Dialog ── */}
      <ConfirmDialog
        dialog={confirmDialog}
        onClose={() =>
          setConfirmDialog((prev) => ({ ...prev, open: false }))
        }
      />

      {/* ── Create Deployment Modal ── */}
      <CreateDeploymentModal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        onSave={handleCreate}
        staffList={staffList}
        zones={zones}
      />

      {/* ── Reassign Modal ── */}
      <ReassignModal
              key={reassignTarget?.id || "none"}
              open={showReassign}
        onClose={() => {
          setShowReassign(false);
          setReassignTarget(null);
        }}
        onSave={handleReassign}
        deployment={reassignTarget}
        zones={zones}
      />

      {/* ── Send Instruction Modal ── */}
      <SendInstructionModal
        open={showInstruction}
        onClose={() => {
          setShowInstruction(false);
          setInstructionTarget(null);
        }}
        onSend={handleSendInstruction}
        deployment={instructionTarget}
      />
    </section>
  );
}
