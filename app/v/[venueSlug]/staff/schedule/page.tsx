"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { ShiftsRepository } from "@/lib/repositories/shifts";

import { CommandHeader } from "@/components/layout/CommandHeader";

// ─────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────

type ViewMode = "day" | "week" | "month";
type ShiftStatus = "draft" | "scheduled" | "confirmed" | "cancelled";

interface StaffProfile {
  id: string;
  full_name: string;
  email?: string;
  phone?: string;
  department?: string;
  job_title?: string;
  employee_code?: string;
}

interface ShiftRecord {
  id: string;
  organization_id: string;
  venue_id: string;
  staff_id: string;
  starts_at: string;
  ends_at: string;
  section: string | null;
  status: string;
  night_sessions?: { id: string; name: string; business_date: string } | null;
  staff_profiles?: {
    id: string;
    employee_code: string | null;
    profile: { full_name: string | null; phone: string | null; email: string | null } | null;
  } | null;
}

interface ShiftFormData {
  staffId: string;
  startsAt: string;
  endsAt: string;
  section: string;
  status: ShiftStatus;
}

interface ShiftTemplate {
  id: string;
  name: string;
  department?: string;
  startsAt: string;
  endsAt: string;
  section: string;
  status: ShiftStatus;
}

interface AvailabilitySlot {
  day_of_week: number;
  start_time: string;
  end_time: string;
}

// ─────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────

function resolveVenue(
  supabase: any,
  slug: string
): Promise<{ id: string; organization_id: string } | null> {
  return (async () => {
    const { data: venue } = await (supabase as any)
      .from("venues")
      .select("id, organization_id")
      .eq("slug", slug)
      .maybeSingle();
    if (venue) return venue as any;
    try {
      const res = await fetch(`/api/venues?slug=${encodeURIComponent(slug)}`);
      if (res.ok) {
        const body = await res.json();
        if (body?.success && body?.venues?.length > 0) {
          return { id: body.venues[0].id, organization_id: body.venues[0].organization_id };
        }
      }
    } catch {
      /* swallow */
    }
    return null;
  })();
}

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "—";
  }
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  } catch {
    return "—";
  }
}

function formatDateFull(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return "—";
  }
}

function getWeekRange(date: Date): { start: Date; end: Date } {
  const day = date.getDay();
  const diff = date.getDate() - day + (day === 0 ? -6 : 1);
  const start = new Date(date);
  start.setDate(diff);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  end.setHours(23, 59, 59, 999);
  return { start, end };
}

function getMonthRange(date: Date): { start: Date; end: Date } {
  const start = new Date(date.getFullYear(), date.getMonth(), 1);
  start.setHours(0, 0, 0, 0);
  const end = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  end.setHours(23, 59, 59, 999);
  return { start, end };
}

function toISODate(d: Date): string {
  return d.toISOString().split("T")[0];
}

function dayGrid(year: number, month: number): (number | null)[][] {
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const weeks: (number | null)[][] = [];
  let week: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) week.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    week.push(d);
    if (week.length === 7) {
      weeks.push(week);
      week = [];
    }
  }
  if (week.length > 0) {
    while (week.length < 7) week.push(null);
    weeks.push(week);
  }
  return weeks;
}

function getStatusColor(status: string): string {
  switch (status) {
    case "draft": return "var(--muted2)";
    case "scheduled": return "var(--blue)";
    case "confirmed": return "var(--green)";
    case "cancelled": return "var(--red)";
    default: return "var(--muted)";
  }
}

function getStatusLabel(status: string): string {
  switch (status) {
    case "draft": return "Draft";
    case "scheduled": return "Scheduled";
    case "confirmed": return "Confirmed";
    case "cancelled": return "Cancelled";
    default: return status;
  }
}

function statusBadgeClass(status: string): string {
  switch (status) {
    case "draft": return "badge-gray";
    case "scheduled": return "badge-blue";
    case "confirmed": return "badge-green";
    case "cancelled": return "badge-red";
    default: return "badge-gray";
  }
}

const DEFAULT_TEMPLATES: ShiftTemplate[] = [
  { id: "tpl-1", name: "Standard Bar Shift", department: "Bar", startsAt: "22:00", endsAt: "04:00", section: "Main Bar", status: "draft" },
  { id: "tpl-2", name: "Standard Hostess", department: "Hostess", startsAt: "21:00", endsAt: "03:00", section: "Entrance", status: "draft" },
  { id: "tpl-3", name: "VIP Setup", department: "VIP Presentation", startsAt: "20:00", endsAt: "02:00", section: "VIP Lounge", status: "draft" },
  { id: "tpl-4", name: "Security Door", department: "Security", startsAt: "21:00", endsAt: "05:00", section: "Main Entrance", status: "draft" },
];

// ─────────────────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────────────────

