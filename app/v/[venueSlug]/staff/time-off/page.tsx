"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useParams } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { CommandHeader } from "@/components/layout/CommandHeader";

// ──────────────────────────────────────────────────
// Types
// ──────────────────────────────────────────────────

interface TimeOffRequest {
  id: string;
  staff_id: string;
  org_id: string;
  starts_at: string;
  ends_at: string;
  leave_type: string;
  status: "pending" | "approved" | "declined" | "cancelled";
  reason: string | null;
  is_half_day: boolean;
  half_day_period: "morning" | "afternoon" | null;
  created_at: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
}

interface StaffProfile {
  id: string;
  full_name: string;
  department: string | null;
  org_id: string;
}

// ──────────────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────────────

function formatDateShort(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  } catch {
    return "—";
  }
}

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function daysBetween(start: string, end: string): number {
  const s = new Date(start);
  const e = new Date(end);
  return Math.max(1, Math.ceil((e.getTime() - s.getTime()) / 86400000) + 1);
}

function statusBadge(status: string) {
  const map: Record<string, { cls: string; label: string }> = {
    pending: { cls: "badge-amber", label: "Pending" },
    approved: { cls: "badge-green", label: "Approved" },
    declined: { cls: "badge-red", label: "Declined" },
    cancelled: { cls: "badge-gray", label: "Cancelled" },
  };
  const m = map[status] ?? { cls: "badge-gray", label: status };
  return (
    <span className={`badge ${m.cls}`}>
      <span className="badge-dot" />
      {m.label}
    </span>
  );
}

// ──────────────────────────────────────────────────
// Mini Calendar View
// ──────────────────────────────────────────────────

