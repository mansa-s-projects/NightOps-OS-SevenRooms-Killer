"use client";

import { useState, useCallback, useEffect, useRef, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";

/* ─────────── Types ─────────── */
interface DashboardData {
  venueName: string;
  venueSlug: string;
  venueId: string | null;
  orgId: string | null;
  reservationsToday: number;
  guestsExpected: number;
  guestsCheckedIn: number;
  tablesOccupied: number;
  tablesTotal: number;
  staffScheduled: number;
  staffCheckedIn: number;
  pendingApprovals: number;
  openIncidents: number;
  recentReservations: { id: string; guest_name: string; party_size: number; guest_count: number; reservation_time: string; status: string }[];
  recentStaff: { id: string; full_name: string; role: string; status: string }[];
  recentApprovals: { id: string; title: string; requested_by: string; created_at: string }[];
  recentIncidents: { id: string; title: string; severity: string; location: string; created_at: string }[];
}

const INITIAL: DashboardData = {
  venueName: "", venueSlug: "", venueId: null, orgId: null,
  reservationsToday: 0, guestsExpected: 0, guestsCheckedIn: 0,
  tablesOccupied: 0, tablesTotal: 0,
  staffScheduled: 0, staffCheckedIn: 0,
  pendingApprovals: 0, openIncidents: 0,
  recentReservations: [], recentStaff: [], recentApprovals: [], recentIncidents: [],
};

/* ─────────── Shared Card Component ─────────── */
function MetricCard({
  label, value, subtitle, icon, href, color = "#d8aa55",
}: {
  label: string; value: string; subtitle?: string; icon: string; href?: string; color?: string;
}) {
  const content = (
    <div
      className="rounded-xl border border-[#ffffff0d] bg-[#0b0d0e] p-5 transition-all duration-200 hover:border-[#d8aa55]/30 hover:bg-[#0e1012] cursor-pointer h-full flex flex-col justify-between"
      style={{ minHeight: 120 }}
    >
      <div className="flex items-start justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#788080]">{label}</span>
        <span className="text-lg">{icon}</span>
      </div>
      <div className="mt-2">
        <span className="text-2xl font-bold text-white" style={{ color }}>{value}</span>
        {subtitle && <p className="mt-0.5 text-[12px] text-[#788080]">{subtitle}</p>}
      </div>
    </div>
  );

  return href ? <a href={href} className="block">{content}</a> : content;
}

function WidgetSkeleton({ height = 200 }: { height?: number }) {
  return (
    <div
      className="rounded-xl border border-[#ffffff0d] bg-[#0b0d0e] animate-pulse"
      style={{ height }}
    />
  );
}

function WidgetEmpty({ message, actionLabel, actionHref }: { message: string; actionLabel?: string; actionHref?: string }) {
  return (
    <div className="rounded-xl border border-[#ffffff0d] bg-[#0b0d0e] p-6 flex flex-col items-center justify-center text-center" style={{ minHeight: 180 }}>
      <p className="text-sm text-[#788080]">{message}</p>
      {actionLabel && actionHref && (
        <a href={actionHref} className="mt-3 text-xs font-medium text-[#d8aa55] hover:text-[#e8ba65] transition-colors">
          {actionLabel} →
        </a>
      )}
    </div>
  );
}

function WidgetError({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-red-900/30 bg-red-950/20 p-4">
      <p className="text-xs text-red-400">{message}</p>
    </div>
  );
}

/* ─────────── Venue Status Banner ─────────── */
function VenueBanner({
  venueName, today,
}: {
  venueName: string; today: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-xl border border-[#ffffff0d] bg-gradient-to-r from-[#0b0d0e] to-[#0e1012] px-6 py-4">
      <div className="flex items-center gap-3">
        <span className="flex h-2.5 w-2.5 rounded-full bg-[#57c98a] shadow-[0_0_8px_rgba(87,201,138,0.4)]" />
        <span className="text-sm font-semibold text-white">{venueName}</span>
      </div>
      <span className="h-4 w-px bg-[#ffffff1a]" />
      <span className="text-xs font-medium uppercase tracking-wider text-[#57c98a]">Open</span>
      <span className="h-4 w-px bg-[#ffffff1a]" />
      <span className="text-xs text-[#788080]">{today}</span>
      <span className="h-4 w-px bg-[#ffffff1a]" />
      <span className="text-xs text-[#788080]">23:00 — 04:00</span>
    </div>
  );
}

/* ─────────── Main Page ─────────── */
export default function VenueCommandPage() {
  const params = useParams();
  const router = useRouter();
  const venueSlug = (params?.venueSlug as string) || "ora";

  const [query, setQuery] = useState("");
  const [toast, setToast] = useState("");
  const [panel, setPanel] = useState<"alerts" | "quick" | null>(null);
  const [data, setData] = useState<DashboardData>(INITIAL);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastRefreshed, setLastRefreshed] = useState("");
  const loadingRef = useRef(false);

  const supabase = useMemo(() => createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder-url.supabase.co",
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder-anon-key"
  ), []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  }, []);

  const loadData = useCallback(async () => {
    if (loadingRef.current) return; // prevent concurrent loads
    loadingRef.current = true;
    setLoading(true);
    setError("");

    try {
      // Resolve venue — try anon client first, fall back to API
            let venueRow = null;
            try {
              const result = await (supabase as any)
                .from("venues")
                .select("id, name, slug, organization_id")
                .eq("slug", venueSlug)
                .maybeSingle();
              venueRow = result.data;
            } catch { /* session may not exist */ }

            // If anon query failed, try the API route (service role)
            if (!venueRow) {
              try {
                const res = await fetch(`/api/venues?slug=${encodeURIComponent(venueSlug)}`);
                if (res.ok) {
                  const json = await res.json();
                  venueRow = json.venues?.[0] || json.venue || json.data || json;
                }
              } catch { /* API also failed */ }
            }

      if (!venueRow) {
        setError("Venue not found");
        setLoading(false);
        loadingRef.current = false;
        return;
      }

      const venueId = venueRow.id;
      const orgId = venueRow.organization_id;
      const today = new Date().toISOString().split("T")[0];

      // ── Reservations today ──
      let reservationsToday = 0, guestsExpected = 0, guestsCheckedIn = 0;
      let recentReservations: any[] = [];
      try {
        const { data: resData } = await (supabase as any)
          .from("reservations")
          .select("id, guest_name, party_size, reservation_time, status, guest_count")
          .gte("reservation_date", `${today}T00:00:00`)
          .lte("reservation_date", `${today}T23:59:59`)
          .order("reservation_time", { ascending: true });

        if (resData) {
          reservationsToday = resData.length;
          guestsExpected = resData.reduce((s: number, r: any) => s + (r.party_size || r.guest_count || 0), 0);
          guestsCheckedIn = resData.filter((r: any) => ["arrived", "seated"].includes(r.status)).length;
          recentReservations = resData.slice(0, 8);
        }
      } catch { /* table may not exist */ }

      // ── Floor tables ──
      let tablesOccupied = 0, tablesTotal = 0;
      try {
        const { data: tablesData, count } = await (supabase as any)
          .from("floor_tables")
          .select("id, status", { count: "exact" })
          .eq("venue_id", venueId);

        if (tablesData) {
          tablesTotal = tablesData.length;
          tablesOccupied = tablesData.filter((t: any) =>
            ["reserved", "seated", "occupied"].includes(t.status)
          ).length;
        }
      } catch { /* table may not exist */ }

      // ── Staff ──
      let staffScheduled = 0, staffCheckedIn = 0;
      let recentStaff: any[] = [];
      try {
        const { data: shiftsData } = await (supabase as any)
          .from("shifts")
          .select("id, staff_id, staff_profiles(full_name, employment_type), status")
          .eq("venue_id", venueId)
          .eq("shift_date", today);

        if (shiftsData) {
          staffScheduled = shiftsData.length;
          staffCheckedIn = shiftsData.filter((s: any) => s.status === "checked_in").length;
          recentStaff = shiftsData.slice(0, 5).map((s: any) => ({
            id: s.id,
            full_name: s.staff_profiles?.full_name || "Unknown",
            role: s.staff_profiles?.employment_type || "",
            status: s.status,
          }));
        }
      } catch { /* table may not exist */ }

      // ── Approvals ──
      let pendingApprovals = 0;
      let recentApprovals: any[] = [];
      try {
        const { data: approvalData } = await (supabase as any)
          .from("approval_requests")
          .select("id, title, requested_by, created_at, status")
          .eq("venue_id", venueId)
          .eq("status", "pending")
          .order("created_at", { ascending: false })
          .limit(5);

        if (approvalData) {
          pendingApprovals = approvalData.length;
          recentApprovals = approvalData;
        }
      } catch { /* table may not exist */ }

      // ── Incidents ──
      let openIncidents = 0;
      let recentIncidents: any[] = [];
      try {
        const { data: incidentData } = await (supabase as any)
          .from("incidents")
          .select("id, title, severity, location, created_at, status")
          .eq("venue_id", venueId)
          .eq("status", "open")
          .order("created_at", { ascending: false })
          .limit(5);

        if (incidentData) {
          openIncidents = incidentData.length;
          recentIncidents = incidentData;
        }
      } catch { /* table may not exist */ }

      setData({
        venueName: venueRow.name, venueSlug: venueRow.slug,
        venueId, orgId,
        reservationsToday, guestsExpected, guestsCheckedIn,
        tablesOccupied, tablesTotal,
        staffScheduled, staffCheckedIn,
        pendingApprovals, openIncidents,
        recentReservations, recentStaff, recentApprovals, recentIncidents,
      });

      setLastRefreshed(new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }));
    } catch (err: any) {
      setError(err?.message || "Failed to load dashboard data");
    } finally {
      setLoading(false);
      loadingRef.current = false;
    }
  }, [venueSlug, supabase]);

  useEffect(() => { loadData(); }, [loadData]);

  // ── Render ──
  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long", year: "numeric", month: "long", day: "numeric",
  });

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-[1600px]">
      {/* ── Header ── */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[#d8aa55]">LIVE VENUE OPERATIONS</p>
          <h1 className="mt-1 text-xl font-bold text-white sm:text-2xl">ORA Command</h1>
          <p className="mt-0.5 text-sm text-[#788080]">Real-time operating overview for {data.venueName || "ORA Club Dubai"}</p>
        </div>
        <div className="flex items-center gap-3">
          {lastRefreshed && <span className="text-[11px] text-[#5d6463]">Updated {lastRefreshed}</span>}
          <button onClick={loadData} disabled={loading} className="rounded-lg border border-[#ffffff1a] bg-[#0b0d0e] px-3 py-1.5 text-[11px] font-medium text-[#788080] hover:border-[#d8aa55]/40 hover:text-white transition-colors disabled:opacity-50">
            {loading ? "..." : "Refresh"}
          </button>
          <button onClick={() => setPanel("quick")} className="rounded-lg bg-[#d8aa55] px-3 py-1.5 text-[11px] font-semibold text-black hover:bg-[#e8ba65] transition-colors">
            + Quick Action
          </button>
          <button onClick={() => setPanel("alerts")} className="relative rounded-lg border border-[#ffffff1a] bg-[#0b0d0e] p-1.5 hover:border-[#d8aa55]/40 transition-colors">
            <svg className="h-4 w-4 text-[#788080]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
            {data.pendingApprovals + data.openIncidents > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#ef4444] text-[9px] font-bold text-white">
                {data.pendingApprovals + data.openIncidents}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* ── Venue Status Banner ── */}
      <VenueBanner venueName={data.venueName || "ORA Club Dubai"} today={today} />

      {/* ── Error State ── */}
      {error && (
        <div className="rounded-xl border border-red-900/40 bg-red-950/20 p-4 text-sm text-red-400">
          {error}
          <button onClick={loadData} className="ml-3 text-[#d8aa55] hover:underline">Retry</button>
        </div>
      )}

      {/* ── Loading ── */}
      {loading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
            {Array.from({ length: 6 }).map((_, i) => <WidgetSkeleton key={i} height={120} />)}
          </div>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2"><WidgetSkeleton height={320} /></div>
            <WidgetSkeleton height={320} />
          </div>
        </div>
      ) : (
        <>
          {/* ── Primary Metrics ── */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
            <MetricCard label="Tonight's Reservations" value={String(data.reservationsToday)} icon="◇" href={`/v/${venueSlug}/reservations`} />
            <MetricCard label="Expected Guests" value={String(data.guestsExpected)} icon="◉" />
            <MetricCard label="Checked In" value={String(data.guestsCheckedIn)} icon="✓" color={data.guestsCheckedIn > 0 ? "#57c98a" : "#d8aa55"} />
            <MetricCard label="Tables" value={`${data.tablesOccupied}/${data.tablesTotal}`} subtitle={data.tablesTotal > 0 ? `${Math.round(data.tablesOccupied / data.tablesTotal * 100)}% occupied` : "No floor plan"} icon="▦" href={`/v/${venueSlug}/floor/live`} />
            <MetricCard label="Staff" value={`${data.staffCheckedIn}/${data.staffScheduled}`} subtitle={data.staffScheduled > 0 ? `${Math.round(data.staffCheckedIn / data.staffScheduled * 100)}% checked in` : "No shifts today"} icon="♙" href={`/v/${venueSlug}/staff/attendance`} />
            <MetricCard label="Approvals" value={String(data.pendingApprovals)} subtitle={data.openIncidents > 0 ? `${data.openIncidents} open incident${data.openIncidents > 1 ? "s" : ""}` : undefined} icon="△" color={data.pendingApprovals + data.openIncidents > 0 ? "#f59e0b" : "#d8aa55"} href={`/v/${venueSlug}/approvals`} />
          </div>

          {/* ── Main Operations Grid ── */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Recent Reservations */}
            <div className="lg:col-span-2 rounded-xl border border-[#ffffff0d] bg-[#0b0d0e] overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-[#ffffff0d]">
                <div>
                  <h3 className="text-sm font-semibold text-white">Tonight's Reservations</h3>
                  <p className="text-xs text-[#788080]">{data.reservationsToday} total · {data.guestsExpected} expected guests</p>
                </div>
                <a href={`/v/${venueSlug}/reservations`} className="text-xs font-medium text-[#d8aa55] hover:text-[#e8ba65] transition-colors">
                  View All →
                </a>
              </div>

              {data.recentReservations.length === 0 ? (
                <div className="p-8 text-center text-sm text-[#5d6463]">
                  No reservations scheduled for this operating period.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#ffffff08] text-[10px] font-semibold uppercase tracking-wider text-[#5d6463]">
                        <th className="px-5 py-3">Guest</th>
                        <th className="px-5 py-3">Time</th>
                        <th className="px-5 py-3">Pax</th>
                        <th className="px-5 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.recentReservations.map((r) => (
                        <tr key={r.id} className="border-b border-[#ffffff08] hover:bg-[#ffffff04] transition-colors">
                          <td className="px-5 py-3 font-medium text-white">{r.guest_name || "Guest"}</td>
                          <td className="px-5 py-3 text-[#788080]">{r.reservation_time ? r.reservation_time.slice(0, 5) : "—"}</td>
                          <td className="px-5 py-3 text-[#788080]">{r.party_size || r.guest_count || "—"}</td>
                          <td className="px-5 py-3">
                            <span className={`inline-block rounded px-2 py-0.5 text-[10px] font-semibold uppercase ${
                              r.status === "confirmed" ? "bg-[#4ade80]/15 text-[#4ade80]" :
                              r.status === "pending" ? "bg-[#f59e0b]/15 text-[#f59e0b]" :
                              r.status === "arrived" || r.status === "seated" ? "bg-[#3b82f6]/15 text-[#3b82f6]" :
                              r.status === "cancelled" ? "bg-[#ef4444]/15 text-[#ef4444]" :
                              "bg-[#ffffff0a] text-[#788080]"
                            }`}>{r.status || "—"}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Staff Widget */}
            <div className="rounded-xl border border-[#ffffff0d] bg-[#0b0d0e] overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-[#ffffff0d]">
                <h3 className="text-sm font-semibold text-white">Staff Tonight</h3>
                <a href={`/v/${venueSlug}/staff`} className="text-xs font-medium text-[#d8aa55] hover:text-[#e8ba65] transition-colors">View All →</a>
              </div>
              {data.staffScheduled === 0 ? (
                <div className="p-6 text-center text-sm text-[#5d6463]">No shifts scheduled for tonight.</div>
              ) : (
                <div className="p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs text-[#788080] px-2">
                    <span>Checked in: <strong className="text-white">{data.staffCheckedIn}</strong></span>
                    <span>Scheduled: <strong className="text-white">{data.staffScheduled}</strong></span>
                  </div>
                  <div className="h-2 rounded-full bg-[#ffffff0a] overflow-hidden">
                    <div className="h-full rounded-full bg-[#57c98a] transition-all" style={{ width: `${data.staffScheduled > 0 ? (data.staffCheckedIn / data.staffScheduled) * 100 : 0}%` }} />
                  </div>
                  <div className="space-y-1 mt-3 max-h-48 overflow-y-auto">
                    {data.recentStaff.map((s) => (
                      <div key={s.id} className="flex items-center justify-between px-2 py-1.5 rounded hover:bg-[#ffffff06]">
                        <div className="flex items-center gap-2">
                          <span className={`h-2 w-2 rounded-full ${s.status === "checked_in" ? "bg-[#57c98a]" : s.status === "late" ? "bg-[#f59e0b]" : "bg-[#5d6463]"}`} />
                          <span className="text-xs text-white">{s.full_name}</span>
                        </div>
                        <span className="text-[10px] text-[#788080]">{s.role}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <div className="border-t border-[#ffffff0d] p-3 flex gap-2">
                <a href={`/v/${venueSlug}/staff/deployment`} className="flex-1 text-center text-[11px] text-[#d8aa55] hover:text-[#e8ba65]">Live Deployment</a>
                <a href={`/v/${venueSlug}/staff/schedule`} className="flex-1 text-center text-[11px] text-[#d8aa55] hover:text-[#e8ba65]">Schedule</a>
              </div>
            </div>
          </div>

          {/* ── Second Row: Approvals & Incidents ── */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {/* Approvals */}
            <div className="rounded-xl border border-[#ffffff0d] bg-[#0b0d0e] overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-[#ffffff0d]">
                <h3 className="text-sm font-semibold text-white">Pending Approvals {data.pendingApprovals > 0 && <span className="ml-2 rounded bg-[#f59e0b]/20 px-1.5 py-0.5 text-[10px] text-[#f59e0b]">{data.pendingApprovals}</span>}</h3>
                <a href={`/v/${venueSlug}/approvals`} className="text-xs font-medium text-[#d8aa55] hover:text-[#e8ba65] transition-colors">Review →</a>
              </div>
              {data.recentApprovals.length === 0 ? (
                <div className="p-6 text-center text-sm text-[#5d6463]">No pending approvals.</div>
              ) : (
                <div className="divide-y divide-[#ffffff08]">
                  {data.recentApprovals.map((a) => (
                    <div key={a.id} className="flex items-center justify-between px-5 py-3">
                      <div>
                        <p className="text-sm text-white">{a.title}</p>
                        <p className="text-xs text-[#788080]">by {a.requested_by} · {new Date(a.created_at).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}</p>
                      </div>
                      <button className="rounded bg-[#d8aa55]/20 px-2.5 py-1 text-[10px] font-medium text-[#d8aa55] hover:bg-[#d8aa55]/30">Review</button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Incidents */}
            <div className="rounded-xl border border-[#ffffff0d] bg-[#0b0d0e] overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-[#ffffff0d]">
                <h3 className="text-sm font-semibold text-white">Open Incidents {data.openIncidents > 0 && <span className="ml-2 rounded bg-[#ef4444]/20 px-1.5 py-0.5 text-[10px] text-[#ef4444]">{data.openIncidents}</span>}</h3>
                <a href={`/v/${venueSlug}/incidents`} className="text-xs font-medium text-[#d8aa55] hover:text-[#e8ba65] transition-colors">Open Log →</a>
              </div>
              {data.recentIncidents.length === 0 ? (
                <div className="p-6 text-center text-sm text-[#5d6463]">No open incidents.</div>
              ) : (
                <div className="divide-y divide-[#ffffff08]">
                  {data.recentIncidents.map((inc) => (
                    <div key={inc.id} className="flex items-center justify-between px-5 py-3">
                      <div className="flex items-center gap-3">
                        <span className={`h-2 w-2 rounded-full ${inc.severity === "critical" ? "bg-[#ef4444]" : inc.severity === "high" ? "bg-[#f59e0b]" : "bg-[#3b82f6]"}`} />
                        <div>
                          <p className="text-sm text-white">{inc.title}</p>
                          <p className="text-xs text-[#788080]">{inc.location} · {new Date(inc.created_at).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}</p>
                        </div>
                      </div>
                      <span className={`rounded px-2 py-0.5 text-[10px] font-semibold uppercase ${
                        inc.severity === "critical" ? "bg-[#ef4444]/15 text-[#ef4444]" :
                        inc.severity === "high" ? "bg-[#f59e0b]/15 text-[#f59e0b]" :
                        "bg-[#3b82f6]/15 text-[#3b82f6]"
                      }`}>{inc.severity}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* ── Links Bar ── */}
          <div className="flex flex-wrap gap-3 rounded-xl border border-[#ffffff0d] bg-[#0b0d0e] px-5 py-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#788080]">Quick Links</span>
            {[
              { label: "Floor Plan Editor", href: `/v/${venueSlug}/floor/editor` },
              { label: "Table Inventory", href: `/v/${venueSlug}/floor/tables` },
              { label: "Guest Directory", href: `/v/${venueSlug}/guests` },
              { label: "Team Directory", href: `/v/${venueSlug}/staff/directory` },
              { label: "Calendar", href: `/v/${venueSlug}/calendar` },
            ].map((link) => (
              <a key={link.href} href={link.href} className="text-xs text-[#d8aa55] hover:text-[#e8ba65] transition-colors">
                {link.label}
              </a>
            ))}
          </div>
        </>
      )}

      {/* ── Panel Drawers ── */}
      {panel === "quick" && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm" onClick={() => setPanel(null)}>
          <aside className="w-full max-w-sm border-l border-[#ffffff1a] bg-[#0b0d0e] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#ffffff0d]">
              <h2 className="text-lg font-bold text-white">Quick Action</h2>
              <button onClick={() => setPanel(null)} className="text-2xl text-[#788080] hover:text-white">×</button>
            </div>
            <div className="grid grid-cols-2 gap-3 p-6">
              {[
                { label: "Add Reservation", href: `/v/${venueSlug}/reservations` },
                { label: "Add Guest", href: `/v/${venueSlug}/guests` },
                { label: "Add Staff", href: `/v/${venueSlug}/staff/team` },
                { label: "Report Incident", href: `/v/${venueSlug}/incidents` },
              ].map((action) => (
                <a
                  key={action.label}
                  href={action.href}
                  className="rounded-lg border border-[#ffffff1a] bg-[#0a0c0c] p-4 text-sm font-medium text-center hover:border-[#d8aa55]/50 hover:text-[#d8aa55] transition-colors"
                  onClick={() => setPanel(null)}
                >
                  {action.label}
                </a>
              ))}
            </div>
          </aside>
        </div>
      )}

      {panel === "alerts" && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm" onClick={() => setPanel(null)}>
          <aside className="w-full max-w-sm border-l border-[#ffffff1a] bg-[#0b0d0e] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#ffffff0d]">
              <h2 className="text-lg font-bold text-white">Notifications</h2>
              <button onClick={() => setPanel(null)} className="text-2xl text-[#788080] hover:text-white">×</button>
            </div>
            <div className="p-6 space-y-4">
              {data.pendingApprovals === 0 && data.openIncidents === 0 ? (
                <p className="text-sm text-[#5d6463]">No pending notifications.</p>
              ) : (
                <>
                  {data.pendingApprovals > 0 && (
                    <a href={`/v/${venueSlug}/approvals`} className="block rounded-lg border border-[#ffffff0d] p-4 hover:bg-[#ffffff06]" onClick={() => setPanel(null)}>
                      <p className="text-sm font-medium text-white">{data.pendingApprovals} pending approval{data.pendingApprovals > 1 ? "s" : ""}</p>
                      <p className="text-xs text-[#788080] mt-1">Review in Approvals</p>
                    </a>
                  )}
                  {data.openIncidents > 0 && (
                    <a href={`/v/${venueSlug}/incidents`} className="block rounded-lg border border-[#ffffff0d] p-4 hover:bg-[#ffffff06]" onClick={() => setPanel(null)}>
                      <p className="text-sm font-medium text-white">{data.openIncidents} open incident{data.openIncidents > 1 ? "s" : ""}</p>
                      <p className="text-xs text-[#788080] mt-1">Open Incident Log</p>
                    </a>
                  )}
                </>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 rounded-lg border border-[#d8aa55]/40 bg-[#111] px-4 py-3 text-sm font-medium text-[#d8aa55] shadow-xl animate-in slide-in-from-right-2">
          ✓ {toast}
        </div>
      )}
    </div>
  );
}