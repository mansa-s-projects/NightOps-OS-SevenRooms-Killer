"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useParams } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { AttendanceRepository } from "@/lib/repositories/attendance";
import { CommandHeader } from "@/components/layout/CommandHeader";

// ──────────────────────────────────────────────────
// Types
// ──────────────────────────────────────────────────
interface AttendanceRecord {
  id: string;
  shift_id: string;
  checked_in_at: string | null;
  checked_out_at: string | null;
  method: string | null;
  late_minutes: number | null;
  evidence: any;
  shift: {
    id: string;
    staff_id: string;
    starts_at: string;
    ends_at: string;
    section: string | null;
    status: string | null;
    staff_profiles: {
      id: string;
      employee_code: string | null;
      department?: string | null;
      profile: {
        full_name: string | null;
        phone: string | null;
      } | null;
    } | null;
  } | null;
}

interface ShiftOption {
  id: string;
  staff_id: string;
  starts_at: string;
  ends_at: string;
  section: string | null;
  staff_name: string;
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

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return "—";
  }
}

function todayStr(): string {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}

function getStatus(record: AttendanceRecord): {
  label: string;
  className: string;
} {
  if (record.checked_in_at && !record.checked_out_at) {
    if (record.late_minutes && record.late_minutes > 5) {
      return { label: "Late", className: "badge-amber" };
    }
    return { label: "Checked In", className: "badge-green" };
  }
  if (record.checked_in_at && record.checked_out_at) {
    return { label: "Completed", className: "badge-gray" };
  }
  if (!record.checked_in_at) {
    if (record.late_minutes && record.late_minutes > 30) {
      return { label: "Absent", className: "badge-red" };
    }
    return { label: "Pending", className: "badge-gray" };
  }
  return { label: "Unknown", className: "badge-gray" };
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
// Drawer component
// ──────────────────────────────────────────────────
function AttendanceDrawer({
  record,
  onClose,
  onCheckOut,
}: {
  record: AttendanceRecord | null;
  onClose: () => void;
  onCheckOut: (id: string) => Promise<void>;
}) {
  if (!record) return null;

  const status = getStatus(record);
  const staffName =
    record.shift?.staff_profiles?.profile?.full_name || "Unknown";
  const department = (record.shift?.staff_profiles as any)?.department || "—";

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-content"
        style={{ maxWidth: "560px" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2>{staffName}</h2>
          <button className="modal-close" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="modal-body">
          <div className="flex items-center gap-3 mb-2">
            <span className={`badge ${status.className}`}>
              <span className="badge-dot" />
              {status.label}
            </span>
            <span className="tiny-text">{department}</span>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "16px",
            }}
          >
            <div>
              <span className="form-label">Checked In</span>
              <p className="text-sm text-white">
                {formatTime(record.checked_in_at)}
              </p>
              <span className="tiny-text">
                {formatDate(record.checked_in_at)}
              </span>
            </div>
            <div>
              <span className="form-label">Checked Out</span>
              <p className="text-sm text-white">
                {formatTime(record.checked_out_at)}
              </p>
              <span className="tiny-text">
                {formatDate(record.checked_out_at)}
              </span>
            </div>
            <div>
              <span className="form-label">Shift Start</span>
              <p className="text-sm text-white">
                {formatTime(record.shift?.starts_at || null)}
              </p>
            </div>
            <div>
              <span className="form-label">Shift End</span>
              <p className="text-sm text-white">
                {formatTime(record.shift?.ends_at || null)}
              </p>
            </div>
            <div>
              <span className="form-label">Late Minutes</span>
              <p
                className={`text-sm font-mono ${
                  record.late_minutes ? "text-red-400" : "text-white"
                }`}
              >
                {record.late_minutes ?? "—"}
              </p>
            </div>
            <div>
              <span className="form-label">Method</span>
              <p className="text-sm text-white">
                {record.method || "—"}
              </p>
            </div>
          </div>

          {record.shift?.section && (
            <div>
              <span className="form-label">Section / Zone</span>
              <p className="text-sm text-white">{record.shift.section}</p>
            </div>
          )}
        </div>

        <div className="modal-footer">
          {record.checked_in_at && !record.checked_out_at && (
            <button
              className="btn btn-primary btn-sm"
              onClick={() => onCheckOut(record.id)}
            >
              Check Out
            </button>
          )}
          <button className="btn btn-secondary btn-sm" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────
// Add Attendance Modal
// ──────────────────────────────────────────────────
function AddAttendanceModal({
  open,
  onClose,
  onSave,
  shifts,
  venueId,
  organizationId,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (data: {
    shiftId: string;
    method: string;
    checkedInAt: string;
    lateMinutes: number;
  }) => Promise<void>;
  shifts: ShiftOption[];
  venueId: string;
  organizationId: string;
}) {
  const [shiftId, setShiftId] = useState("");
  const [method, setMethod] = useState("manual");
  const [checkedInAt, setCheckedInAt] = useState(
    new Date().toISOString().slice(0, 16)
  );
  const [lateMinutes, setLateMinutes] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSave = async () => {
    if (!shiftId) {
      setError("Please select a shift");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await onSave({ shiftId, method, checkedInAt, lateMinutes });
      setShiftId("");
      setMethod("manual");
      setCheckedInAt(new Date().toISOString().slice(0, 16));
      setLateMinutes(0);
      onClose();
    } catch (e: any) {
      setError(e?.message || "Failed to save attendance record");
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
          <h2>Add Attendance Record</h2>
          <button className="modal-close" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="modal-body">
          {error && <p className="form-error">{error}</p>}

          <div>
            <label className="form-label">Shift</label>
            <select
              className="form-select"
              value={shiftId}
              onChange={(e) => setShiftId(e.target.value)}
            >
              <option value="">Select a shift...</option>
              {shifts.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.staff_name} — {formatTime(s.starts_at)} -{" "}
                  {formatTime(s.ends_at)}
                  {s.section ? ` (${s.section})` : ""}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="form-label">Check-in Time</label>
            <input
              type="datetime-local"
              className="form-input"
              value={checkedInAt}
              onChange={(e) => setCheckedInAt(e.target.value)}
            />
          </div>

          <div>
            <label className="form-label">Method</label>
            <select
              className="form-select"
              value={method}
              onChange={(e) => setMethod(e.target.value)}
            >
              <option value="manual">Manual</option>
              <option value="kiosk">Kiosk</option>
              <option value="biometric">Biometric</option>
              <option value="mobile">Mobile App</option>
            </select>
          </div>

          <div>
            <label className="form-label">Late Minutes</label>
            <input
              type="number"
              className="form-input"
              min={0}
              value={lateMinutes}
              onChange={(e) => setLateMinutes(Number(e.target.value))}
            />
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn btn-secondary btn-sm" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn btn-primary btn-sm"
            disabled={saving}
            onClick={handleSave}
          >
            {saving ? "Saving..." : "Save Record"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────
// Main Page Component
// ──────────────────────────────────────────────────
export default function AttendancePage() {
  const params = useParams();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";

  // ── State ──
  const [venueId, setVenueId] = useState("");
  const [organizationId, setOrganizationId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");

  // Attendance records
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);

  // Filters
  const [dateFrom, setDateFrom] = useState(todayStr());
  const [dateTo, setDateTo] = useState(todayStr());
  const [departmentFilter, setDepartmentFilter] = useState("all");

  // Departments (derived from data)
  const [departments, setDepartments] = useState<string[]>([]);

  // Shifts for add modal
  const [shifts, setShifts] = useState<ShiftOption[]>([]);

  // Modals / Drawer
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<AttendanceRecord | null>(
    null
  );
  const [checkingOut, setCheckingOut] = useState<string | null>(null);

  // Cancellation guard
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
        setOrganizationId(venue.organization_id);
      } catch (e) {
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

  // ── Load attendance data ──
  const loadAttendance = useCallback(async () => {
    if (!organizationId) return;
    try {
      setLoading(true);
      setError("");
      const data = await AttendanceRepository.list(supabase, {
        organizationId,
        venueId: venueId || undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
      });
      if (!cancelledRef.current) {
        setAttendance(data || []);
      }
    } catch (err: any) {
      console.error("Failed to load attendance:", err);
      if (!cancelledRef.current) {
        setError("Failed to load attendance records");
      }
    } finally {
      if (!cancelledRef.current) {
        setLoading(false);
      }
    }
  }, [supabase, organizationId, venueId, dateFrom, dateTo]);

  useEffect(() => {
    if (organizationId) {
      loadAttendance();
    }
  }, [organizationId, loadAttendance]);

  // ── Load shifts for the add modal ──
  useEffect(() => {
    if (!organizationId || !venueId) return;
    let cancelled = false;

    (async () => {
      try {
        const { data } = await (supabase as any)
          .from("shifts")
          .select(
            `
            id,
            staff_id,
            starts_at,
            ends_at,
            section,
            staff_profiles:staff_id (
              id,
              profile:profile_id (full_name)
            )
          `
          )
          .eq("organization_id", organizationId)
          .eq("venue_id", venueId)
          .gte("starts_at", `${dateFrom || todayStr()}T00:00:00`)
          .lte("starts_at", `${dateTo || todayStr()}T23:59:59`)
          .order("starts_at", { ascending: true });

        if (!cancelled && data) {
          setShifts(
            data.map((s: any) => ({
              id: s.id,
              staff_id: s.staff_id,
              starts_at: s.starts_at,
              ends_at: s.ends_at,
              section: s.section,
              staff_name:
                s.staff_profiles?.profile?.full_name || "Unknown",
            }))
          );
        }
      } catch {
        // shifts table may not exist
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [supabase, organizationId, venueId, dateFrom, dateTo]);

  // ── Derive departments from data ──
  useEffect(() => {
    const depts = new Set<string>();
    attendance.forEach((a) => {
      const dept = (a.shift?.staff_profiles as any)?.department;
      if (dept) depts.add(dept);
    });
    if (depts.size > 0) {
      setDepartments(Array.from(depts).sort());
    }
  }, [attendance]);

  // ── Filtered data ──
  const filteredAttendance = useMemo(() => {
    let result = attendance;

    // Department filter
    if (departmentFilter !== "all") {
      result = result.filter(
        (a) =>
          (a.shift?.staff_profiles as any)?.department === departmentFilter
      );
    }

    // Search query
    if (query) {
      const q = query.toLowerCase();
      result = result.filter((a) => {
        const name =
          a.shift?.staff_profiles?.profile?.full_name || "";
        return name.toLowerCase().includes(q);
      });
    }

    return result;
  }, [attendance, departmentFilter, query]);

  // ── Summary stats ──
  const stats = useMemo(() => {
    const checkedIn = attendance.filter(
      (a) => a.checked_in_at && !a.checked_out_at && (!a.late_minutes || a.late_minutes <= 5)
    ).length;
    const late = attendance.filter(
      (a) => a.checked_in_at && a.late_minutes && a.late_minutes > 5
    ).length;
    const absent = attendance.filter(
      (a) =>
        !a.checked_in_at &&
        a.late_minutes &&
        a.late_minutes > 30
    ).length;
    const onBreak = attendance.filter(
      (a) => a.checked_in_at && !a.checked_out_at
    ).length; // checked in but not out = currently on shift
    const overtime = attendance.filter((a) => {
      if (!a.checked_in_at || !a.shift?.ends_at) return false;
      const shiftEnd = new Date(a.shift.ends_at).getTime();
      const now = Date.now();
      return a.checked_in_at && !a.checked_out_at && now > shiftEnd + 3600000;
    }).length;
    const total = attendance.length;

    return { total, checkedIn, late, absent, onBreak, overtime };
  }, [attendance]);

  // ── Actions ──
  const handleCheckIn = async (shiftId: string) => {
    try {
      await AttendanceRepository.checkIn(supabase, shiftId, "manual");
      await loadAttendance();
    } catch (e: any) {
      setError(e?.message || "Failed to check in");
    }
  };

  const handleCheckOut = async (attendanceId: string) => {
    setCheckingOut(attendanceId);
    try {
      await AttendanceRepository.checkOut(supabase, attendanceId);
      await loadAttendance();
      setSelectedRecord(null);
    } catch (e: any) {
      setError(e?.message || "Failed to check out");
    } finally {
      setCheckingOut(null);
    }
  };

  const handleAddRecord = async (data: {
    shiftId: string;
    method: string;
    checkedInAt: string;
    lateMinutes: number;
  }) => {
    try {
      // Insert a manual attendance record
      const { error: insertError } = await (supabase as any)
        .from("attendance")
        .insert([
          {
            shift_id: data.shiftId,
            checked_in_at: new Date(data.checkedInAt).toISOString(),
            method: data.method,
            late_minutes: data.lateMinutes,
          },
        ])
        .select()
        .single();

      if (insertError) throw insertError;
      await loadAttendance();
    } catch (e: any) {
      throw e;
    }
  };

  const handleRetry = () => {
    setError("");
    setLoading(true);
    loadAttendance();
  };

  // ── Render: Loading ──
  if (loading && attendance.length === 0) {
    return (
      <section className="workspace">
        <CommandHeader
          title="Attendance Tracking"
          subtitle="STAFF · ATTENDANCE COMMAND CENTER"
        />
        <div className="page-scroll">
          {/* Metric card skeletons */}
          <div className="metric-grid">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="metric-card">
                <div className="skeleton-line" style={{ width: "60%", marginBottom: 8 }} />
                <div className="skeleton-block" style={{ width: "40%" }} />
              </div>
            ))}
          </div>
          {/* Filter bar skeleton */}
          <div className="filter-bar">
            <div className="skeleton-block" style={{ width: 180 }} />
            <div className="skeleton-block" style={{ width: 180 }} />
            <div className="skeleton-block" style={{ width: 120 }} />
          </div>
          {/* Table skeleton */}
          <div className="data-table-wrap">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                style={{
                  padding: "12px 16px",
                  borderBottom: "1px solid rgba(255,255,255,0.04)",
                }}
              >
                <div className="skeleton-line" style={{ width: `${70 + Math.random() * 30}%` }} />
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  // ── Render: Error ──
  if (error && attendance.length === 0) {
    return (
      <section className="workspace">
        <CommandHeader
          title="Attendance Tracking"
          subtitle="STAFF · ATTENDANCE COMMAND CENTER"
        />
        <div className="page-scroll">
          <div className="error-state">
            <svg
              width="36"
              height="36"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#ef4444"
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

  // ── Render: Empty ──
  const isEmpty = !loading && attendance.length === 0;

  // ── Render: Main ──
  return (
    <section className="workspace">
      <CommandHeader
        title="Attendance Tracking"
        subtitle="STAFF · ATTENDANCE COMMAND CENTER"
        query={query}
        onQueryChange={setQuery}
        actions={
          <button
            className="btn btn-primary btn-sm"
            onClick={() => setShowAddModal(true)}
          >
            ＋ Add Record
          </button>
        }
      />

      <div className="page-scroll">
        {/* ── Summary Cards ── */}
        <div className="metric-grid">
          <div className="metric-card">
            <span className="metric-card-label">Total Records</span>
            <p className="metric-card-value" style={{ color: "#d4a94d" }}>
              {stats.total}
            </p>
          </div>
          <div className="metric-card">
            <span className="metric-card-label">Checked In</span>
            <p className="metric-card-value" style={{ color: "#57c98a" }}>
              {stats.checkedIn}
            </p>
          </div>
          <div className="metric-card">
            <span className="metric-card-label">Late</span>
            <p className="metric-card-value" style={{ color: "#f59e0b" }}>
              {stats.late}
            </p>
          </div>
          <div className="metric-card">
            <span className="metric-card-label">Absent</span>
            <p className="metric-card-value" style={{ color: "#ef4444" }}>
              {stats.absent}
            </p>
          </div>
          <div className="metric-card">
            <span className="metric-card-label">On Shift</span>
            <p className="metric-card-value" style={{ color: "#3b82f6" }}>
              {stats.onBreak}
            </p>
          </div>
          <div className="metric-card">
            <span className="metric-card-label">Overtime</span>
            <p className="metric-card-value" style={{ color: "#8b5cf6" }}>
              {stats.overtime}
            </p>
          </div>
        </div>

        {/* ── Filter Bar ── */}
        <div className="filter-bar">
          <div>
            <label className="form-label" style={{ marginBottom: 4 }}>
              From
            </label>
            <input
              type="date"
              className="form-input"
              style={{ width: 160 }}
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
          </div>
          <div>
            <label className="form-label" style={{ marginBottom: 4 }}>
              To
            </label>
            <input
              type="date"
              className="form-input"
              style={{ width: 160 }}
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
          </div>
          <div style={{ marginLeft: 8 }}>
            <label className="form-label" style={{ marginBottom: 4 }}>
              Department
            </label>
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
          </div>
        </div>

        {/* ── Inline error banner (non-blocking) ── */}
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
              style={{ color: "#ef4444", marginLeft: "auto" }}
            >
              Retry
            </button>
          </div>
        )}

        {/* ── Empty State ── */}
        {isEmpty && (
          <div className="empty-state">
            <div className="empty-state-icon">📋</div>
            <h3 className="empty-state-title">No Attendance Records</h3>
            <p className="empty-state-desc">
              No attendance records found for the selected date range and
              filters. Add a record manually, create a shift for a staff
              member, or import attendance data.
            </p>
            <div className="empty-state-actions">
              <button
                className="btn btn-primary btn-sm"
                onClick={() => setShowAddModal(true)}
              >
                Add Record
              </button>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() =>
                  window.open(
                    `/v/${venueSlug}/staff/schedule`,
                    "_self"
                  )
                }
              >
                Create Shift
              </button>
              <button className="btn btn-ghost btn-sm" disabled>
                Import
              </button>
            </div>
          </div>
        )}

        {/* ── Data Table ── */}
        {!isEmpty && (
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Staff Name</th>
                  <th>Department</th>
                  <th>Shift Time</th>
                  <th>Checked In</th>
                  <th>Checked Out</th>
                  <th>Late (Min)</th>
                  <th>Status</th>
                  <th style={{ width: 100, textAlign: "center" }}>
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredAttendance.map((record) => {
                  const status = getStatus(record);
                  const staffName =
                    record.shift?.staff_profiles?.profile?.full_name ||
                    "Unknown";
                  const department = (record.shift?.staff_profiles as any)
                    ?.department || "—";
                  const shiftStart = formatTime(
                    record.shift?.starts_at || null
                  );
                  const shiftEnd = formatTime(
                    record.shift?.ends_at || null
                  );

                  return (
                    <tr
                      key={record.id}
                      style={{ cursor: "pointer" }}
                      onClick={() => setSelectedRecord(record)}
                    >
                      <td>
                        <span className="font-semibold text-white">
                          {staffName}
                        </span>
                      </td>
                      <td>
                        <span className="text-gray-300 text-xs">
                          {department}
                        </span>
                      </td>
                      <td>
                        <span className="text-gray-300 text-xs">
                          {shiftStart} — {shiftEnd}
                        </span>
                      </td>
                      <td>
                        <span
                          className={
                            record.checked_in_at
                              ? "text-green-400"
                              : "text-gray-500"
                          }
                        >
                          {formatTime(record.checked_in_at)}
                        </span>
                      </td>
                      <td>
                        <span
                          className={
                            record.checked_out_at
                              ? "text-gray-300"
                              : "text-gray-500"
                          }
                        >
                          {formatTime(record.checked_out_at)}
                        </span>
                      </td>
                      <td>
                        {record.late_minutes ? (
                          <span className="text-red-400 font-mono">
                            {record.late_minutes}
                          </span>
                        ) : (
                          <span className="text-gray-500">—</span>
                        )}
                      </td>
                      <td>
                        <span className={`badge ${status.className}`}>
                          <span className="badge-dot" />
                          {status.label}
                        </span>
                      </td>
                      <td style={{ textAlign: "center" }}>
                        {record.checked_in_at && !record.checked_out_at ? (
                          <button
                            className="btn btn-ghost btn-sm"
                            disabled={checkingOut === record.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCheckOut(record.id);
                            }}
                            style={{ color: "#f59e0b" }}
                          >
                            {checkingOut === record.id
                              ? "..."
                              : "Check Out"}
                          </button>
                        ) : !record.checked_in_at ? (
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCheckIn(record.shift_id);
                            }}
                            style={{ color: "#57c98a" }}
                          >
                            Check In
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Add Attendance Modal ── */}
      <AddAttendanceModal
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSave={handleAddRecord}
        shifts={shifts}
        venueId={venueId}
        organizationId={organizationId}
      />

      {/* ── Attendance Detail Drawer ── */}
      <AttendanceDrawer
        record={selectedRecord}
        onClose={() => setSelectedRecord(null)}
        onCheckOut={handleCheckOut}
      />
    </section>
  );
}