"use client";

import { useState, useEffect, useRef } from "react";
import { useParams } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { PageSkeleton, PageError } from "@/components/layout/PageStates";

// ─── Report Card Definitions ────────────────────────────────────
interface ReportDef {
  id: string;
  icon: string;
  title: string;
  description: string;
  color: string;
}

const REPORT_DEFS: ReportDef[] = [
  { id: "attendance", icon: "📋", title: "Attendance", description: "Check-in/out rates, late arrivals, and no-shows", color: "#3b82f6" },
  { id: "scheduling", icon: "📅", title: "Scheduling", description: "Shift fill rates, last-minute changes, and coverage gaps", color: "#8b5cf6" },
  { id: "overtime", icon: "⏰", title: "Overtime", description: "Hours worked beyond threshold, cost impact", color: "#f59e0b" },
  { id: "absence", icon: "🚫", title: "Absence", description: "Absenteeism rates, patterns, and trends", color: "#ef4444" },
  { id: "performance", icon: "⭐", title: "Performance", description: "Aggregated performance ratings and trends", color: "#57c98a" },
  { id: "task-completion", icon: "✅", title: "Task Completion", description: "Task completion rates by team and shift", color: "#d4a94d" },
  { id: "staff-turnover", icon: "🔄", title: "Staff Turnover", description: "Hires, departures, and retention metrics", color: "#a855f7" },
  { id: "training", icon: "📚", title: "Training", description: "Training completion and certification status", color: "#06b6d4" },
  { id: "compliance", icon: "⚖️", title: "Compliance", description: "Policy compliance, certifications, and alerts", color: "#f97316" },
  { id: "payroll-inputs", icon: "💰", title: "Payroll Inputs", description: "Hours, tips, and adjustments for payroll", color: "#57c98a" },
  { id: "assets", icon: "🛠️", title: "Assets", description: "Assigned assets, uniforms, and equipment tracking", color: "#6366f1" },
  { id: "time-off", icon: "🏖️", title: "Time Off", description: "Time off requests, approvals, and balances", color: "#ec4899" },
];

// ─── Date helpers ───────────────────────────────────────────────
function todayISO(): string {
  return new Date().toISOString().split("T")[0];
}

function thirtyDaysAgoISO(): string {
  const d = new Date();
  d.setDate(d.getDate() - 30);
  return d.toISOString().split("T")[0];
}

