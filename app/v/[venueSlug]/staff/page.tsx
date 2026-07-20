"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */

import { useState, useEffect, useCallback, useRef } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { PageError } from "@/components/layout/PageStates";

/* ─────────── Types ─────────── */

interface StaffStats {
  totalStaff: number;
  activeToday: number;
  onShift: number;
  onLeave: number;
}

interface AttendanceSnapshot {
  checkedIn: number;
  late: number;
  absent: number;
}

interface StaffRecord {
  id: string;
  full_name: string | null;
  role: string | null;
  status: string | null;
}

/* ─────────── Quick-link config ─────────── */

interface QuickLink {
  label: string;
  href: string;
  icon: string;
  description: string;
}

const QUICK_LINKS: QuickLink[] = [
  { label: "Team Directory", href: "team", icon: "◉", description: "View and manage your staff roster" },
  { label: "Departments", href: "departments", icon: "▦", description: "Organize roles and departments" },
  { label: "Schedule & Rotas", href: "schedule", icon: "□", description: "Create and manage shift schedules" },
  { label: "Attendance", href: "attendance", icon: "✓", description: "Track check-ins and attendance" },
  { label: "Live Deployment", href: "deployment", icon: "◈", description: "Deploy staff across zones" },
  { label: "Tasks & Checklists", href: "tasks", icon: "☐", description: "Assign and track tasks" },
  { label: "Performance", href: "performance", icon: "▲", description: "Reviews and performance metrics" },
  { label: "Payroll Inputs", href: "payroll", icon: "＄", description: "Hours, tips, and payroll data" },
  { label: "Uniforms & Assets", href: "assets", icon: "⊡", description: "Track uniforms and equipment" },
  { label: "Documents & Compliance", href: "compliance", icon: "🔒", description: "Certifications and documents" },
  { label: "Time Off", href: "time-off", icon: "◎", description: "Manage leave requests" },
  { label: "Training", href: "training", icon: "◆", description: "Training and onboarding" },
  { label: "Workforce Reports", href: "reports", icon: "▥", description: "Analytics and reporting" },
  { label: "Staff Settings", href: "settings", icon: "✦", description: "Configuration and preferences" },
];

/* ─────────── Resolve venue ─────────── */

async function resolveVenue(
  supabase: any,
  slug: string,
): Promise<{ id: string } | null> {
  const { data: venue } = await (supabase as any)
    .from("venues")
    .select("id")
    .eq("slug", slug)
    .maybeSingle();
  if (venue) return venue;

  try {
    const res = await fetch(`/api/venues?slug=${encodeURIComponent(slug)}`);
    if (res.ok) {
      const body = await res.json();
      const v = body?.venues?.[0] || body?.venue || body?.data;
      if (v) return { id: v.id };
    }
  } catch {
    /* swallow */
  }
  return null;
}

/* ─────────── Summary Card ─────────── */

function SummaryCard({
  label,
  value,
  color = "#d4a94d",
  icon,
}: {
  label: string;
  value: number | string;
  color?: string;
  icon: string;
}) {
  return (
    <div className="metric-card">
      <div className="flex items-start justify-between">
        <span className="metric-card-label">{label}</span>
        <span style={{ fontSize: 18, opacity: 0.6 }}>{icon}</span>
      </div>
      <p className="metric-card-value" style={{ color }}>
        {value}
      </p>
    </div>
  );
}

/* ─────────── Today's attendance snapshot ─────────── */