function CreateShiftModal({
  open,
  onClose,
  onSave,
  staffList,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (data: ShiftFormData) => Promise<void>;
  staffList: StaffProfile[];
}) {
  const [form, setForm] = useState<ShiftFormData>({
    staffId: "",
    startsAt: "",
    endsAt: "",
    section: "",
    status: "scheduled",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredStaff = useMemo(() => {
    if (!searchQuery) return staffList;
    const q = searchQuery.toLowerCase();
    return staffList.filter(
      (s) =>
        s.full_name?.toLowerCase().includes(q) ||
        s.department?.toLowerCase().includes(q) ||
        s.job_title?.toLowerCase().includes(q)
    );
  }, [staffList, searchQuery]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.staffId || !form.startsAt || !form.endsAt) {
      setError("Please fill all required fields");
      return;
    }
    if (new Date(form.endsAt) <= new Date(form.startsAt)) {
      setError("End time must be after start time");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await onSave(form);
      setForm({ staffId: "", startsAt: "", endsAt: "", section: "", status: "scheduled" });
      setSearchQuery("");
      onClose();
    } catch (err: any) {
      setError(err?.message || "Failed to save shift");
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" style={{ maxWidth: "520px" }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Create Shift</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={handleSave}>
          <div className="modal-body">
            {error && <p className="form-error">{error}</p>}

            {/* Staff selector with search */}
            <div>
              <label className="form-label">Staff Member *</label>
              <input
                type="text"
                className="form-input"
                placeholder="Search staff..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ marginBottom: 6 }}
              />
              <select
                className="form-select"
                value={form.staffId}
                onChange={(e) => setForm({ ...form, staffId: e.target.value })}
                required
                size={Math.min(filteredStaff.length + 1, 6)}
                style={{ minHeight: 120 }}
              >
                <option value="">Select staff member...</option>
                {filteredStaff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.full_name}
                    {s.department ? ` — ${s.department}` : ""}
                    {s.job_title ? ` (${s.job_title})` : ""}
                  </option>
                ))}
              </select>
              {staffList.length === 0 && (
                <p className="tiny-text" style={{ marginTop: 4, color: "var(--muted2)" }}>
                  No staff loaded — check venue configuration
                </p>
              )}
            </div>

            {/* Date/time pickers */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <div>
                <label className="form-label">Start *</label>
                <input
                  type="datetime-local"
                  className="form-input"
                  value={form.startsAt}
                  onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="form-label">End *</label>
                <input
                  type="datetime-local"
                  className="form-input"
                  value={form.endsAt}
                  onChange={(e) => setForm({ ...form, endsAt: e.target.value })}
                  required
                />
              </div>
            </div>

            {/* Section / Zone */}
            <div>
              <label className="form-label">Section / Zone</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. Main Bar, VIP Lounge, Entrance"
                value={form.section}
                onChange={(e) => setForm({ ...form, section: e.target.value })}
              />
            </div>

            {/* Status selector */}
            <div>
              <label className="form-label">Status</label>
              <select
                className="form-select"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as ShiftStatus })}
              >
                <option value="draft">Draft</option>
                <option value="scheduled">Scheduled</option>
                <option value="confirmed">Confirmed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary btn-sm" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
              {saving ? "Saving..." : "Create Shift"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function EditShiftModal({
  open,
  onClose,
  onSave,
  onDelete,
  shift,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (data: ShiftFormData) => Promise<void>;
  onDelete: () => Promise<void>;
  shift: ShiftRecord | null;
}) {
  const [form, setForm] = useState<ShiftFormData>({
    staffId: "",
    startsAt: "",
    endsAt: "",
    section: "",
    status: "scheduled",
  });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (shift) {
      setForm({
        staffId: shift.staff_id,
        startsAt: shift.starts_at?.slice(0, 16) || "",
        endsAt: shift.ends_at?.slice(0, 16) || "",
        section: shift.section || "",
        status: (shift.status as ShiftStatus) || "scheduled",
      });
    }
  }, [shift]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.startsAt || !form.endsAt) {
      setError("Please fill start and end times");
      return;
    }
    if (new Date(form.endsAt) <= new Date(form.startsAt)) {
      setError("End time must be after start time");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await onSave(form);
      onClose();
    } catch (err: any) {
      setError(err?.message || "Failed to update shift");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Delete this shift? This cannot be undone.")) return;
    setDeleting(true);
    try {
      await onDelete();
      onClose();
    } catch (err: any) {
      setError(err?.message || "Failed to delete shift");
    } finally {
      setDeleting(false);
    }
  };

  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" style={{ maxWidth: "460px" }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Edit Shift</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={handleSave}>
          <div className="modal-body">
            {error && <p className="form-error">{error}</p>}

            {shift?.staff_profiles?.profile?.full_name && (
              <div>
                <span className="form-label">Staff Member</span>
                <p className="text-sm font-medium" style={{ color: "var(--text)" }}>
                  {shift.staff_profiles.profile.full_name}
                </p>
              </div>
            )}

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <div>
                <label className="form-label">Start *</label>
                <input
                  type="datetime-local"
                  className="form-input"
                  value={form.startsAt}
                  onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="form-label">End *</label>
                <input
                  type="datetime-local"
                  className="form-input"
                  value={form.endsAt}
                  onChange={(e) => setForm({ ...form, endsAt: e.target.value })}
                  required
                />
              </div>
            </div>

            <div>
              <label className="form-label">Section / Zone</label>
              <input
                type="text"
                className="form-input"
                value={form.section}
                onChange={(e) => setForm({ ...form, section: e.target.value })}
              />
            </div>

            <div>
              <label className="form-label">Status</label>
              <select
                className="form-select"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as ShiftStatus })}
              >
                <option value="draft">Draft</option>
                <option value="scheduled">Scheduled</option>
                <option value="confirmed">Confirmed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          <div className="modal-footer" style={{ justifyContent: "space-between" }}>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={handleDelete}
              disabled={saving || deleting}
            >
              {deleting ? "Deleting..." : "Delete"}
            </button>
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={onClose} disabled={saving || deleting}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary btn-sm" disabled={saving || deleting}>
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

function ShiftCard({
  shift,
  staffMap,
  onEdit,
  onDragStart,
  onDragOver,
  onDrop,
}: {
  shift: ShiftRecord;
  staffMap: Map<string, StaffProfile>;
  onEdit: (s: ShiftRecord) => void;
  onDragStart: (e: React.DragEvent, shift: ShiftRecord) => void;
  onDragOver: (e: React.DragEvent) => void;
  onDrop: (e: React.DragEvent, shift: ShiftRecord) => void;
}) {
  const staffName = shift.staff_profiles?.profile?.full_name || staffMap.get(shift.staff_id)?.full_name || "Unknown";
  const status = shift.status || "scheduled";
  const statusColor = getStatusColor(status);

  return (
    <div
      className="card"
      draggable
      onDragStart={(e) => onDragStart(e, shift)}
      onDragOver={onDragOver}
      onDrop={(e) => onDrop(e, shift)}
      onClick={() => onEdit(shift)}
      style={{
        cursor: "grab",
        borderLeft: `3px solid ${statusColor}`,
        marginBottom: 6,
        transition: "all 0.15s",
        userSelect: "none",
      }}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLElement).style.borderColor = `${statusColor}cc`;
        (e.currentTarget as HTMLElement).style.background = "var(--panel2)";
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLElement).style.borderLeft = `3px solid ${statusColor}`;
        (e.currentTarget as HTMLElement).style.background = "var(--panel)";
      }}
    >
      <div style={{ padding: "8px 10px" }}>
        <p style={{ fontSize: 12, fontWeight: 600, color: "var(--text)", marginBottom: 2 }}>
          {staffName}
        </p>
        <p style={{ fontSize: 10, color: "var(--muted)", marginBottom: 2 }}>
          {formatTime(shift.starts_at)} – {formatTime(shift.ends_at)}
        </p>
        {shift.section && (
          <p style={{ fontSize: 10, color: "var(--muted2)" }}>
            {shift.section}
          </p>
        )}
        <div style={{ marginTop: 4 }}>
          <span className={`badge ${statusBadgeClass(status)}`} style={{ fontSize: 8, padding: "1px 6px" }}>
            {getStatusLabel(status)}
          </span>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────