function CalendarView({
  requests,
  staff,
  currentMonth,
  onPrevMonth,
  onNextMonth,
}: {
  requests: TimeOffRequest[];
  staff: StaffProfile[];
  currentMonth: Date;
  onPrevMonth: () => void;
  onNextMonth: () => void;
}) {
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const today = todayStr();

  const days: { date: string; day: number; isToday: boolean; events: TimeOffRequest[] }[] = [];

  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const isToday = dateStr === today;
    const events = requests.filter((r) => {
      if (r.status !== "approved" && r.status !== "pending") return false;
      return dateStr >= r.starts_at.slice(0, 10) && dateStr <= r.ends_at.slice(0, 10);
    });
    days.push({ date: dateStr, day: d, isToday, events });
  }

  const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  return (
    <div style={{ background: "var(--panel)", border: "1px solid var(--line)", borderRadius: "8px", padding: "20px" }}>
      {/* Month navigation */}
      <div className="flex items-center justify-between mb-4">
        <button
          className="btn btn-ghost btn-sm"
          onClick={onPrevMonth}
        >
          ←
        </button>
        <span style={{ fontWeight: 600, fontSize: "15px", color: "var(--text)" }}>
          {currentMonth.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
        </span>
        <button
          className="btn btn-ghost btn-sm"
          onClick={onNextMonth}
        >
          →
        </button>
      </div>

      {/* Weekday headers */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(7, 1fr)",
          gap: "2px",
          marginBottom: "4px",
        }}
      >
        {weekDays.map((wd) => (
          <div
            key={wd}
            className="tiny-text"
            style={{
              textAlign: "center",
              padding: "6px 0",
              fontWeight: 600,
            }}
          >
            {wd}
          </div>
        ))}
      </div>

      {/* Day cells */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(7, 1fr)",
          gap: "2px",
        }}
      >
        {/* Empty cells for days before month start */}
        {Array.from({ length: firstDayOfWeek }).map((_, i) => (
          <div key={`empty-${i}`} style={{ minHeight: "60px" }} />
        ))}

        {days.map((day) => (
          <div
            key={day.date}
            style={{
              minHeight: "60px",
              background: day.isToday ? "rgba(212,169,77,0.08)" : "rgba(255,255,255,0.02)",
              borderRadius: "4px",
              padding: "4px",
              border: day.isToday ? "1px solid rgba(212,169,77,0.3)" : "1px solid transparent",
              position: "relative",
            }}
          >
            <span
              className="tiny-text"
              style={{
                fontWeight: day.isToday ? 700 : 500,
                color: day.isToday ? "var(--accent)" : "var(--muted)",
              }}
            >
              {day.day}
            </span>
            <div style={{ marginTop: "2px", display: "flex", flexDirection: "column", gap: "1px" }}>
              {day.events.slice(0, 2).map((ev) => {
                const s = staff.find((sp) => sp.id === ev.staff_id);
                const color = ev.status === "approved" ? "var(--green)" : "var(--amber)";
                return (
                  <div
                    key={ev.id}
                    title={`${s?.full_name || "Unknown"} — ${ev.leave_type}`}
                    style={{
                      fontSize: "7px",
                      padding: "1px 3px",
                      borderRadius: "2px",
                      background: `${color}20`,
                      color,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {s?.full_name?.split(" ")[0] || "?"}
                  </div>
                );
              })}
              {day.events.length > 2 && (
                <span style={{ fontSize: "7px", color: "var(--muted2)" }}>
                  +{day.events.length - 2} more
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────
// Request Time Off Modal
// ──────────────────────────────────────────────────

function RequestTimeOffModal({
  open,
  onClose,
  onSave,
  staff,
  existingRequests,
  preSelectedStaffId,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (data: {
    staffId: string;
    startsAt: string;
    endsAt: string;
    leaveType: string;
    reason: string;
    isHalfDay: boolean;
    halfDayPeriod: "morning" | "afternoon" | null;
  }) => Promise<void>;
  staff: StaffProfile[];
  existingRequests: TimeOffRequest[];
  preSelectedStaffId?: string;
}) {
  const [staffId, setStaffId] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [leaveType, setLeaveType] = useState("vacation");
  const [reason, setReason] = useState("");
  const [isHalfDay, setIsHalfDay] = useState(false);
  const [halfDayPeriod, setHalfDayPeriod] = useState<"morning" | "afternoon">("morning");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Derive conflicts reactively from current form state
  const conflicts = useMemo(() => {
    if (!staffId || !startsAt || !endsAt) return [];
    const staffRequests = existingRequests.filter((r) => r.staff_id === staffId);
    return staffRequests.filter((r) => {
      if (r.status !== "approved" && r.status !== "pending") return false;
      const s = new Date(startsAt).getTime();
      const e = new Date(endsAt).getTime();
      const rs = new Date(r.starts_at).getTime();
      const re = new Date(r.ends_at).getTime();
      return s <= re && e >= rs;
    });
  }, [staffId, startsAt, endsAt, existingRequests]);

  const handleSave = async () => {
    if (!staffId) {
      setError("Please select a staff member");
      return;
    }
    if (!startsAt) {
      setError("Start date is required");
      return;
    }
    if (!endsAt) {
      setError("End date is required");
      return;
    }
    if (new Date(endsAt) < new Date(startsAt)) {
      setError("End date must be on or after start date");
      return;
    }
    if (conflicts.length > 0) {
      setError("Date conflict detected with existing time-off request. Please choose different dates.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      await onSave({ staffId, startsAt, endsAt, leaveType, reason, isHalfDay, halfDayPeriod: isHalfDay ? halfDayPeriod : null });
      onClose();
    } catch (e: any) {
      setError(e?.message || "Failed to create time-off request");
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Request Time Off</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body">
          {error && <p className="form-error">{error}</p>}

          {/* Staff selector */}
          <div>
            <label className="form-label">Staff Member</label>
            <select
              className="form-select"
              value={staffId}
              onChange={(e) => setStaffId(e.target.value)}
            >
              <option value="">Select staff member...</option>
              {staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.full_name}{s.department ? ` — ${s.department}` : ""}
                </option>
              ))}
            </select>
          </div>

          {/* Date range */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            <div>
              <label className="form-label">Start Date</label>
              <input
                type="date"
                className="form-input"
                value={startsAt}
                onChange={(e) => {
                  setStartsAt(e.target.value);
                  if (e.target.value > endsAt) setEndsAt(e.target.value);
                }}
              />
            </div>
            <div>
              <label className="form-label">End Date</label>
              <input
                type="date"
                className="form-input"
                value={endsAt}
                min={startsAt}
                onChange={(e) => setEndsAt(e.target.value)}
              />
            </div>
          </div>

          {/* Leave type */}
          <div>
            <label className="form-label">Leave Type</label>
            <select
              className="form-select"
              value={leaveType}
              onChange={(e) => setLeaveType(e.target.value)}
            >
              <option value="vacation">Vacation / Annual Leave</option>
              <option value="sick">Sick Leave</option>
              <option value="personal">Personal Leave</option>
              <option value="bereavement">Bereavement Leave</option>
              <option value="maternity">Maternity Leave</option>
              <option value="paternity">Paternity Leave</option>
              <option value="unpaid">Unpaid Leave</option>
              <option value="other">Other</option>
            </select>
          </div>

          {/* Half-day support */}
          <div>
            <label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={isHalfDay}
                onChange={(e) => setIsHalfDay(e.target.checked)}
                style={{ accentColor: "var(--accent)" }}
              />
              <span className="form-label" style={{ margin: 0, cursor: "pointer" }}>Half Day</span>
            </label>
            {isHalfDay && (
              <div style={{ display: "flex", gap: "12px", marginTop: "8px" }}>
                <label style={{ display: "flex", alignItems: "center", gap: "6px", cursor: "pointer" }}>
                  <input
                    type="radio"
                    name="halfDayPeriod"
                    checked={halfDayPeriod === "morning"}
                    onChange={() => setHalfDayPeriod("morning")}
                    style={{ accentColor: "var(--accent)" }}
                  />
                  <span className="tiny-text">Morning</span>
                </label>
                <label style={{ display: "flex", alignItems: "center", gap: "6px", cursor: "pointer" }}>
                  <input
                    type="radio"
                    name="halfDayPeriod"
                    checked={halfDayPeriod === "afternoon"}
                    onChange={() => setHalfDayPeriod("afternoon")}
                    style={{ accentColor: "var(--accent)" }}
                  />
                  <span className="tiny-text">Afternoon</span>
                </label>
              </div>
            )}
          </div>

          {/* Reason */}
          <div>
            <label className="form-label">Reason (optional)</label>
            <textarea
              className="form-input"
              style={{ minHeight: "60px", resize: "vertical" }}
              placeholder="Provide a reason for the time-off request..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>

          {/* Conflict warning */}
          {conflicts.length > 0 && (
            <div
              style={{
                padding: "10px 14px",
                background: "rgba(239, 68, 68, 0.1)",
                border: "1px solid rgba(239, 68, 68, 0.3)",
                borderRadius: "6px",
                color: "var(--red)",
                fontSize: "12px",
              }}
            >
              <strong>⚠ Date conflict detected</strong>
              <p style={{ marginTop: "4px", color: "var(--text2)" }}>
                This staff member already has{" "}
                {conflicts.length === 1 ? "a request" : `${conflicts.length} requests`}{" "}
                that overlaps with the selected dates.
              </p>
              <ul style={{ margin: "6px 0 0 12px", padding: 0, fontSize: "11px" }}>
                {conflicts.slice(0, 3).map((c) => (
                  <li key={c.id}>
                    {formatDateShort(c.starts_at)} — {formatDateShort(c.ends_at)} ({c.leave_type}, {c.status})
                  </li>
                ))}
              </ul>
            </div>
          )}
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
            {saving ? "Creating..." : "Create Request"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────
// Leave Balance Card
// ──────────────────────────────────────────────────

function LeaveBalanceCard({ requests, staffId }: { requests: TimeOffRequest[]; staffId: string }) {
  const balances = useMemo(() => {
    // Aggregate approved days by leave type
    const typeMap: Record<string, number> = {};
    const approved = requests.filter((r) => r.status === "approved" && r.staff_id === staffId);
    approved.forEach((r) => {
      const days = r.is_half_day ? 0.5 : daysBetween(r.starts_at, r.ends_at);
      typeMap[r.leave_type] = (typeMap[r.leave_type] || 0) + days;
    });

    // Default allocations
    const allocations: Record<string, number> = {
      vacation: 20,
      sick: 10,
      personal: 5,
      bereavement: 5,
    };

    return Object.entries(allocations).map(([type, total]) => ({
      leave_type: type,
      total_days: total,
      used_days: typeMap[type] || 0,
    }));
  }, [requests, staffId]);

  return (
    <div
      style={{
        background: "var(--panel)",
        border: "1px solid var(--line)",
        borderRadius: "8px",
        padding: "16px 20px",
      }}
    >
      <h4 className="label-text" style={{ marginBottom: "12px" }}>
        Leave Balance
      </h4>
      <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
        {balances.map((b) => {
          const pct = b.total_days > 0 ? Math.round((b.used_days / b.total_days) * 100) : 0;
          return (
            <div key={b.leave_type}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                <span className="tiny-text" style={{ textTransform: "capitalize" }}>
                  {b.leave_type}
                </span>
                <span className="tiny-text">
                  {b.used_days} / {b.total_days} days
                </span>
              </div>
              <div
                style={{
                  height: "4px",
                  background: "rgba(255,255,255,0.06)",
                  borderRadius: "2px",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: `${Math.min(pct, 100)}%`,
                    height: "100%",
                    background:
                      pct >= 90
                        ? "var(--red)"
                        : pct >= 75
                          ? "var(--amber)"
                          : "var(--green)",
                    borderRadius: "2px",
                    transition: "width 0.3s",
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────
// Main Page Component
// ──────────────────────────────────────────────────

export default function TimeOffPage() {
  const params = useParams();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";

  // ── State ──
  const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [orgId, setOrgId] = useState<string | null>(null);
      const [venueId, setVenueId] = useState<string>("");
        const [requests, setRequests] = useState<TimeOffRequest[]>([]);
        const [staff, setStaff] = useState<StaffProfile[]>([]);
  const [filter, setFilter] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"calendar" | "list">("list");
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [showModal, setShowModal] = useState(false);
  const [preSelectedStaffId, setPreSelectedStaffId] = useState<string | undefined>(undefined);
  const [query, setQuery] = useState("");
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const cancelledRef = useRef(false);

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
        const { data: venue } = await (supabase as any)
          .from("venues")
          .select("id, organization_id")
          .eq("slug", venueSlug)
          .maybeSingle();

        if (cancelledRef.current) return;

        if (venue) {
                  setOrgId(venue.organization_id);
        } else {
          // API fallback
          try {
            const res = await fetch(`/api/venues?slug=${encodeURIComponent(venueSlug)}`);
            if (res.ok) {
              const body = await res.json();
              const v = body?.venues?.[0] || body?.venue || body?.data;
              if (v) {
                setVenueId(v.id);
                setOrgId(v.organization_id);
              } else {
                setError("Venue not found");
                setLoading(false);
                return;
              }
            } else {
              setError("Venue not found");
              setLoading(false);
              return;
            }
          } catch {
            setError("Venue not found");
            setLoading(false);
            return;
          }
        }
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

  // ── Load data ──
  const loadData = useCallback(async () => {
    if (!orgId) return;
    try {
      setLoading(true);
      setError("");

      const [reqRes, staffRes] = await Promise.all([
        (supabase as any)
          .from("staff_time_off")
          .select("*")
          .eq("org_id", orgId)
          .order("created_at", { ascending: false }),
        (supabase as any)
          .from("staff_profiles")
          .select("id, full_name, department, org_id")
          .eq("org_id", orgId),
      ]);

      if (!cancelledRef.current) {
        setRequests(reqRes.data || []);
        setStaff(staffRes.data || []);
      }
    } catch (err) {
      console.error("Failed to load time-off data:", err);
      if (!cancelledRef.current) {
        setError("Failed to load time-off data");
      }
    } finally {
      if (!cancelledRef.current) {
        setLoading(false);
      }
    }
  }, [orgId, supabase]);

  useEffect(() => {
    if (orgId) {
      loadData();
    }
  }, [orgId, loadData]);

  // ── Derived data ──
  const filteredRequests = useMemo(() => {
    let filtered = requests;
    if (filter === "all") {
      // show all
    } else if (filter === "upcoming") {
      // Approved requests with start date in the future
      filtered = requests.filter(
        (r) => r.status === "approved" && r.starts_at >= todayStr()
      );
    } else {
      filtered = requests.filter((r) => r.status === filter);
    }

    if (query) {
      const q = query.toLowerCase();
      filtered = filtered.filter((r) => {
        const s = staff.find((sp) => sp.id === r.staff_id);
        return (
          s?.full_name?.toLowerCase().includes(q) ||
          r.leave_type?.toLowerCase().includes(q) ||
          r.reason?.toLowerCase().includes(q)
        );
      });
    }

    return filtered;
  }, [requests, filter, query, staff]);

  const summaryCards = useMemo(
    () => [
      {
        label: "Pending",
        value: requests.filter((r) => r.status === "pending").length,
        color: "var(--amber)",
      },
      {
        label: "Approved",
        value: requests.filter((r) => r.status === "approved").length,
        color: "var(--green)",
      },
      {
        label: "Declined",
        value: requests.filter((r) => r.status === "declined").length,
        color: "var(--red)",
      },
      {
        label: "Upcoming",
        value: requests.filter(
          (r) => r.status === "approved" && r.starts_at >= todayStr()
        ).length,
        color: "var(--blue)",
      },
    ],
    [requests]
  );

  // ── Actions ──
  const handleApprove = useCallback(
    async (id: string) => {
      setActionLoading(id);
      try {
        const { error: err } = await (supabase as any)
          .from("staff_time_off")
          .update({ status: "approved", reviewed_at: new Date().toISOString() })
          .eq("id", id);
        if (err) throw err;
        setRequests((prev) =>
          prev.map((r) =>
            r.id === id
              ? { ...r, status: "approved" as const, reviewed_at: new Date().toISOString() }
              : r
          )
        );
      } catch {
        setError("Failed to approve request");
      } finally {
        setActionLoading(null);
      }
    },
    [supabase]
  );

  const handleDecline = useCallback(
    async (id: string) => {
      setActionLoading(id);
      try {
        const { error: err } = await (supabase as any)
          .from("staff_time_off")
          .update({ status: "declined", reviewed_at: new Date().toISOString() })
          .eq("id", id);
        if (err) throw err;
        setRequests((prev) =>
          prev.map((r) =>
            r.id === id
              ? { ...r, status: "declined" as const, reviewed_at: new Date().toISOString() }
              : r
          )
        );
      } catch {
        setError("Failed to decline request");
      } finally {
        setActionLoading(null);
      }
    },
    [supabase]
  );

  const handleSaveRequest = useCallback(
    async (data: {
      staffId: string;
      startsAt: string;
      endsAt: string;
      leaveType: string;
      reason: string;
      isHalfDay: boolean;
      halfDayPeriod: "morning" | "afternoon" | null;
    }) => {
      if (!orgId) return;

      const { error: err } = await (supabase as any).from("staff_time_off").insert({
        staff_id: data.staffId,
        org_id: orgId,
        starts_at: data.startsAt,
        ends_at: data.endsAt,
        leave_type: data.leaveType,
        reason: data.reason || null,
        is_half_day: data.isHalfDay,
        half_day_period: data.halfDayPeriod,
        status: "pending",
      });

      if (err) throw err;

      // Reload data to get the new record
      await loadData();
    },
    [orgId, supabase, loadData]
  );

  const handleOpenModalForEmployee = (staffId?: string) => {
    setPreSelectedStaffId(staffId);
    setShowModal(true);
  };

  // ── Filter chips ──
  const filters = [
    { key: "all", label: "All" },
    { key: "pending", label: "Pending" },
    { key: "approved", label: "Approved" },
    { key: "declined", label: "Declined" },
    { key: "upcoming", label: "Upcoming" },
  ];

  // ── Render ──
  return (
    <section className="workspace">
      <CommandHeader
        title="Time Off"
        subtitle="STAFF · LEAVE & ABSENCE"
        query={query}
        onQueryChange={setQuery}
        onQuickActionClick={() => handleOpenModalForEmployee()}
        actions={
          <button
            className="btn btn-primary btn-sm"
            onClick={() => handleOpenModalForEmployee()}
          >
            ＋ Request Time Off
          </button>
        }
      />

      <div className="page-scroll">
        {loading ? (
          /* ── Loading Skeleton ── */
          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "12px" }}>
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="metric-card"
                  style={{ padding: "18px 20px" }}
                >
                  <div className="skeleton-line" style={{ width: "60%", marginBottom: "10px" }} />
                  <div className="skeleton-block" style={{ width: "40%" }} />
                </div>
              ))}
            </div>
            <div className="skeleton-line" style={{ width: "200px" }} />
            <div className="skeleton-block" style={{ height: "200px" }} />
          </div>
        ) : error ? (
          /* ── Error State ── */
          <div className="error-state">
            <div className="error-state-message">{error}</div>
            <button
              className="btn btn-primary btn-sm"
              onClick={() => {
                setError("");
                setLoading(true);
                setOrgId(null);
                setVenueId("");
                // Re-trigger venue resolution
                window.location.reload();
              }}
            >
              Retry
            </button>
          </div>
        ) : requests.length === 0 && staff.length === 0 ? (
          /* ── Empty State ── */
          <div className="empty-state">
            <div className="empty-state-icon">📅</div>
            <div className="empty-state-title">No Time-Off Requests</div>
            <div className="empty-state-desc">
              There are no time-off requests yet. Create one to get started.
            </div>
            <div className="empty-state-actions">
              <button
                className="btn btn-primary"
                onClick={() => handleOpenModalForEmployee()}
              >
                ＋ Request Time Off
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* ── Summary Cards ── */}
            <div className="metric-grid">
              {summaryCards.map((card) => (
                <div key={card.label} className="metric-card">
                  <div className="metric-card-label">{card.label}</div>
                  <div
                    className="metric-card-value"
                    style={{ color: card.color }}
                  >
                    {card.value}
                  </div>
                </div>
              ))}
            </div>

            {/* ── Tab Bar: Calendar | List ── */}
            <div className="tab-bar">
              <button
                className={`tab-item ${viewMode === "list" ? "active" : ""}`}
                onClick={() => setViewMode("list")}
              >
                📋 List View
              </button>
              <button
                className={`tab-item ${viewMode === "calendar" ? "active" : ""}`}
                onClick={() => setViewMode("calendar")}
              >
                📅 Calendar View
              </button>
            </div>

            {/* ── Calendar View ── */}
            {viewMode === "calendar" && (
              <CalendarView
                requests={requests}
                staff={staff}
                currentMonth={currentMonth}
                onPrevMonth={() =>
                  setCurrentMonth(
                    new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1)
                  )
                }
                onNextMonth={() =>
                  setCurrentMonth(
                    new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1)
                  )
                }
              />
            )}

            {/* ── List View ── */}
            {viewMode === "list" && (
              <>
                {/* Filter Bar */}
                <div className="filter-bar">
                  {filters.map((f) => (
                    <button
                      key={f.key}
                      className={`filter-chip ${filter === f.key ? "active" : ""}`}
                      onClick={() => setFilter(f.key)}
                    >
                      {f.label}
                      {f.key !== "all" && (
                        <span style={{ marginLeft: "4px", opacity: 0.6 }}>
                          (
                          {f.key === "upcoming"
                            ? requests.filter(
                                (r) => r.status === "approved" && r.starts_at >= todayStr()
                              ).length
                            : requests.filter((r) => r.status === f.key).length}
                          )
                        </span>
                      )}
                    </button>
                  ))}
                </div>

                {/* Data Table */}
                {filteredRequests.length === 0 ? (
                  <div className="empty-state" style={{ padding: "40px 20px" }}>
                    <div className="empty-state-icon">📋</div>
                    <div className="empty-state-title">No Requests</div>
                    <div className="empty-state-desc">
                      No time-off requests match the current filter.
                    </div>
                    <div className="empty-state-actions">
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => handleOpenModalForEmployee()}
                      >
                        ＋ Request Time Off
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="data-table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Staff</th>
                          <th>Type</th>
                          <th>Dates</th>
                          <th>Duration</th>
                          <th>Reason</th>
                          <th>Status</th>
                          <th style={{ textAlign: "center" }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredRequests.map((r) => {
                          const s = staff.find((sp) => sp.id === r.staff_id);
                          const duration = r.is_half_day
                            ? `0.5 day${r.half_day_period ? ` (${r.half_day_period})` : ""}`
                            : `${daysBetween(r.starts_at, r.ends_at)} days`;

                          return (
                            <tr key={r.id}>
                              <td>
                                <div style={{ fontWeight: 600, color: "var(--text)" }}>
                                  {s?.full_name || "Unknown"}
                                </div>
                                {s?.department && (
                                  <div className="tiny-text">{s.department}</div>
                                )}
                              </td>
                              <td>
                                <span style={{ textTransform: "capitalize", fontSize: "12px" }}>
                                  {r.leave_type?.replace(/_/g, " ") || "—"}
                                </span>
                              </td>
                              <td>
                                <span style={{ fontSize: "12px", whiteSpace: "nowrap" }}>
                                  {formatDateShort(r.starts_at)}
                                  {r.starts_at !== r.ends_at
                                    ? ` — ${formatDateShort(r.ends_at)}`
                                    : ""}
                                </span>
                              </td>
                              <td>
                                <span className="tiny-text">{duration}</span>
                              </td>
                              <td>
                                <span className="tiny-text" style={{ maxWidth: "160px", display: "inline-block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                  {r.reason || "—"}
                                </span>
                              </td>
                              <td>{statusBadge(r.status)}</td>
                              <td style={{ textAlign: "center" }}>
                                {r.status === "pending" && (
                                  <div
                                    style={{
                                      display: "flex",
                                      gap: "6px",
                                      justifyContent: "center",
                                    }}
                                  >
                                    <button
                                      className="btn btn-sm btn-ghost"
                                      style={{
                                        color: "var(--green)",
                                        border: "1px solid rgba(87, 201, 138, 0.3)",
                                        background: "rgba(87, 201, 138, 0.08)",
                                      }}
                                      disabled={actionLoading === r.id}
                                      onClick={() => handleApprove(r.id)}
                                    >
                                      {actionLoading === r.id ? "..." : "✓ Approve"}
                                    </button>
                                    <button
                                      className="btn btn-sm btn-ghost"
                                      style={{
                                        color: "var(--red)",
                                        border: "1px solid rgba(239, 68, 68, 0.3)",
                                        background: "rgba(239, 68, 68, 0.08)",
                                      }}
                                      disabled={actionLoading === r.id}
                                      onClick={() => handleDecline(r.id)}
                                    >
                                      ✕ Decline
                                    </button>
                                  </div>
                                )}
                                {r.status === "approved" && (
                                  <span className="tiny-text" style={{ color: "var(--green)" }}>
                                    {r.reviewed_at
                                      ? `Approved ${formatDateShort(r.reviewed_at)}`
                                      : "Approved"}
                                  </span>
                                )}
                                {r.status === "declined" && (
                                  <span className="tiny-text" style={{ color: "var(--red)" }}>
                                    {r.reviewed_at
                                      ? `Declined ${formatDateShort(r.reviewed_at)}`
                                      : "Declined"}
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}

            {/* ── Leave Balance (shown when staff are available) ── */}
            {staff.length > 0 && (
              <div style={{ marginTop: "24px" }}>
                <h3 className="label-text" style={{ marginBottom: "12px" }}>
                  Leave Balances
                </h3>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
                    gap: "12px",
                  }}
                >
                  {staff.slice(0, 6).map((s) => (
                    <LeaveBalanceCard
                      key={s.id}
                      requests={requests}
                      staffId={s.id}
                    />
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* ── Request Time Off Modal ── */}
      <RequestTimeOffModal
        key={showModal ? "open" : "closed"}
        open={showModal}
        onClose={() => {
          setShowModal(false);
          setPreSelectedStaffId(undefined);
        }}
        onSave={handleSaveRequest}
        staff={staff}
        existingRequests={requests}
        preSelectedStaffId={preSelectedStaffId}
      />
    </section>
  );
}