function AttendanceSnapshotCard({
  snapshot,
  onShift,
}: {
  snapshot: AttendanceSnapshot;
  onShift: number;
}) {
  const total = snapshot.checkedIn + snapshot.late + snapshot.absent;
  const checkedInPct = total > 0 ? (snapshot.checkedIn / total) * 100 : 0;
  const latePct = total > 0 ? (snapshot.late / total) * 100 : 0;
  const absentPct = total > 0 ? (snapshot.absent / total) * 100 : 0;

  return (
    <div className="card">
      <div className="card-head">
        <h3>Today&apos;s Attendance</h3>
        <Link
          href="attendance"
          className="text-[11px] font-medium text-[#d4a94d] hover:text-[#e0b85e] transition-colors"
        >
          View all →
        </Link>
      </div>
      <div className="card-body">
        <div className="grid grid-cols-3 gap-4 mb-4">
          <div className="text-center">
            <p className="text-[22px] font-bold text-[#57c98a]">{snapshot.checkedIn}</p>
            <p className="text-[10px] uppercase tracking-wider text-[#5d6463] mt-1">Checked In</p>
          </div>
          <div className="text-center">
            <p className="text-[22px] font-bold text-[#f59e0b]">{snapshot.late}</p>
            <p className="text-[10px] uppercase tracking-wider text-[#5d6463] mt-1">Late</p>
          </div>
          <div className="text-center">
            <p className="text-[22px] font-bold text-[#ef4444]">{snapshot.absent}</p>
            <p className="text-[10px] uppercase tracking-wider text-[#5d6463] mt-1">Absent</p>
          </div>
        </div>
        {total > 0 && (
          <div className="h-2 rounded-full bg-[#ffffff0a] overflow-hidden flex">
            {checkedInPct > 0 && (
              <div
                className="h-full bg-[#57c98a] transition-all"
                style={{ width: `${checkedInPct}%` }}
              />
            )}
            {latePct > 0 && (
              <div
                className="h-full bg-[#f59e0b] transition-all"
                style={{ width: `${latePct}%` }}
              />
            )}
            {absentPct > 0 && (
              <div
                className="h-full bg-[#ef4444] transition-all"
                style={{ width: `${absentPct}%` }}
              />
            )}
          </div>
        )}
        <p className="text-[11px] text-[#5d6463] mt-2 text-center">
          {onShift} staff currently on shift
        </p>
      </div>
    </div>
  );
}

/* ─────────── Quick-link grid ─────────── */

function QuickLinkGrid({ venueSlug }: { venueSlug: string }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7 gap-3">
      {QUICK_LINKS.map((link) => (
        <Link
          key={link.href}
          href={`/v/${venueSlug}/staff/${link.href}`}
          className="block rounded-lg border border-[#ffffff0d] bg-[#0b0d0e] p-4 transition-all duration-200 hover:border-[#d4a94d]/30 hover:bg-[#0e1012] group"
        >
          <div className="text-lg mb-2 opacity-60 group-hover:opacity-100 transition-opacity">
            {link.icon}
          </div>
          <p className="text-[12px] font-semibold text-white group-hover:text-[#d4a94d] transition-colors">
            {link.label}
          </p>
          <p className="text-[10px] text-[#5d6463] mt-1 leading-tight">
            {link.description}
          </p>
        </Link>
      ))}
    </div>
  );
}

/* ─────────── Quick actions row ─────────── */

function QuickActions({ venueSlug }: { venueSlug: string }) {
  return (
    <div className="flex flex-wrap gap-3">
      <Link
        href={`/v/${venueSlug}/staff/schedule`}
        className="btn btn-primary btn-sm"
      >
        ＋ Add Staff
      </Link>
      <Link
        href={`/v/${venueSlug}/staff/schedule`}
        className="btn btn-secondary btn-sm"
      >
        ＋ Create Shift
      </Link>
      <Link
        href={`/v/${venueSlug}/staff/attendance`}
        className="btn btn-secondary btn-sm"
      >
        ✓ Record Attendance
      </Link>
      <Link
        href={`/v/${venueSlug}/staff/deployment`}
        className="btn btn-secondary btn-sm"
      >
        ◈ Manage Deployment
      </Link>
      <Link
        href={`/v/${venueSlug}/staff/time-off`}
        className="btn btn-secondary btn-sm"
      >
        ◎ Approve Time Off
      </Link>
    </div>
  );
}

/* ─────────── Main Page ─────────── */

