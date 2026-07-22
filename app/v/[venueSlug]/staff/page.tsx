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

/* ─────────── Today's Attendance Snapshot ─────────── */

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
        <h3>Today&apos;s Attendance Snapshot</h3>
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

/* ─────────── Quick-link Grid ─────────── */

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

/* ─────────── Quick Actions Row ─────────── */

function QuickActions({ venueSlug }: { venueSlug: string }) {
  return (
    <div className="flex flex-wrap gap-3">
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

      // ── Total staff query with fallbacks ──
      let totalStaff = 0;
      let staffList: any[] = [];

      try {
        // Try venue-assigned staff first via staff_venue_assignments
        const { data: assignments } = await (supabase as any)
          .from("staff_venue_assignments")
          .select("staff_id, staff_profiles(*)")
          .eq("venue_id", venue.id);

        if (assignments && assignments.length > 0) {
          staffList = assignments.map((a: any) => a.staff_profiles).filter(Boolean);
          totalStaff = staffList.length;
        } else {
          // Fallback: Query by organization_id
          const { data: orgStaff } = await (supabase as any)
            .from("staff_profiles")
            .select("*")
            .eq("organization_id", venue.organization_id);
          if (orgStaff) {
            staffList = orgStaff;
            totalStaff = orgStaff.length;
          }
        }
      } catch {
        /* table query fallback */
      }

      // ── Active today & attendance metrics ──
      let activeToday = 0;
      let checkedIn = 0;
      let late = 0;
      let absent = 0;
      let onShift = 0;
      try {
        const { data: attendanceData } = await (supabase as any)
          .from("staff_attendance")
          .select("*")
          .gte("created_at", `${today}T00:00:00`);

        if (attendanceData) {
          activeToday = attendanceData.length;
          checkedIn = attendanceData.filter((a: any) => a.status === "checked_in" || a.status === "on_floor").length;
          late = attendanceData.filter((a: any) => a.status === "late").length;
          absent = attendanceData.filter((a: any) => a.status === "absent").length;
          onShift = attendanceData.filter((a: any) => !a.checked_out_at).length;
        }
      } catch {
        /* table query fallback */
      }

      // ── On leave metrics ──
      let onLeave = 0;
      try {
        const { count: leaveCount } = await (supabase as any)
          .from("staff_time_off")
          .select("*", { count: "exact", head: true })
          .eq("status", "approved");
        onLeave = leaveCount || 0;
      } catch {
        /* table query fallback */
      }

      // ── Recent staff activity ──
      const recent: StaffRecord[] = staffList.slice(0, 5).map((s: any) => ({
        id: s.id,
        full_name: s.full_name || s.employee_code || "Staff Member",
        role: s.department || s.job_title || "General Staff",
        status: s.employment_status || "active",
      }));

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
          <div className="metric-grid">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="skeleton-block rounded-lg" style={{ height: 100 }} />
            ))}
          </div>
          <div className="mb-4 skeleton-line" style={{ width: 180 }} />
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7 gap-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="skeleton-block rounded-lg" style={{ height: 100 }} />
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
              <div className="md:col-span-2">
                <AttendanceSnapshotCard
                  snapshot={attendance}
                  onShift={stats.onShift}
                />
              </div>

              {/* Recent Staff Activity */}
              <div className="card">
                <div className="card-head">
                  <h3>Recent Staff Activity</h3>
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
          /* ── Guided Setup Sequence Empty State ── */
          <div className="bg-[#121417] border border-[#d8aa55]/30 rounded-xl p-8 mb-6 space-y-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-[#d8aa55]/20 border border-[#d8aa55] flex items-center justify-center text-2xl">
                ⚙️
              </div>
              <div>
                <h3 className="text-lg font-bold text-white uppercase tracking-wider">Workforce Guided Setup Sequence</h3>
                <p className="text-xs text-gray-400">Configure your venue staff roster, shifts, and role assignments</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              <div className="bg-[#1a1c1e] border border-[#ffffff0d] p-4 rounded-lg space-y-2">
                <span className="text-[10px] font-mono text-[#d8aa55] font-bold">STEP 1</span>
                <h4 className="font-bold text-white">Add Departments</h4>
                <p className="text-[11px] text-gray-400">Organize Hosts, Bartenders, Security, Champagne Team.</p>
                <Link href={`/v/${venueSlug}/staff/departments`} className="inline-block text-[#d8aa55] font-bold text-[11px] hover:underline">Configure Departments →</Link>
              </div>

              <div className="bg-[#1a1c1e] border border-[#ffffff0d] p-4 rounded-lg space-y-2">
                <span className="text-[10px] font-mono text-[#d8aa55] font-bold">STEP 2</span>
                <h4 className="font-bold text-white">Create Staff Roles</h4>
                <p className="text-[11px] text-gray-400">Assign permissions, level access, and shift rotas.</p>
                <Link href={`/v/${venueSlug}/staff/departments`} className="inline-block text-[#d8aa55] font-bold text-[11px] hover:underline">Set Up Roles →</Link>
              </div>

              <div className="bg-[#1a1c1e] border border-[#ffffff0d] p-4 rounded-lg space-y-2">
                <span className="text-[10px] font-mono text-[#d8aa55] font-bold">STEP 3</span>
                <h4 className="font-bold text-white">Add Staff Members</h4>
                <p className="text-[11px] text-gray-400">Onboard staff directly or send portal invitations.</p>
                <Link href={`/v/${venueSlug}/staff/team`} className="inline-block text-[#d8aa55] font-bold text-[11px] hover:underline">Add Team Members →</Link>
              </div>

              <div className="bg-[#1a1c1e] border border-[#ffffff0d] p-4 rounded-lg space-y-2">
                <span className="text-[10px] font-mono text-[#d8aa55] font-bold">STEP 4</span>
                <h4 className="font-bold text-white">Publish Schedule</h4>
                <p className="text-[11px] text-gray-400">Schedule tonight&apos;s shift rotas and zone deployments.</p>
                <Link href={`/v/${venueSlug}/staff/schedule`} className="inline-block text-[#d8aa55] font-bold text-[11px] hover:underline">Publish Rota →</Link>
              </div>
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
          <p className="label-text mb-3">Staff Command Modules</p>
          <QuickLinkGrid venueSlug={venueSlug} />
        </div>
      </div>
    </section>
  );
}