// Main Page
// ─────────────────────────────────────────────────────────

export default function SchedulePage() {
  const params = useParams();
  const router = useRouter();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";

  // ── Core state ──
  const [venueId, setVenueId] = useState("");
  const [organizationId, setOrganizationId] = useState("");
  const [shifts, setShifts] = useState<ShiftRecord[]>([]);
  const [staffList, setStaffList] = useState<StaffProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");

  // ── View mode ──
  const [viewMode, setViewMode] = useState<ViewMode>("week");
  const [viewDate, setViewDate] = useState(new Date());

  // ── Filters ──
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  // ── Modals ──
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editShift, setEditShift] = useState<ShiftRecord | null>(null);

  // ── Templates ──
  const [showTemplates, setShowTemplates] = useState(false);
  const [templates] = useState<ShiftTemplate[]>(DEFAULT_TEMPLATES);

  // ── Availability cache ──
  const [availabilityMap, setAvailabilityMap] = useState<Map<string, AvailabilitySlot[]>>(new Map());

  // ── Drag state ──
  const draggedShiftRef = useRef<ShiftRecord | null>(null);

  // ── Cancel ref ──
  const cancelledRef = useRef(false);

  // ── Staff map for quick lookups ──
  const staffMap = useMemo(() => {
    const map = new Map<string, StaffProfile>();
    staffList.forEach((s) => map.set(s.id, s));
    return map;
  }, [staffList]);

  // ── Derived departments ──
  const departments = useMemo(() => {
    const deptSet = new Set<string>();
    staffList.forEach((s) => {
      if (s.department) deptSet.add(s.department);
    });
    return Array.from(deptSet).sort();
  }, [staffList]);

  // ── Resolve venue ──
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
        setOrganizationId(venue.organization_id);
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

  // ── Load shifts ──
  const loadShifts = useCallback(async () => {
    if (!venueId || !organizationId) return;
    try {
      setLoading(true);
      setError("");

      const data = await ShiftsRepository.list(supabase, {
        organizationId,
        venueId,
      });

      if (!cancelledRef.current) {
        setShifts(data || []);
      }
    } catch (err: any) {
      if (!cancelledRef.current) {
        console.error("Failed to load shifts:", err);
        setError(err?.message || "Failed to load shifts");
      }
    } finally {
      if (!cancelledRef.current) {
        setLoading(false);
      }
    }
  }, [supabase, organizationId, venueId]);

  // ── Load staff profiles ──
  const loadStaff = useCallback(async () => {
    if (!organizationId || !venueId) return;
    try {
      const { data, error: dbError } = await (supabase as any)
        .from("staff_profiles")
        .select("id, full_name, email, phone, employee_code, department, job_title")
        .eq("organization_id", organizationId)
        .order("full_name", { ascending: true });

      if (dbError) throw dbError;

      if (!cancelledRef.current) {
        setStaffList(data || []);
      }
    } catch (err: any) {
      console.error("Failed to load staff:", err);
    }
  }, [supabase, organizationId, venueId]);

  // ── Load availability for staff ──
  const loadAvailability = useCallback(async () => {
    if (!organizationId) return;
    try {
      const { data, error: dbError } = await (supabase as any)
        .from("staff_availability")
        .select("staff_id, day_of_week, start_time, end_time")
        .order("day_of_week");

      if (dbError) throw dbError;

      if (!cancelledRef.current && data) {
        const map = new Map<string, AvailabilitySlot[]>();
        data.forEach((a: any) => {
          if (!map.has(a.staff_id)) map.set(a.staff_id, []);
          map.get(a.staff_id)!.push({
            day_of_week: a.day_of_week,
            start_time: a.start_time,
            end_time: a.end_time,
          });
        });
        setAvailabilityMap(map);
      }
    } catch {
      // availability is non-critical
    }
  }, [supabase, organizationId]);

  useEffect(() => {
    if (venueId && organizationId) {
      loadShifts();
      loadStaff();
      loadAvailability();
    }
  }, [venueId, organizationId, loadShifts, loadStaff, loadAvailability]);

  // ── Date range for current view ──
  const dateRange = useMemo(() => {
    switch (viewMode) {
      case "day":
        return {
          start: new Date(viewDate.getFullYear(), viewDate.getMonth(), viewDate.getDate()),
          end: new Date(viewDate.getFullYear(), viewDate.getMonth(), viewDate.getDate(), 23, 59, 59, 999),
        };
      case "week":
        return getWeekRange(viewDate);
      case "month":
        return getMonthRange(viewDate);
    }
  }, [viewMode, viewDate]);

  // ── Filtered shifts ──
  const filteredShifts = useMemo(() => {
    return shifts.filter((s) => {
      // Date range filter
      const start = new Date(s.starts_at);
      if (start < dateRange.start || start > dateRange.end) return false;

      // Department filter (via staff profile)
      if (departmentFilter !== "all") {
        const profile = staffMap.get(s.staff_id);
        if (!profile || profile.department !== departmentFilter) return false;
      }

      // Status filter
      if (statusFilter !== "all" && s.status !== statusFilter) return false;

      // Search query
      if (query) {
        const q = query.toLowerCase();
        const name = s.staff_profiles?.profile?.full_name || staffMap.get(s.staff_id)?.full_name || "";
        if (!name.toLowerCase().includes(q)) return false;
      }

      return true;
    });
  }, [shifts, dateRange, departmentFilter, statusFilter, query, staffMap]);

  // ── Check for conflicts (same staff, overlapping times) ──
  const conflicts = useMemo(() => {
    const result: { staffId: string; staffName: string; shifts: ShiftRecord[] }[] = [];
    const byStaff = new Map<string, ShiftRecord[]>();

    shifts.forEach((s) => {
      if (s.status === "cancelled") return;
      if (!byStaff.has(s.staff_id)) byStaff.set(s.staff_id, []);
      byStaff.get(s.staff_id)!.push(s);
    });

    for (const [staffId, staffShifts] of byStaff.entries()) {
      const sorted = [...staffShifts].sort(
        (a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime()
      );
      for (let i = 1; i < sorted.length; i++) {
        const prev = new Date(sorted[i - 1].ends_at);
        const curr = new Date(sorted[i].starts_at);
        if (curr < prev) {
          result.push({
            staffId,
            staffName:
              sorted[i].staff_profiles?.profile?.full_name ||
              staffMap.get(staffId)?.full_name ||
              "Unknown",
            shifts: [sorted[i - 1], sorted[i]],
          });
        }
      }
    }
    return result;
  }, [shifts, staffMap]);

  // ── Check understaffing (sections with < 2 staff) ──
  const understaffedSections = useMemo(() => {
    const bySection = new Map<string, number>();
    filteredShifts.forEach((s) => {
      if (s.status === "cancelled" || s.status === "draft") return;
      const section = s.section || "Unassigned";
      bySection.set(section, (bySection.get(section) || 0) + 1);
    });
    return Array.from(bySection.entries())
      .filter(([, count]) => count < 2)
      .map(([section, count]) => ({ section, count }));
  }, [filteredShifts]);

  // ── Navigation helpers ──
  const navigateView = useCallback(
    (direction: -1 | 1) => {
      const d = new Date(viewDate);
      switch (viewMode) {
        case "day":
          d.setDate(d.getDate() + direction);
          break;
        case "week":
          d.setDate(d.getDate() + direction * 7);
          break;
        case "month":
          d.setMonth(d.getMonth() + direction);
          break;
      }
      setViewDate(d);
    },
    [viewMode, viewDate]
  );

  const goToToday = useCallback(() => {
    setViewDate(new Date());
  }, []);

  // ── Create shift ──
  const handleCreateShift = useCallback(
    async (data: ShiftFormData) => {
      await ShiftsRepository.create(supabase, {
        organization_id: organizationId,
        venue_id: venueId,
        staff_id: data.staffId,
        starts_at: data.startsAt,
        ends_at: data.endsAt,
        section: data.section || undefined,
        status: data.status,
      });
      loadShifts();
    },
    [supabase, organizationId, venueId, loadShifts]
  );

  // ── Update shift ──
  const handleUpdateShift = useCallback(
    async (data: ShiftFormData) => {
      if (!editShift) return;
      await ShiftsRepository.update(supabase, editShift.id, organizationId, {
        starts_at: data.startsAt,
        ends_at: data.endsAt,
        section: data.section,
        status: data.status,
      });
      loadShifts();
    },
    [supabase, organizationId, editShift, loadShifts]
  );

  // ── Delete shift ──
  const handleDeleteShift = useCallback(async () => {
    if (!editShift) return;
    await ShiftsRepository.delete(supabase, editShift.id, organizationId);
    loadShifts();
  }, [supabase, organizationId, editShift, loadShifts]);

  // ── Copy previous week ──
  const handleCopyPreviousWeek = useCallback(async () => {
    const { start: prevStart, end: prevEnd } = getWeekRange(new Date(viewDate.getTime() - 7 * 24 * 60 * 60 * 1000));

    try {
      const prevShifts = await ShiftsRepository.list(supabase, {
        organizationId,
        venueId,
        dateFrom: toISODate(prevStart),
        dateTo: toISODate(prevEnd),
      });

      if (!prevShifts || prevShifts.length === 0) {
        setError("No shifts found in the previous week to copy");
        return;
      }

      const diffMs = dateRange.start.getTime() - prevStart.getTime();

      for (const shift of prevShifts) {
        const newStart = new Date(new Date(shift.starts_at).getTime() + diffMs);
        const newEnd = new Date(new Date(shift.ends_at).getTime() + diffMs);

        await ShiftsRepository.create(supabase, {
          organization_id: organizationId,
          venue_id: venueId,
          staff_id: shift.staff_id,
          starts_at: newStart.toISOString(),
          ends_at: newEnd.toISOString(),
          section: shift.section || undefined,
          status: "draft",
        });
      }

      loadShifts();
    } catch {
      setError("Failed to copy previous week");
    }
  }, [supabase, organizationId, venueId, viewDate, dateRange, loadShifts]);

  // ── Apply template ──
  const handleApplyTemplate = useCallback(
    async (template: ShiftTemplate) => {
      // Apply template to all suitable staff members
      let targetStaff = staffList;
      if (template.department && template.department !== "") {
        targetStaff = staffList.filter((s) => s.department === template.department);
      }

      if (targetStaff.length === 0) {
        setError(`No staff found for department "${template.department}"`);
        return;
      }

      // For each staff, create a shift at the template time on the current view's next available day
      const targetDate = toISODate(dateRange.start);

      for (const staff of targetStaff) {
        const startsAt = `${targetDate}T${template.startsAt}:00`;
        // If endsAt is before startsAt, it means overnight — add a day
        const endsH = parseInt(template.endsAt.split(":")[0]);
        const startsH = parseInt(template.startsAt.split(":")[0]);
        let endDate = targetDate;
        if (endsH <= startsH) {
          const d = new Date(dateRange.start);
          d.setDate(d.getDate() + 1);
          endDate = toISODate(d);
        }
        const endsAt = `${endDate}T${template.endsAt}:00`;

        await ShiftsRepository.create(supabase, {
          organization_id: organizationId,
          venue_id: venueId,
          staff_id: staff.id,
          starts_at: startsAt,
          ends_at: endsAt,
          section: template.section || undefined,
          status: template.status,
        });
      }

      loadShifts();
      setShowTemplates(false);
    },
    [supabase, organizationId, venueId, staffList, dateRange, loadShifts]
  );

  // ── Bulk publish shifts ──
  const handlePublishAll = useCallback(async () => {
    const draftShifts = shifts.filter(
      (s) => s.status === "draft" && new Date(s.starts_at) >= dateRange.start && new Date(s.starts_at) <= dateRange.end
    );
    for (const shift of draftShifts) {
      await ShiftsRepository.updateStatus(supabase, shift.id, organizationId, "scheduled");
    }
    loadShifts();
  }, [shifts, supabase, organizationId, dateRange, loadShifts]);

  // ── Bulk revert to draft ──
  const handleRevertToDraft = useCallback(async () => {
    const scheduledShifts = shifts.filter(
      (s) =>
        s.status === "scheduled" &&
        new Date(s.starts_at) >= dateRange.start &&
        new Date(s.starts_at) <= dateRange.end
    );
    for (const shift of scheduledShifts) {
      await ShiftsRepository.updateStatus(supabase, shift.id, organizationId, "draft");
    }
    loadShifts();
  }, [shifts, supabase, organizationId, dateRange, loadShifts]);

  // ── Update status on drop ──
  const handleDropStatusUpdate = useCallback(
    async (shiftId: string, newStatus: string) => {
      await ShiftsRepository.updateStatus(supabase, shiftId, organizationId, newStatus);
      loadShifts();
    },
    [supabase, organizationId, loadShifts]
  );

  // ── Drag and drop handlers ──
  const onDragStart = useCallback((e: React.DragEvent, shift: ShiftRecord) => {
    draggedShiftRef.current = shift;
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", shift.id);
  }, []);

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  }, []);

  const onDrop = useCallback(
    (e: React.DragEvent, targetShift: ShiftRecord) => {
      e.preventDefault();
      const sourceShift = draggedShiftRef.current;
      if (!sourceShift || sourceShift.id === targetShift.id) return;

      // Swap positions: set both to the target time for reordering
      const targetStart = targetShift.starts_at;
      const targetEnd = targetShift.ends_at;

      Promise.all([
        ShiftsRepository.update(supabase, sourceShift.id, organizationId, {
          starts_at: targetStart,
          ends_at: targetEnd,
        }),
        ShiftsRepository.update(supabase, targetShift.id, organizationId, {
          starts_at: sourceShift.starts_at,
          ends_at: sourceShift.ends_at,
        }),
      ]).then(() => {
        loadShifts();
      });

      draggedShiftRef.current = null;
    },
    [supabase, organizationId, loadShifts]
  );

  // ── View title ──
  const viewTitle = useMemo(() => {
    switch (viewMode) {
      case "day":
        return formatDateFull(viewDate.toISOString());
      case "week": {
        const r = getWeekRange(viewDate);
        return `${formatDate(r.start.toISOString())} – ${formatDate(r.end.toISOString())}`;
      }
      case "month":
        return viewDate.toLocaleDateString("en-US", { month: "long", year: "numeric" });
    }
  }, [viewMode, viewDate]);

  // ── Conflict/understaffing warnings ──
  const currentConflicts = useMemo(
    () =>
      conflicts.filter((c) =>
        c.shifts.some(
          (s) => new Date(s.starts_at) >= dateRange.start && new Date(s.starts_at) <= dateRange.end
        )
      ),
    [conflicts, dateRange]
  );

  // ── Render ──

  // Loading with venue not resolved yet
  if (loading && !venueId) {
    return (
      <section className="workspace">
        <CommandHeader title="Schedule & Rotas" subtitle="STAFF · SHIFT SCHEDULING" />
        <div className="page-scroll">
          <div className="empty-state">
            <div className="skeleton-line" style={{ width: 200 }} />
            <div className="skeleton-line" style={{ width: 160, marginTop: 8 }} />
            <div className="skeleton-block" style={{ width: "100%", marginTop: 24 }} />
            <div className="skeleton-block" style={{ width: "100%" }} />
            <div className="skeleton-block" style={{ width: "100%" }} />
          </div>
        </div>
      </section>
    );
  }

  // Error state
  if (error && shifts.length === 0 && !loading) {
    return (
      <section className="workspace">
        <CommandHeader title="Schedule & Rotas" subtitle="STAFF · SHIFT SCHEDULING" />
        <div className="page-scroll">
          <div className="error-state">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="var(--red)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <p className="error-state-message">{error}</p>
            <button className="btn btn-primary btn-sm" onClick={() => window.location.reload()}>
              Retry
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="workspace">
      <CommandHeader
        title="Schedule & Rotas"
        subtitle="STAFF · SHIFT SCHEDULING"
        query={query}
        onQueryChange={setQuery}
        onAlertsClick={() => {}}
        onQuickActionClick={() => {
          setEditShift(null);
          setShowCreateModal(true);
        }}
        actions={
          <div style={{ display: "flex", gap: 6 }}>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => setShowTemplates(!showTemplates)}
              title="Shift Templates"
            >
              📋 Templates
            </button>
            <button
              className="btn btn-ghost btn-sm"
              onClick={handleCopyPreviousWeek}
              title="Copy shifts from the previous week"
            >
              📋 Copy Prev Week
            </button>
          </div>
        }
      />

      <div className="page-scroll">
        {/* ── Error banner ── */}
        {error && (
          <div
            style={{
              padding: "10px 16px",
              background: "rgba(239,68,68,0.1)",
              border: "1px solid rgba(239,68,68,0.3)",
              borderRadius: 6,
              color: "var(--red)",
              fontSize: 12,
              marginBottom: 16,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <span>{error}</span>
            <button
              className="btn btn-ghost btn-sm"
              style={{ color: "var(--red)" }}
              onClick={() => setError("")}
            >
              ✕
            </button>
          </div>
        )}

        {/* ── Conflict warnings ── */}
        {currentConflicts.length > 0 && (
          <div
            style={{
              padding: "10px 16px",
              background: "rgba(245,158,11,0.1)",
              border: "1px solid rgba(245,158,11,0.3)",
              borderRadius: 6,
              marginBottom: 16,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--amber)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                <line x1="12" y1="9" x2="12" y2="13" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
              <span style={{ color: "var(--amber)", fontSize: 12, fontWeight: 600 }}>
                {currentConflicts.length} scheduling conflict{currentConflicts.length > 1 ? "s" : ""} detected
              </span>
            </div>
            <div style={{ marginTop: 6 }}>
              {currentConflicts.slice(0, 3).map((c, i) => (
                <p key={i} style={{ color: "var(--muted)", fontSize: 11, marginTop: 2 }}>
                  ⚠ {c.staffName} — overlapping shifts on{" "}
                  {formatDate(c.shifts[0].starts_at)} and {formatDate(c.shifts[1].starts_at)}
                </p>
              ))}
              {currentConflicts.length > 3 && (
                <p style={{ color: "var(--muted)", fontSize: 11, marginTop: 2 }}>
                  +{currentConflicts.length - 3} more conflict{currentConflicts.length - 3 > 1 ? "s" : ""}
                </p>
              )}
            </div>
          </div>
        )}

        {/* ── Understaffing warnings ── */}
        {understaffedSections.length > 0 && (
          <div
            style={{
              padding: "10px 16px",
              background: "rgba(59,130,246,0.08)",
              border: "1px solid rgba(59,130,246,0.2)",
              borderRadius: 6,
              marginBottom: 16,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--blue)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
              <span style={{ color: "var(--blue)", fontSize: 12, fontWeight: 600 }}>
                Understaffed sections
              </span>
            </div>
            <div style={{ marginTop: 6 }}>
              {understaffedSections.map((u, i) => (
                <p key={i} style={{ color: "var(--muted)", fontSize: 11, marginTop: 2 }}>
                  {u.section} — {u.count} staff assigned (minimum 2 recommended)
                </p>
              ))}
            </div>
          </div>
        )}

        {/* ── View toggle + navigation ── */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 16,
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          {/* Left: navigation */}
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <button className="btn btn-ghost btn-sm" onClick={() => navigateView(-1)}>
              ‹
            </button>
            <button className="btn btn-ghost btn-sm" onClick={goToToday}>
              Today
            </button>
            <button className="btn btn-ghost btn-sm" onClick={() => navigateView(1)}>
              ›
            </button>
            <span style={{ fontSize: 14, fontWeight: 600, color: "var(--text)", whiteSpace: "nowrap" }}>
              {viewTitle}
            </span>
          </div>

          {/* Center: view mode tabs */}
          <div className="tab-bar" style={{ marginBottom: 0, borderBottom: "none" }}>
            {(["day", "week", "month"] as ViewMode[]).map((mode) => (
              <button
                key={mode}
                className={`tab-item ${viewMode === mode ? "active" : ""}`}
                style={{ fontSize: 11, padding: "6px 14px" }}
                onClick={() => setViewMode(mode)}
              >
                {mode.charAt(0).toUpperCase() + mode.slice(1)}
              </button>
            ))}
          </div>

          {/* Right: filters */}
          <div className="filter-bar" style={{ marginBottom: 0 }}>
            <select
              className="form-select"
              style={{ width: "auto", padding: "5px 10px", fontSize: 11, minWidth: 100 }}
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
            >
              <option value="all">All Depts</option>
              {departments.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>

            <select
              className="form-select"
              style={{ width: "auto", padding: "5px 10px", fontSize: 11, minWidth: 100 }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All Status</option>
              <option value="draft">Draft</option>
              <option value="scheduled">Scheduled</option>
              <option value="confirmed">Confirmed</option>
              <option value="cancelled">Cancelled</option>
            </select>

            {/* Draft/Publish controls */}
            <button className="btn btn-ghost btn-sm" onClick={handlePublishAll} title="Publish all drafts in this view">
              📤 Publish
            </button>
            <button className="btn btn-ghost btn-sm" onClick={handleRevertToDraft} title="Revert scheduled to draft">
              📥 Draft
            </button>
          </div>
        </div>

        {/* ── Templates section ── */}
        {showTemplates && (
          <div className="card" style={{ marginBottom: 16 }}>
            <div className="card-head">
              <h3>Shift Templates</h3>
              <button className="modal-close" onClick={() => setShowTemplates(false)}>✕</button>
            </div>
            <div className="card-body">
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 10 }}>
                {templates.map((tpl) => (
                  <div
                    key={tpl.id}
                    className="card"
                    style={{ cursor: "pointer", borderColor: "var(--line)" }}
                    onClick={() => handleApplyTemplate(tpl)}
                    onMouseEnter={(e) => {
                      (e.currentTarget as HTMLElement).style.borderColor = "rgba(212,169,77,0.4)";
                    }}
                    onMouseLeave={(e) => {
                      (e.currentTarget as HTMLElement).style.borderColor = "var(--line)";
                    }}
                  >
                    <div style={{ padding: "12px 14px" }}>
                      <p style={{ fontSize: 13, fontWeight: 600, color: "var(--text)", marginBottom: 4 }}>
                        {tpl.name}
                      </p>
                      <p style={{ fontSize: 11, color: "var(--muted)", marginBottom: 2 }}>
                        {tpl.startsAt} – {tpl.endsAt}
                      </p>
                      <p style={{ fontSize: 10, color: "var(--muted2)" }}>
                        {tpl.section}
                        {tpl.department ? ` · ${tpl.department}` : ""}
                      </p>
                      <p style={{ fontSize: 10, color: "var(--accent)", marginTop: 6 }}>
                        Click to apply to matching staff
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── Main content ── */}
        {loading && venueId ? (
          <div className="empty-state">
            <div className="skeleton-line" style={{ width: 200 }} />
            <div className="skeleton-line" style={{ width: 160, marginTop: 8 }} />
            <div className="skeleton-block" style={{ width: "100%", marginTop: 24 }} />
            <div className="skeleton-block" style={{ width: "100%" }} />
            <div className="skeleton-block" style={{ width: "100%" }} />
          </div>
        ) : filteredShifts.length === 0 && shifts.length === 0 ? (
          /* ── Empty state ── */
          <div className="empty-state">
            <div className="empty-state-icon">📅</div>
            <p className="empty-state-title">No shifts yet</p>
            <p className="empty-state-desc">
              Start building your schedule by creating a shift or applying a template.
            </p>
            <div className="empty-state-actions">
              <button
                className="btn btn-primary btn-sm"
                onClick={() => {
                  setEditShift(null);
                  setShowCreateModal(true);
                }}
              >
                ＋ Create Shift
              </button>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setShowTemplates(true)}
              >
                📋 Copy from Template
              </button>
            </div>
          </div>
        ) : filteredShifts.length === 0 && shifts.length > 0 ? (
          <div className="empty-state">
            <p className="empty-state-title">No shifts match your filters</p>
            <p className="empty-state-desc">Try adjusting the department or status filter.</p>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setDepartmentFilter("all");
                setStatusFilter("all");
                setQuery("");
              }}
            >
              Clear filters
            </button>
          </div>
        ) : (
          /* ── Shift views ── */
          <>
            {/* Day View */}
            {viewMode === "day" && (
              <div>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "200px 1fr",
                    gap: 0,
                    border: "1px solid var(--line)",
                    borderRadius: 8,
                    overflow: "hidden",
                  }}
                >
                  {/* Time gutter */}
                  <div style={{ background: "var(--panel)", borderRight: "1px solid var(--line)" }}>
                    <div style={{ padding: "8px 12px", borderBottom: "1px solid var(--line)", fontSize: 10, color: "var(--muted2)", fontWeight: 600 }}>
                      TIME
                    </div>
                    {Array.from({ length: 12 }).map((_, i) => {
                      const hour = 18 + i; // 6 PM to 5 AM
                      const displayHour = hour >= 24 ? hour - 24 : hour;
                      const ampm = hour >= 24 ? "AM" : hour >= 12 ? "PM" : "AM";
                      const display = `${displayHour > 12 ? displayHour - 12 : displayHour === 0 ? 12 : displayHour}:00 ${ampm}`;
                      return (
                        <div
                          key={i}
                          style={{
                            height: 56,
                            padding: "4px 12px",
                            borderBottom: i < 11 ? "1px solid rgba(255,255,255,0.04)" : "none",
                            fontSize: 10,
                            color: "var(--muted2)",
                          }}
                        >
                          {display}
                        </div>
                      );
                    })}
                  </div>

                  {/* Shift columns */}
                  <div style={{ background: "var(--panel2)", overflowX: "auto" }}>
                    <div style={{ padding: "8px 12px", borderBottom: "1px solid var(--line)", fontSize: 10, color: "var(--muted2)", fontWeight: 600 }}>
                      {formatDateFull(viewDate.toISOString())}
                    </div>
                    <div style={{ position: "relative", minHeight: 672 }}>
                      {filteredShifts.map((shift) => {
                        const startH = new Date(shift.starts_at).getHours() + new Date(shift.starts_at).getMinutes() / 60;
                        const endH = new Date(shift.ends_at).getHours() + new Date(shift.ends_at).getMinutes() / 60;
                        // Clamp to 6 PM (18) to 6 AM (30)
                        const clampedStart = Math.max(startH, 18);
                        const clampedEnd = Math.min(endH >= 18 ? endH : endH + 24, 30);
                        const top = ((clampedStart - 18) / 12) * 672;
                        const height = Math.max(((clampedEnd - clampedStart) / 12) * 672, 24);
                        const staffName = shift.staff_profiles?.profile?.full_name || staffMap.get(shift.staff_id)?.full_name || "?";

                        return (
                          <div
                            key={shift.id}
                            draggable
                            onDragStart={(e) => onDragStart(e, shift)}
                            onDragOver={onDragOver}
                            onDrop={(e) => onDrop(e, shift)}
                            onClick={() => setEditShift(shift)}
                            style={{
                              position: "absolute",
                              top,
                              left: 4,
                              right: 4,
                              height,
                              background: `${getStatusColor(shift.status)}18`,
                              border: `1px solid ${getStatusColor(shift.status)}44`,
                              borderLeft: `3px solid ${getStatusColor(shift.status)}`,
                              borderRadius: 4,
                              padding: "2px 6px",
                              cursor: "grab",
                              overflow: "hidden",
                              fontSize: 10,
                              zIndex: 10,
                            }}
                          >
                            <p style={{ fontWeight: 600, color: "var(--text)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                              {staffName}
                            </p>
                            <p style={{ color: "var(--muted)", fontSize: 9 }}>
                              {formatTime(shift.starts_at)} – {formatTime(shift.ends_at)}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Week View */}
            {viewMode === "week" && (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: `repeat(7, 1fr)`,
                  gap: 8,
                }}
              >
                {(() => {
                  const r = getWeekRange(viewDate);
                  const days: Date[] = [];
                  for (let i = 0; i < 7; i++) {
                    const d = new Date(r.start);
                    d.setDate(d.getDate() + i);
                    days.push(d);
                  }
                  return days.map((day) => {
                    const dayStr = toISODate(day);
                    const dayShifts = filteredShifts.filter((s) => {
                      const sDate = toISODate(new Date(s.starts_at));
                      return sDate === dayStr;
                    });

                    return (
                      <div key={dayStr} className="card" style={{ minHeight: 300 }}>
                        <div
                          style={{
                            padding: "10px 12px",
                            borderBottom: "1px solid var(--line)",
                            background: day.toDateString() === new Date().toDateString() ? "rgba(212,169,77,0.08)" : "transparent",
                          }}
                        >
                          <p style={{ fontSize: 11, fontWeight: 600, color: "var(--text)" }}>
                            {day.toLocaleDateString("en-US", { weekday: "short" })}
                          </p>
                          <p style={{ fontSize: 10, color: day.toDateString() === new Date().toDateString() ? "var(--accent)" : "var(--muted)" }}>
                            {day.getDate()} {day.toLocaleDateString("en-US", { month: "short" })}
                          </p>
                        </div>
                        <div style={{ padding: "8px 8px" }}>
                          {dayShifts.length === 0 && (
                            <p style={{ fontSize: 10, color: "var(--muted2)", textAlign: "center", padding: "12px 0" }}>
                              No shifts
                            </p>
                          )}
                          {dayShifts.map((shift) => (
                            <ShiftCard
                              key={shift.id}
                              shift={shift}
                              staffMap={staffMap}
                              onEdit={setEditShift}
                              onDragStart={onDragStart}
                              onDragOver={onDragOver}
                              onDrop={onDrop}
                            />
                          ))}
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            )}

            {/* Month View */}
            {viewMode === "month" && (
              <div>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(7, 1fr)",
                    gap: 0,
                    border: "1px solid var(--line)",
                    borderRadius: 8,
                    overflow: "hidden",
                  }}
                >
                  {/* Day headers */}
                  {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                    <div
                      key={day}
                      style={{
                        padding: "8px 10px",
                        background: "var(--panel)",
                        borderBottom: "1px solid var(--line)",
                        borderRight: "1px solid var(--line)",
                        fontSize: 10,
                        fontWeight: 600,
                        color: "var(--muted2)",
                        textAlign: "center",
                      }}
                    >
                      {day}
                    </div>
                  ))}

                  {/* Day cells */}
                  {(() => {
                    const grid = dayGrid(viewDate.getFullYear(), viewDate.getMonth());
                    const today = new Date();
                    const todayStr = toISODate(today);

                    return grid.flatMap((week, wi) =>
                      week.map((day, di) => {
                        if (day === null) {
                          return (
                            <div
                              key={`empty-${wi}-${di}`}
                              style={{
                                minHeight: 120,
                                background: "rgba(0,0,0,0.2)",
                                borderBottom: "1px solid var(--line)",
                                borderRight: "1px solid var(--line)",
                              }}
                            />
                          );
                        }

                        const date = new Date(viewDate.getFullYear(), viewDate.getMonth(), day);
                        const dateStr = toISODate(date);
                        const isToday = dateStr === todayStr;
                        const dayShifts = filteredShifts.filter((s) => toISODate(new Date(s.starts_at)) === dateStr);

                        return (
                          <div
                            key={dateStr}
                            style={{
                              minHeight: 120,
                              padding: 6,
                              borderBottom: "1px solid var(--line)",
                              borderRight: "1px solid var(--line)",
                              background: isToday ? "rgba(212,169,77,0.06)" : "transparent",
                              cursor: "pointer",
                            }}
                            onClick={() => {
                              setViewDate(date);
                              setViewMode("day");
                            }}
                          >
                            <p
                              style={{
                                fontSize: 11,
                                fontWeight: isToday ? 700 : 500,
                                color: isToday ? "var(--accent)" : "var(--muted)",
                                marginBottom: 4,
                              }}
                            >
                              {day}
                            </p>
                            {dayShifts.slice(0, 3).map((s) => (
                              <div
                                key={s.id}
                                style={{
                                  fontSize: 9,
                                  padding: "1px 4px",
                                  borderRadius: 2,
                                  background: `${getStatusColor(s.status)}18`,
                                  color: getStatusColor(s.status),
                                  marginBottom: 2,
                                  whiteSpace: "nowrap",
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                }}
                              >
                                {s.staff_profiles?.profile?.full_name?.split(" ")[0] || "—"}
                                {" "}
                                {formatTime(s.starts_at)}
                              </div>
                            ))}
                            {dayShifts.length > 3 && (
                              <p style={{ fontSize: 9, color: "var(--muted2)" }}>
                                +{dayShifts.length - 3} more
                              </p>
                            )}
                          </div>
                        );
                      })
                    );
                  })()}
                </div>
              </div>
            )}

            {/* Stats row */}
            <div className="metric-grid" style={{ marginTop: 20 }}>
              <div className="metric-card">
                <p className="metric-card-label">Shifts</p>
                <p className="metric-card-value" style={{ color: "var(--blue)" }}>
                  {filteredShifts.length}
                </p>
                <p className="metric-card-sub">In current view</p>
              </div>
              <div className="metric-card">
                <p className="metric-card-label">Staff Working</p>
                <p className="metric-card-value" style={{ color: "var(--green)" }}>
                  {new Set(filteredShifts.map((s) => s.staff_id)).size}
                </p>
                <p className="metric-card-sub">Unique staff assigned</p>
              </div>
              <div className="metric-card">
                <p className="metric-card-label">Conflicts</p>
                <p className="metric-card-value" style={{ color: currentConflicts.length > 0 ? "var(--amber)" : "var(--green)" }}>
                  {currentConflicts.length}
                </p>
                <p className="metric-card-sub">{currentConflicts.length > 0 ? "Need resolution" : "All clear"}</p>
              </div>
              <div className="metric-card">
                <p className="metric-card-label">Sections</p>
                <p className="metric-card-value" style={{ color: "var(--purple)" }}>
                  {new Set(filteredShifts.map((s) => s.section || "Unassigned")).size}
                </p>
                <p className="metric-card-sub">
                  {understaffedSections.length > 0
                    ? `${understaffedSections.length} understaffed`
                    : "Fully staffed"}
                </p>
              </div>
            </div>
          </>
        )}
      </div>

      {/* ── Create Shift Modal ── */}
      <CreateShiftModal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSave={handleCreateShift}
        staffList={staffList}
      />

      {/* ── Edit Shift Modal ── */}
      <EditShiftModal
        open={!!editShift}
        onClose={() => setEditShift(null)}
        onSave={handleUpdateShift}
        onDelete={handleDeleteShift}
        shift={editShift}
      />
    </section>
  );
}