function formatDate(iso: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

// ─── Modal ──────────────────────────────────────────────────────
interface ReportModalProps {
  report: ReportDef;
  venueSlug: string;
  dateFrom: string;
  dateTo: string;
  onClose: () => void;
  supabase: any;
  venueId: string;
  organizationId: string;
}

function ReportModal({ report, venueSlug, dateFrom, dateTo, onClose, supabase, venueId, organizationId }: ReportModalProps) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const cancelledRef = useRef(false);

  useEffect(() => {
    cancelledRef.current = false;
    const timeout = setTimeout(() => {
      if (!cancelledRef.current) { setError("Report timed out"); setLoading(false); }
    }, 10000);

    (async () => {
      setLoading(true);
      setError("");
      try {
        const payload: any = { report_id: report.id, venue_id: venueId, date_from: dateFrom, date_to: dateTo };
        const res = await fetch(`/api/v/${venueSlug}/staff/reports/generate`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          const json = await res.json();
          if (!cancelledRef.current) setData(json.data || json);
        } else {
          // Try direct Supabase fallback query per report type
          const fallback = await fetchReportFallback(supabase, organizationId, venueId, report.id, dateFrom, dateTo);
          if (!cancelledRef.current) setData(fallback);
        }
      } catch {
        if (!cancelledRef.current) setError("Failed to load report data");
      } finally {
        if (!cancelledRef.current) { setLoading(false); clearTimeout(timeout); }
      }
    })();

    return () => { cancelledRef.current = true; };
  }, [report.id, venueId, dateFrom, dateTo, supabase, organizationId, venueSlug]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4" onClick={onClose}>
      <div
        className="w-full max-w-lg bg-[#1a1a1a] rounded-lg shadow-xl border border-[#ffffff0d] p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex justify-between items-center mb-5">
          <div className="flex items-center gap-3">
            <span className="text-2xl">{report.icon}</span>
            <div>
              <h2 className="text-lg font-bold text-white">{report.title} Report</h2>
              <p className="text-xs text-zinc-500">{formatDate(dateFrom)} – {formatDate(dateTo)}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-lg">✕</button>
        </div>

        {/* Body */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="flex items-center gap-3 text-gray-400">
              <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              <span className="text-sm">Generating report...</span>
            </div>
          </div>
        ) : error ? (
          <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-lg">
            <p className="text-red-400 text-sm">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-3 px-3 py-1.5 text-xs bg-red-500/20 border border-red-500/30 rounded text-red-300 hover:bg-red-500/30"
            >
              Retry
            </button>
          </div>
        ) : data && Array.isArray(data) && data.length > 0 ? (
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {data.map((row: any, i: number) => (
              <div key={i} className="flex justify-between items-center p-3 bg-[#222] border border-[#333] rounded">
                <span className="text-sm text-gray-300">{row.label || row.name || `Entry ${i + 1}`}</span>
                <span className="text-sm font-semibold text-white">{row.value ?? row.count ?? row.amount ?? "—"}</span>
              </div>
            ))}
          </div>
        ) : data && typeof data === "object" && !Array.isArray(data) ? (
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {Object.entries(data).filter(([, v]) => v != null).map(([key, val]) => (
              <div key={key} className="flex justify-between items-center p-3 bg-[#222] border border-[#333] rounded">
                <span className="text-sm text-gray-300 capitalize">{key.replace(/_/g, " ")}</span>
                <span className="text-sm font-semibold text-white">{String(val)}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <span className="text-3xl opacity-30 block mb-3">{report.icon}</span>
            <p className="text-zinc-500 text-sm">No data available for this report period.</p>
            <p className="text-zinc-600 text-xs mt-1">Try adjusting your date range or ensure staff data has been entered.</p>
          </div>
        )}

        {/* Footer actions */}
        <div className="flex gap-3 justify-end pt-4 border-t border-[#ffffff0d] mt-4">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-gray-300 hover:text-white transition-colors"
          >
            Close
          </button>
          {data && (
            <button
              onClick={() => {
                const text = `${report.title} Report (${formatDate(dateFrom)} – ${formatDate(dateTo)})\n\n` +
                  JSON.stringify(data, null, 2);
                const blob = new Blob([text], { type: "text/plain" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `${report.id}-report-${dateFrom}-to-${dateTo}.txt`;
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="px-4 py-2 text-sm rounded bg-[#d8aa55] text-black font-medium hover:opacity-90 transition-opacity"
            >
              Export Data
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Fallback data for when the API endpoint doesn't exist ────
async function fetchReportFallback(supabase: any, orgId: string, venueId: string, reportId: string, dateFrom: string, dateTo: string): Promise<any> {
  try {
    switch (reportId) {
      case "attendance": {
        const { data: shifts } = await (supabase as any)
          .from("shifts")
          .select("id, date, start_time, end_time")
          .eq("venue_id", venueId)
          .gte("date", dateFrom)
          .lte("date", dateTo)
          .limit(50);
        if (!shifts?.length) return [];
        const ids = shifts.map((s: any) => s.id);
        const { data: attendance } = await (supabase as any)
          .from("attendance")
          .select("shift_id, status, checked_in_at")
          .in("shift_id", ids);
        const total = shifts.length;
        const checkedIn = attendance?.filter((a: any) => a.status === "checked_in")?.length || 0;
        const late = attendance?.filter((a: any) => a.status === "late")?.length || 0;
        const noShow = total - checkedIn - late;
        return [
          { label: "Total Shifts", value: total },
          { label: "Checked In", value: checkedIn },
          { label: "Late", value: late },
          { label: "No Shows", value: Math.max(0, noShow) },
          { label: "Attendance Rate", value: total ? `${Math.round((checkedIn / total) * 100)}%` : "0%" },
        ];
      }
      case "scheduling": {
        const { data: shifts } = await (supabase as any)
          .from("shifts")
          .select("id, status, date")
          .eq("venue_id", venueId)
          .gte("date", dateFrom)
          .lte("date", dateTo)
          .limit(100);
        if (!shifts?.length) return [];
        const total = shifts.length;
        const filled = shifts.filter((s: any) => s.status === "filled" || s.status === "assigned" || s.status === "confirmed").length;
        const open = shifts.filter((s: any) => s.status === "open" || s.status === "unfilled").length;
        return [
          { label: "Total Shifts", value: total },
          { label: "Filled", value: filled },
          { label: "Open / Unfilled", value: open },
          { label: "Fill Rate", value: total ? `${Math.round((filled / total) * 100)}%` : "0%" },
        ];
      }
      case "overtime": {
        const { data: shifts } = await (supabase as any)
          .from("shifts")
          .select("id, start_time, end_time, date")
          .eq("venue_id", venueId)
          .gte("date", dateFrom)
          .lte("date", dateTo);
        if (!shifts?.length) return [];
        let overtimeMinutes = 0;
        let totalMinutes = 0;
        for (const shift of shifts) {
          if (shift.start_time && shift.end_time) {
            const start = new Date(`${shift.date}T${shift.start_time}`);
            const end = new Date(`${shift.date}T${shift.end_time}`);
            const duration = (end.getTime() - start.getTime()) / 60000;
            totalMinutes += duration;
            if (duration > 480) overtimeMinutes += duration - 480; // 8h threshold
          }
        }
        return [
          { label: "Total Hours", value: `${Math.round(totalMinutes / 60)}h` },
          { label: "Overtime Hours", value: `${Math.round(overtimeMinutes / 60)}h` },
          { label: "Overtime Cost (est.)", value: `AED ${Math.round(overtimeMinutes / 60 * 35)}` },
          { label: "Shifts with OT", value: shifts.filter((s: any) => {
            if (!s.start_time || !s.end_time) return false;
            const start = new Date(`${s.date}T${s.start_time}`);
            const end = new Date(`${s.date}T${s.end_time}`);
            return (end.getTime() - start.getTime()) / 60000 > 480;
          }).length },
        ];
      }
      case "absence": {
        const { data: shifts } = await (supabase as any)
          .from("shifts")
          .select("id")
          .eq("venue_id", venueId)
          .gte("date", dateFrom)
          .lte("date", dateTo)
          .limit(100);
        if (!shifts?.length) return [];
        const ids = shifts.map((s: any) => s.id);
        const { data: attendance } = await (supabase as any)
          .from("attendance")
          .select("status")
          .in("shift_id", ids);
        const absent = attendance?.filter((a: any) => a.status === "no_show" || a.status === "absent").length || 0;
        const excused = attendance?.filter((a: any) => a.status === "excused").length || 0;
        return [
          { label: "Total Shifts", value: shifts.length },
          { label: "Absences", value: absent },
          { label: "Excused", value: excused },
          { label: "Absence Rate", value: shifts.length ? `${Math.round((absent / shifts.length) * 100)}%` : "0%" },
        ];
      }
      case "performance": {
        const { data: reviews } = await (supabase as any)
          .from("performance_reviews")
          .select("rating, reviewer_id")
          .eq("venue_id", venueId)
          .gte("created_at", dateFrom)
          .lte("created_at", dateTo)
          .limit(100);
        if (!reviews?.length) return [];
        const avg = reviews.reduce((s: number, r: any) => s + (r.rating || 0), 0) / reviews.length;
        const distribution: Record<string, number> = {};
        reviews.forEach((r: any) => { const k = String(r.rating || 0); distribution[k] = (distribution[k] || 0) + 1; });
        return [
          { label: "Total Reviews", value: reviews.length },
          { label: "Average Rating", value: `${avg.toFixed(1)} / 5` },
          ...Object.entries(distribution).sort(([a], [b]) => Number(a) - Number(b)).map(([rating, count]) => ({
            label: `${rating}-Star Reviews`,
            value: count,
          })),
        ];
      }
      case "task-completion": {
        const { data: tasks } = await (supabase as any)
          .from("tasks")
          .select("status, assigned_to")
          .eq("venue_id", venueId)
          .gte("created_at", dateFrom)
          .lte("created_at", dateTo)
          .limit(100);
        if (!tasks?.length) return [];
        const total = tasks.length;
        const completed = tasks.filter((t: any) => t.status === "completed" || t.status === "done").length;
        return [
          { label: "Total Tasks", value: total },
          { label: "Completed", value: completed },
          { label: "Pending", value: total - completed },
          { label: "Completion Rate", value: total ? `${Math.round((completed / total) * 100)}%` : "0%" },
        ];
      }
      case "staff-turnover": {
        const { data: staff } = await (supabase as any)
          .from("staff")
          .select("status, hired_at, departed_at")
          .eq("venue_id", venueId);
        if (!staff?.length) return [];
        const total = staff.length;
        const hired = staff.filter((s: any) => s.hired_at && s.hired_at >= dateFrom && s.hired_at <= dateTo).length;
        const departed = staff.filter((s: any) => s.departed_at && s.departed_at >= dateFrom && s.departed_at <= dateTo).length;
        return [
          { label: "Active Staff", value: staff.filter((s: any) => s.status === "active").length },
          { label: "Hired (period)", value: hired },
          { label: "Departed (period)", value: departed },
          { label: "Turnover Rate", value: total ? `${Math.round((departed / Math.max(total, 1)) * 100)}%` : "0%" },
        ];
      }
      case "training": {
        const { data: training } = await (supabase as any)
          .from("training_records")
          .select("status, course_name, completed_at")
          .eq("venue_id", venueId)
          .gte("created_at", dateFrom)
          .lte("created_at", dateTo)
          .limit(100);
        if (!training?.length) return [];
        const total = training.length;
        const completed = training.filter((t: any) => t.status === "completed" || t.completed_at).length;
        const inProgress = training.filter((t: any) => t.status === "in_progress").length;
        return [
          { label: "Total Records", value: total },
          { label: "Completed", value: completed },
          { label: "In Progress", value: inProgress },
          { label: "Completion Rate", value: total ? `${Math.round((completed / total) * 100)}%` : "0%" },
        ];
      }
      case "compliance": {
        const { data: certs } = await (supabase as any)
          .from("compliance_records")
          .select("status, type, expires_at")
          .eq("venue_id", venueId);
        if (!certs?.length) return [];
        const total = certs.length;
        const valid = certs.filter((c: any) => c.status === "valid" || c.status === "compliant").length;
        const expired = certs.filter((c: any) => c.status === "expired").length;
        const expiringSoon = certs.filter((c: any) => c.expires_at && new Date(c.expires_at) <= new Date(Date.now() + 30 * 86400000)).length;
        return [
          { label: "Total Records", value: total },
          { label: "Compliant", value: valid },
          { label: "Expired", value: expired },
          { label: "Expiring Soon (30d)", value: expiringSoon },
        ];
      }
      case "payroll-inputs": {
        const { data: shifts } = await (supabase as any)
          .from("shifts")
          .select("id, start_time, end_time, date")
          .eq("venue_id", venueId)
          .gte("date", dateFrom)
          .lte("date", dateTo)
          .limit(100);
        if (!shifts?.length) return [];
        const totalMinutes = shifts.reduce((sum: number, s: any) => {
          if (!s.start_time || !s.end_time) return sum;
          const start = new Date(`${s.date}T${s.start_time}`);
          const end = new Date(`${s.date}T${s.end_time}`);
          return sum + (end.getTime() - start.getTime()) / 60000;
        }, 0);
        return [
          { label: "Total Shifts", value: shifts.length },
          { label: "Total Hours", value: `${Math.round(totalMinutes / 60)}h` },
          { label: "Avg Hours/Shift", value: shifts.length ? `${Math.round(totalMinutes / 60 / shifts.length)}h` : "0h" },
          { label: "Rate (est.)", value: "AED 35/h" },
          { label: "Estimated Cost", value: `AED ${Math.round(totalMinutes / 60 * 35).toLocaleString()}` },
        ];
      }
      case "assets": {
        const { data: assets } = await (supabase as any)
          .from("assets")
          .select("status, type, assigned_to")
          .eq("venue_id", venueId);
        if (!assets?.length) return [];
        const total = assets.length;
        const assigned = assets.filter((a: any) => a.status === "assigned" || a.assigned_to).length;
        const available = assets.filter((a: any) => a.status === "available").length;
        const maintenance = assets.filter((a: any) => a.status === "maintenance").length;
        return [
          { label: "Total Assets", value: total },
          { label: "Assigned", value: assigned },
          { label: "Available", value: available },
          { label: "In Maintenance", value: maintenance },
        ];
      }
      case "time-off": {
        const { data: requests } = await (supabase as any)
          .from("time_off_requests")
          .select("status, staff_id, start_date, end_date")
          .eq("venue_id", venueId)
          .gte("start_date", dateFrom)
          .lte("end_date", dateTo)
          .limit(100);
        if (!requests?.length) return [];
        const total = requests.length;
        const approved = requests.filter((r: any) => r.status === "approved").length;
        const pending = requests.filter((r: any) => r.status === "pending").length;
        const rejected = requests.filter((r: any) => r.status === "rejected").length;
        const totalDays = requests.reduce((sum: number, r: any) => {
          if (!r.start_date || !r.end_date) return sum;
          const start = new Date(r.start_date);
          const end = new Date(r.end_date);
          return sum + Math.max(1, Math.round((end.getTime() - start.getTime()) / 86400000) + 1);
        }, 0);
        return [
          { label: "Total Requests", value: total },
          { label: "Approved", value: approved },
          { label: "Pending", value: pending },
          { label: "Rejected", value: rejected },
          { label: "Total Days Off", value: totalDays },
        ];
      }
      default:
        return [];
    }
  } catch {
    return [];
  }
}

// ─── Resolve Venue ──────────────────────────────────────────────
async function resolveVenue(supabase: any, slug: string): Promise<{ id: string; organization_id: string } | null> {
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
      const v = body?.venues?.[0] || body?.venue || body?.data;
      if (v?.id) return { id: v.id, organization_id: v.organization_id || "" };
    }
  } catch { /* swallow */ }
  return null;
}

// ═══════════════════════════════════════════════════════════════
// ║  MAIN PAGE                                                 ║
// ═══════════════════════════════════════════════════════════════
export default function ReportsPage() {
  const params = useParams();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";

  // ── Venue resolution ──
  const [venueId, setVenueId] = useState("");
  const [organizationId, setOrganizationId] = useState("");
  const [venueLoading, setVenueLoading] = useState(true);
  const [venueError, setVenueError] = useState("");

  // ── Filter state ──
  const [dateFrom, setDateFrom] = useState(thirtyDaysAgoISO);
  const [dateTo, setDateTo] = useState(todayISO);

  // ── Modal state ──
  const [selectedReport, setSelectedReport] = useState<ReportDef | null>(null);

  // ── Resolve venue on mount ──
  useEffect(() => {
    let cancelled = false;
    const timeout = setTimeout(() => {
      if (!cancelled) { setVenueError("Venue lookup timed out"); setVenueLoading(false); }
    }, 10000);

    (async () => {
      try {
        const venue = await resolveVenue(supabase, venueSlug);
        if (!cancelled) {
          if (venue) {
            setVenueId(venue.id);
            setOrganizationId(venue.organization_id);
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

  // ── Export all visible data as CSV ──
  const handleExportAll = () => {
    const header = "Report,Description,Period";
    const rows = REPORT_DEFS.map((r) => `${r.title},${r.description},${dateFrom} to ${dateTo}`);
    const csv = `${header}\n${rows.join("\n")}`;
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `workforce-reports-${dateFrom}-to-${dateTo}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ── Loading state ──
  if (venueLoading) {
    return (
      <section className="workspace">
        <CommandHeader title="Workforce Reports" subtitle="STAFF · ANALYTICS & INSIGHTS" />
        <PageSkeleton lines={8} />
      </section>
    );
  }

  // ── Error state ──
  if (venueError) {
    return (
      <section className="workspace">
        <CommandHeader title="Workforce Reports" subtitle="STAFF · ANALYTICS & INSIGHTS" />
        <PageError message={venueError} onRetry={() => window.location.reload()} />
      </section>
    );
  }

  return (
    <section className="workspace">
      <CommandHeader
        title="Workforce Reports"
        subtitle="STAFF · ANALYTICS & INSIGHTS"
        actions={
          <button
            onClick={handleExportAll}
            className="px-3 py-1.5 text-xs font-medium rounded bg-[#d8aa55] text-black hover:opacity-90 transition-opacity"
          >
            Export CSV
          </button>
        }
      />

      <div style={{ padding: "24px 28px", display: "flex", flexDirection: "column", gap: "20px", overflowY: "auto", flex: 1 }}>
        {/* ── Filters Bar ── */}
        <div className="flex flex-wrap items-center gap-3 p-4 bg-[#1a1a1a] border border-[#333] rounded-lg">
          <span className="text-xs font-medium text-zinc-400 uppercase tracking-wider">Filters</span>

          <div className="flex items-center gap-2">
            <label className="text-xs text-zinc-500">From</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="px-2.5 py-1.5 bg-[#222] border border-[#444] rounded text-white text-xs focus:border-[#d8aa55] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <label className="text-xs text-zinc-500">To</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="px-2.5 py-1.5 bg-[#222] border border-[#444] rounded text-white text-xs focus:border-[#d8aa55] focus:outline-none"
            />
          </div>

          <span className="text-xs text-zinc-600 px-1">|</span>

          <div className="flex items-center gap-2">
            <label className="text-xs text-zinc-500">Venue</label>
            <span className="px-2.5 py-1.5 bg-[#222] border border-[#444] rounded text-white text-xs font-medium uppercase tracking-wider">
              {venueSlug}
            </span>
          </div>

          {/* Quick date presets */}
          <div className="flex gap-1 ml-auto">
            <button
              onClick={() => { setDateFrom(thirtyDaysAgoISO); setDateTo(todayISO); }}
              className="px-2.5 py-1 text-[10px] rounded bg-[#222] border border-[#333] text-zinc-400 hover:text-white hover:border-[#555] transition-colors"
            >
              30 Days
            </button>
            <button
              onClick={() => {
                const d = new Date(); d.setDate(d.getDate() - 7);
                setDateFrom(d.toISOString().split("T")[0]);
                setDateTo(todayISO);
              }}
              className="px-2.5 py-1 text-[10px] rounded bg-[#222] border border-[#333] text-zinc-400 hover:text-white hover:border-[#555] transition-colors"
            >
              7 Days
            </button>
            <button
              onClick={() => {
                const d = new Date(); d.setFullYear(d.getFullYear() - 1);
                setDateFrom(d.toISOString().split("T")[0]);
                setDateTo(todayISO);
              }}
              className="px-2.5 py-1 text-[10px] rounded bg-[#222] border border-[#333] text-zinc-400 hover:text-white hover:border-[#555] transition-colors"
            >
              1 Year
            </button>
          </div>
        </div>

        {/* ── Report Cards Grid ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {REPORT_DEFS.map((r) => (
            <button
              key={r.id}
              onClick={() => setSelectedReport(r)}
              className="group bg-[#1a1a1a] border border-[#333] rounded-lg p-5 text-left hover:bg-[#222] hover:border-[#555] transition-all duration-200 cursor-pointer"
              style={{ borderLeft: `3px solid ${r.color}` }}
            >
              <div className="flex items-start gap-3">
                <span className="text-2xl shrink-0 mt-0.5">{r.icon}</span>
                <div className="min-w-0">
                  <h3 className="text-white font-semibold text-sm group-hover:text-[#d8aa55] transition-colors">{r.title}</h3>
                  <p className="text-zinc-500 text-xs mt-1 leading-relaxed">{r.description}</p>
                </div>
              </div>
            </button>
          ))}
        </div>

        {/* ── Helpful empty message ── */}
        <div className="p-4 bg-[#1a1a1a] border border-[#333] rounded-lg">
          <p className="text-xs text-zinc-500 text-center">
            Reports are generated from live venue data. Select a report card to view detailed analytics for
            <span className="text-zinc-300 font-medium uppercase ml-1">{venueSlug}</span>.
            {!venueId && " Connect a venue to enable live reporting."}
          </p>
        </div>
      </div>

      {/* ── Report Detail Modal ── */}
      {selectedReport && (
        <ReportModal
          report={selectedReport}
          venueSlug={venueSlug}
          dateFrom={dateFrom}
          dateTo={dateTo}
          onClose={() => setSelectedReport(null)}
          supabase={supabase}
          venueId={venueId}
          organizationId={organizationId}
        />
      )}
    </section>
  );
}