export default function WorkforceCommandPage() {
  const params = useParams();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";

  const [state, setState] = useState<
    "loading-venue" | "loading-data" | "ready" | "error"
  >("loading-venue");
  const [error, setError] = useState("");
  const [stats, setStats] = useState<StaffStats>({
    totalStaff: 0,
    activeToday: 0,
    onShift: 0,
    onLeave: 0,
  });
  const [attendance, setAttendance] = useState<AttendanceSnapshot>({
    checkedIn: 0,
    late: 0,
    absent: 0,
  });
  const [recentStaff, setRecentStaff] = useState<StaffRecord[]>([]);
  const cancelledRef = useRef(false);

  const loadData = useCallback(async () => {
    cancelledRef.current = false;
    setState("loading-venue");
    setError("");

    const timeout = setTimeout(() => {
      if (!cancelledRef.current) {
        setState("error");
        setError("Request timed out");
      }
    }, 15000);

    try {
      const venue = await resolveVenue(supabase, venueSlug);
      if (cancelledRef.current) return;

      if (!venue) {
        setState("error");
        setError("Venue not found");
        clearTimeout(timeout);
        return;
      }

      setState("loading-data");
      const today = new Date().toISOString().slice(0, 10);

      // ── Total staff ──
      let totalStaff = 0;
      try {
        const { count } = await (supabase as any)
          .from("staff_profiles")
          .select("*", { count: "exact", head: true })
          .eq("venue_id", venue.id);
        totalStaff = count || 0;
      } catch {
        /* table may not exist */
      }

      // ── Active today (from staff_attendance) ──
      let activeToday = 0;
      let checkedIn = 0;
      let late = 0;
      const absent = 0;
      let onShift = 0;
      try {
        // Get attendance records for today — join through shifts
        const { data: attendanceData } = await (supabase as any)
          .from("staff_attendance")
          .select(`
            id,
            checked_in_at,
            checked_out_at,
            late_minutes,
            shift:shift_id (
              id,
              status,
              staff_id
            )
          `)
          .gte("checked_in_at", `${today}T00:00:00`)
          .lte("checked_in_at", `${today}T23:59:59`);

        if (attendanceData) {
          activeToday = attendanceData.length;
          checkedIn = attendanceData.filter(
            (a: any) => a.checked_in_at && !a.late_minutes,
          ).length;
          late = attendanceData.filter(
            (a: any) => a.late_minutes && a.late_minutes > 0,
          ).length;
          onShift = attendanceData.filter(
            (a: any) => a.checked_in_at && !a.checked_out_at,
          ).length;
        }
      } catch {
        /* table may not exist */
      }

      // ── On leave (from staff_deployments or staff_attendance) ──
      let onLeave = 0;
      try {
        const { count: leaveCount } = await (supabase as any)
          .from("staff_attendance")
          .select("*", { count: "exact", head: true })
          .eq("venue_id", venue.id)
          .eq("status", "leave");
        onLeave = leaveCount || 0;
      } catch {
        /* table may not exist */
      }

      // ── Recent staff activity ──
      let recent: StaffRecord[] = [];
      try {
        const { data: staffData } = await (supabase as any)
          .from("staff_profiles")
          .select("id, full_name, role, status")
          .eq("venue_id", venue.id)
          .order("updated_at", { ascending: false })
          .limit(5);

        if (staffData) {
          recent = staffData.map((s: any) => ({
            id: s.id,
            full_name: s.full_name || "Unknown",
            role: s.role || null,
            status: s.status || null,
          }));
        }
      } catch {
        /* table may not exist */
      }

      if (!cancelledRef.current) {
        setStats({ totalStaff, activeToday, onShift, onLeave });
        setAttendance({ checkedIn, late, absent });
        setRecentStaff(recent);
        setState("ready");
      }
    } catch {
      if (!cancelledRef.current) {
        setState("error");
        setError("Failed to load workforce data");
      }
    } finally {
      if (!cancelledRef.current) clearTimeout(timeout);
    }
  }, [venueSlug, supabase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadData();
    return () => {
      cancelledRef.current = true;
    };
  }, [loadData]);

  // ── Render: Loading ──
  if (state === "loading-venue" || state === "loading-data") {
    return (
      <section className="workspace">
        <CommandHeader
          title="Staff Overview"
          subtitle="WORKFORCE COMMAND · STAFF HUB"
        />
        <div className="page-scroll">
          {/* Skeleton: summary cards */}
          <div className="metric-grid">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="skeleton-block rounded-lg" style={{ height: 100 }} />
            ))}
          </div>
          {/* Skeleton: quick link grid */}
          <div className="mb-4 skeleton-line" style={{ width: 180 }} />
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7 gap-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="skeleton-block rounded-lg" style={{ height: 100 }} />
            ))}
          </div>
          {/* Skeleton: action row */}
          <div className="mt-6 flex gap-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="skeleton-block" style={{ width: 120, height: 36 }} />
            ))}
          </div>
        </div>
      </section>
    );
  }

  // ── Render: Error ──
  if (state === "error") {
    return (
      <section className="workspace">
        <CommandHeader
          title="Staff Overview"
          subtitle="WORKFORCE COMMAND · STAFF HUB"
        />
        <div className="page-scroll">
          <PageError message={error} onRetry={loadData} />
          {/* Always show quick links even on error */}
          <div className="mt-8">
            <h3 className="section-title mb-4">Quick Links</h3>
            <QuickLinkGrid venueSlug={venueSlug} />
          </div>
        </div>
      </section>
    );
  }

  // ── Render: Ready ──
  const hasData = stats.totalStaff > 0 || stats.activeToday > 0;

  return (
    <section className="workspace">
      <CommandHeader
        title="Staff Overview"
        subtitle="WORKFORCE COMMAND · STAFF HUB"
      />

      <div className="page-scroll">
        {/* ── Summary Cards ── */}
        <div className="metric-grid">
          <SummaryCard
            label="Total Staff"
            value={stats.totalStaff}
            icon="◉"
            color="#57c98a"
          />
          <SummaryCard
            label="Active Today"
            value={stats.activeToday}
            icon="✓"
            color="#3b82f6"
          />
          <SummaryCard
            label="On Shift"
            value={stats.onShift}
            icon="◈"
            color="#d4a94d"
          />
          <SummaryCard
            label="On Leave"
            value={stats.onLeave}
            icon="◎"
            color="#f59e0b"
          />
        </div>

        {hasData ? (
          <>
            {/* ── Main Grid: Attendance + Recent Staff ── */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
              {/* Attendance Snapshot — spans 2 cols */}
              <div className="md:col-span-2">
                <AttendanceSnapshotCard
                  snapshot={attendance}
                  onShift={stats.onShift}
                />
              </div>

              {/* Recent Staff Activity */}
              <div className="card">
                <div className="card-head">
                  <h3>Recent Activity</h3>
                </div>
                <div className="card-body">
                  {recentStaff.length === 0 ? (
                    <p className="text-sm text-[#5d6463] text-center py-4">
                      No recent staff activity
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {recentStaff.map((s) => (
                        <div
                          key={s.id}
                          className="flex items-center justify-between px-2 py-1.5 rounded hover:bg-[#ffffff06] transition-colors"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`h-2 w-2 rounded-full flex-shrink-0 ${
                                s.status === "active"
                                  ? "bg-[#57c98a]"
                                  : s.status === "on_leave"
                                    ? "bg-[#f59e0b]"
                                    : "bg-[#5d6463]"
                              }`}
                            />
                            <span className="text-xs text-white truncate">
                              {s.full_name}
                            </span>
                          </div>
                          <span className="text-[10px] text-[#788080] flex-shrink-0 ml-2">
                            {s.role || "—"}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </>
        ) : (
          /* ── Empty state ── */
          <div className="empty-state mb-6">
            <div className="empty-state-icon">♙</div>
            <p className="empty-state-title">No staff data yet</p>
            <p className="empty-state-desc">
              Start building your workforce by adding staff members,
              creating shifts, and setting up departments. Your staff
              overview will populate as you add data.
            </p>
            <div className="empty-state-actions">
              <Link
                href={`/v/${venueSlug}/staff/team`}
                className="btn btn-primary btn-sm"
              >
                ＋ Add Staff Member
              </Link>
              <Link
                href={`/v/${venueSlug}/staff/schedule`}
                className="btn btn-secondary btn-sm"
              >
                ＋ Create Shift
              </Link>
            </div>
          </div>
        )}

        {/* ── Quick Actions Row ── */}
        <div className="mb-6">
          <p className="label-text mb-3">Quick Actions</p>
          <QuickActions venueSlug={venueSlug} />
        </div>

        {/* ── Quick-link Grid ── */}
        <div>
          <p className="label-text mb-3">Staff Modules</p>
          <QuickLinkGrid venueSlug={venueSlug} />
        </div>
      </div>
    </section>
  );
}