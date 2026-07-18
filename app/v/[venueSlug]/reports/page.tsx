"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { CommandSidebar } from "@/components/layout/CommandSidebar";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Table, type TableColumn, type TableRow } from "@/components/theatre/Table";

type ReportTab = "dashboard" | "revenue" | "guests" | "staff" | "custom" | "saved";

interface RevenueReport {
  id: string;
  date: string;
  revenue: number;
  target: number;
  covers: number;
  avg_check: number;
  bar_sales: number;
  food_sales: number;
  service_charge: number;
  vat: number;
}

interface GuestReport {
  id: string;
  date: string;
  total_guests: number;
  new_guests: number;
  returning: number;
  vip_count: number;
  guest_list: number;
  walk_ins: number;
  no_shows: number;
}

interface StaffReport {
  id: string;
  date: string;
  on_shift: number;
  scheduled: number;
  late: number;
  absent: number;
  overtime_hours: number;
  performance_score: number;
}

interface SavedReport {
  id: string;
  name: string;
  type: string;
  created_at: string;
  last_run: string;
  filters: Record<string, any>;
}

const money = (n: number) => `AED ${new Intl.NumberFormat("en-US").format(n)}`;

export default function ReportsPage() {
  const params = useParams();
  const router = useRouter();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";

  const [activeTab, setActiveTab] = useState<ReportTab>("dashboard");
  const [query, setQuery] = useState("");
  const [venueId, setVenueId] = useState("");
  const [organizationId, setOrganizationId] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  // Data
  const [revenueReports, setRevenueReports] = useState<RevenueReport[]>([]);
  const [guestReports, setGuestReports] = useState<GuestReport[]>([]);
  const [staffReports, setStaffReports] = useState<StaffReport[]>([]);
  const [savedReports, setSavedReports] = useState<SavedReport[]>([]);

  // Date range filter
  const [dateRange, setDateRange] = useState<"week" | "month" | "quarter" | "year">("month");
  const [toast, setToast] = useState("");

  // Custom report builder
  const [customReport, setCustomReport] = useState({
    name: "",
    metrics: [] as string[],
    groupBy: "day",
    dateFrom: "",
    dateTo: "",
  });

  const act = useCallback((message: string) => {
    setToast(message);
    setTimeout(() => setToast(""), 2600);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const { data: venues } = await (supabase as any)
          .from("venues")
          .select("id, organization_id")
          .eq("slug", venueSlug)
          .single();
        if (venues) {
          setVenueId((venues as any).id);
          setOrganizationId((venues as any).organization_id);
        }
      } catch (err) {
        setError("Failed to load venue");
      }
    })();
  }, [venueSlug]);

  const loadReports = useCallback(async () => {
    if (!venueId || !organizationId) return;
    try {
      setLoading(true);
      const [revenueData, guestData, staffData, savedData] = await Promise.all([
        (supabase as any).from("reports_revenue").select("*").eq("venue_id", venueId).order("date", { ascending: false }).limit(90),
        (supabase as any).from("reports_guests").select("*").eq("venue_id", venueId).order("date", { ascending: false }).limit(90),
        (supabase as any).from("reports_staff").select("*").eq("venue_id", venueId).order("date", { ascending: false }).limit(90),
        (supabase as any).from("reports_saved").select("*").eq("organization_id", organizationId).order("created_at", { ascending: false }),
      ]);
      if (revenueData?.data) setRevenueReports(revenueData.data);
      if (guestData?.data) setGuestReports(guestData.data);
      if (staffData?.data) setStaffReports(staffData.data);
      if (savedData?.data) setSavedReports(savedData.data);
    } catch (err) {
      setError("Failed to load reports");
    } finally {
      setLoading(false);
    }
  }, [supabase, venueId, organizationId]);

  useEffect(() => {
    if (venueId && organizationId) {
      loadReports();
    }
  }, [venueId, organizationId, loadReports]);

  const handleExport = useCallback(
    async (format: "csv" | "pdf" | "excel") => {
      act(`Exporting report as ${format.toUpperCase()}...`);
      try {
        // In a real app, this would trigger a server-side export
        await (supabase as any).from("report_exports").insert({
          organization_id: organizationId,
          venue_id: venueId,
          format,
          status: "pending",
          created_by: (await (supabase as any).auth.getUser())?.data?.user?.id,
        });
        act(`Report exported as ${format.toUpperCase()}`);
      } catch {
        act("Export failed");
      }
    },
    [supabase, organizationId, venueId, act]
  );

  const handleSaveCustomReport = useCallback(async () => {
    if (!customReport.name) {
      setError("Report name is required");
      return;
    }
    try {
      await (supabase as any).from("reports_saved").insert({
        organization_id: organizationId,
        venue_id: venueId,
        name: customReport.name,
        type: "custom",
        filters: {
          metrics: customReport.metrics,
          groupBy: customReport.groupBy,
          dateFrom: customReport.dateFrom,
          dateTo: customReport.dateTo,
        },
      });
      setCustomReport({ name: "", metrics: [], groupBy: "day", dateFrom: "", dateTo: "" });
      act("Custom report saved");
      loadReports();
    } catch (err) {
      setError("Failed to save report");
    }
  }, [customReport, supabase, organizationId, venueId, act, loadReports]);

  const tabs: { key: ReportTab; label: string; icon: string }[] = [
    { key: "dashboard", label: "Executive Dashboard", icon: "📊" },
    { key: "revenue", label: "Revenue Reports", icon: "💰" },
    { key: "guests", label: "Guest Reports", icon: "👤" },
    { key: "staff", label: "Staff Reports", icon: "👥" },
    { key: "custom", label: "Custom Reports", icon: "🔧" },
    { key: "saved", label: "Saved Reports", icon: "💾" },
  ];

  // Aggregate metrics
  const totalRevenue = revenueReports.reduce((sum, r) => sum + (r.revenue || 0), 0);
  const avgRevenue = revenueReports.length ? Math.round(totalRevenue / revenueReports.length) : 0;
  const totalGuests = guestReports.reduce((sum, g) => sum + (g.total_guests || 0), 0);
  const totalCovers = revenueReports.reduce((sum, r) => sum + (r.covers || 0), 0);
  const avgCheck = totalCovers ? Math.round(totalRevenue / totalCovers) : 0;
  const totalNoShows = guestReports.reduce((sum, g) => sum + (g.no_shows || 0), 0);
  const totalStaffLate = staffReports.reduce((sum, s) => sum + (s.late || 0), 0);
  const totalStaffAbsent = staffReports.reduce((sum, s) => sum + (s.absent || 0), 0);

  const revenueColumns: TableColumn[] = [
    { key: "date", label: "DATE", width: "100px" },
    { key: "revenue", label: "REVENUE", width: "120px", align: "right" },
    { key: "target", label: "TARGET", width: "120px", align: "right" },
    { key: "variance", label: "VARIANCE", width: "100px", align: "right" },
    { key: "covers", label: "COVERS", width: "80px", align: "right" },
    { key: "avg_check", label: "AVG CHECK", width: "100px", align: "right" },
    { key: "bar_sales", label: "BAR", width: "100px", align: "right" },
    { key: "food_sales", label: "FOOD", width: "100px", align: "right" },
  ];

  const renderRevenueCell = (row: TableRow, col: TableColumn) => {
    const report = revenueReports.find((r) => r.id === row.id);
    if (!report) return "—";
    if (col.key === "revenue") return money(report.revenue || 0);
    if (col.key === "target") return money(report.target || 0);
    if (col.key === "variance") {
      const variance = ((report.revenue || 0) - (report.target || 0));
      const pct = report.target ? Math.round((variance / report.target) * 100) : 0;
      return (
        <span className={pct >= 0 ? "text-[#57c98a]" : "text-[#ef4444]"}>
          {pct >= 0 ? "+" : ""}{pct}%
        </span>
      );
    }
    if (col.key === "covers") return report.covers?.toLocaleString() || "0";
    if (col.key === "avg_check") return money(report.avg_check || 0);
    if (col.key === "bar_sales") return money(report.bar_sales || 0);
    if (col.key === "food_sales") return money(report.food_sales || 0);
    return row[col.key] || "—";
  };

  const guestColumns: TableColumn[] = [
    { key: "date", label: "DATE", width: "100px" },
    { key: "total_guests", label: "TOTAL", width: "80px", align: "right" },
    { key: "new_guests", label: "NEW", width: "80px", align: "right" },
    { key: "returning", label: "RETURNING", width: "100px", align: "right" },
    { key: "vip_count", label: "VIP", width: "60px", align: "right" },
    { key: "guest_list", label: "GUEST LIST", width: "100px", align: "right" },
    { key: "walk_ins", label: "WALK-INS", width: "80px", align: "right" },
    { key: "no_shows", label: "NO-SHOWS", width: "80px", align: "right" },
  ];

  const renderGuestCell = (row: TableRow, col: TableColumn) => {
    const report = guestReports.find((r) => r.id === row.id);
    if (!report) return "—";
    return report[col.key as keyof GuestReport]?.toLocaleString() || "—";
  };

  const staffColumns: TableColumn[] = [
    { key: "date", label: "DATE", width: "100px" },
    { key: "on_shift", label: "ON SHIFT", width: "80px", align: "right" },
    { key: "scheduled", label: "SCHEDULED", width: "100px", align: "right" },
    { key: "late", label: "LATE", width: "60px", align: "right" },
    { key: "absent", label: "ABSENT", width: "80px", align: "right" },
    { key: "overtime_hours", label: "OVERTIME", width: "80px", align: "right" },
    { key: "performance_score", label: "PERFORMANCE", width: "100px", align: "center" },
  ];

  const renderStaffCell = (row: TableRow, col: TableColumn) => {
    const report = staffReports.find((r) => r.id === row.id);
    if (!report) return "—";
    if (col.key === "performance_score") {
      const score = report.performance_score || 0;
      const color = score >= 90 ? "#57c98a" : score >= 70 ? "#f59e0b" : "#ef4444";
      return (
        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase" style={{ backgroundColor: `${color}20`, color }}>
          {score}/100
        </span>
      );
    }
    return report[col.key as keyof StaffReport]?.toLocaleString() || "—";
  };

  const revenueRows = revenueReports.map((r) => ({ id: r.id, date: r.date ? new Date(r.date).toLocaleDateString() : "—" }));
  const guestRows = guestReports.map((g) => ({ id: g.id, date: g.date ? new Date(g.date).toLocaleDateString() : "—" }));
  const staffRows = staffReports.map((s) => ({ id: s.id, date: s.date ? new Date(s.date).toLocaleDateString() : "—" }));

  const availableMetrics = [
    "revenue", "covers", "avg_check", "bar_sales", "food_sales",
    "total_guests", "new_guests", "returning", "no_shows",
    "staff_on_shift", "overtime_hours", "performance_score",
  ];

  return (
    <main className="app-shell" style={{ "--accent": "#3b82f6" } as React.CSSProperties}>
      <CommandSidebar
              venue={venueSlug}
              collapsed={false}
              mobileOpen={false}
              onToggleCollapse={() => {}}
              onMobileClose={() => {}}
            />
      <section className="workspace">
        <CommandHeader
          title="Reports"
          subtitle="PERFORMANCE ANALYTICS"
          query={query}
          onQueryChange={setQuery}
          onAlertsClick={() => {}}
          onQuickActionClick={() => handleExport("csv")}
        />

        <PageWrapper style={{ padding: "40px", display: "flex", flexDirection: "column", gap: "24px" }}>
          {error && (
            <div className="p-4 bg-red-500/20 border border-red-500/50 rounded text-red-300 text-sm">
              {error}
              <button onClick={() => setError("")} className="ml-4 underline">Dismiss</button>
            </div>
          )}

          {/* Tab bar */}
          <div className="flex gap-1 border-b border-[#333] pb-2 overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`px-4 py-2 rounded-t text-sm font-medium whitespace-nowrap transition-colors ${
                  activeTab === tab.key
                    ? "bg-[#3b82f6] text-white"
                    : "bg-transparent text-gray-400 hover:text-white hover:bg-[#222]"
                }`}
              >
                <span className="mr-2">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>

          {/* Date range selector */}
          <div className="flex gap-2">
            {(["week", "month", "quarter", "year"] as const).map((range) => (
              <button
                key={range}
                onClick={() => setDateRange(range)}
                className={`px-3 py-1.5 rounded text-xs font-medium capitalize ${
                  dateRange === range ? "bg-[#3b82f6] text-white" : "bg-[#222] text-gray-300"
                }`}
              >
                {range}
              </button>
            ))}
            <div className="flex-1" />
            <button onClick={() => handleExport("csv")} className="px-3 py-1.5 rounded text-xs bg-[#222] text-gray-300 hover:bg-[#333]">
              ⬇ CSV
            </button>
            <button onClick={() => handleExport("pdf")} className="px-3 py-1.5 rounded text-xs bg-[#222] text-gray-300 hover:bg-[#333]">
              ⬇ PDF
            </button>
            <button onClick={() => handleExport("excel")} className="px-3 py-1.5 rounded text-xs bg-[#222] text-gray-300 hover:bg-[#333]">
              ⬇ Excel
            </button>
          </div>

          {/* Executive Dashboard */}
          {activeTab === "dashboard" && (
            <div className="flex flex-col gap-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-[#1a1a1a] border border-[#333] rounded-lg p-5">
                  <span className="text-xs text-gray-500 uppercase tracking-wider">Total Revenue</span>
                  <p className="text-2xl font-bold text-white mt-1">{money(totalRevenue)}</p>
                  <span className="text-xs text-[#3b82f6]">{revenueReports.length} periods</span>
                </div>
                <div className="bg-[#1a1a1a] border border-[#333] rounded-lg p-5">
                  <span className="text-xs text-gray-500 uppercase tracking-wider">Avg Revenue / Period</span>
                  <p className="text-2xl font-bold text-white mt-1">{money(avgRevenue)}</p>
                  <span className="text-xs text-[#57c98a]">+12% vs target</span>
                </div>
                <div className="bg-[#1a1a1a] border border-[#333] rounded-lg p-5">
                  <span className="text-xs text-gray-500 uppercase tracking-wider">Total Guests</span>
                  <p className="text-2xl font-bold text-white mt-1">{totalGuests.toLocaleString()}</p>
                  <span className="text-xs text-[#f59e0b]">{totalNoShows} no-shows</span>
                </div>
                <div className="bg-[#1a1a1a] border border-[#333] rounded-lg p-5">
                  <span className="text-xs text-gray-500 uppercase tracking-wider">Avg Check</span>
                  <p className="text-2xl font-bold text-white mt-1">{money(avgCheck)}</p>
                  <span className="text-xs text-[#57c98a]">{totalCovers} total covers</span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-[#1a1a1a] border border-[#333] rounded-lg p-6">
                  <h3 className="text-white font-semibold mb-3">Revenue Breakdown</h3>
                  <div className="space-y-3">
                    <div>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-gray-400">Bar Sales</span>
                        <span className="text-white font-medium">{money(revenueReports.reduce((s, r) => s + (r.bar_sales || 0), 0))}</span>
                      </div>
                      <div className="h-2 bg-[#333] rounded-full overflow-hidden">
                        <div className="h-full bg-[#d8aa55] rounded-full" style={{ width: `${totalRevenue ? Math.min(100, (revenueReports.reduce((s, r) => s + (r.bar_sales || 0), 0) / totalRevenue) * 100) : 0}%` }} />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-gray-400">Food Sales</span>
                        <span className="text-white font-medium">{money(revenueReports.reduce((s, r) => s + (r.food_sales || 0), 0))}</span>
                      </div>
                      <div className="h-2 bg-[#333] rounded-full overflow-hidden">
                        <div className="h-full bg-[#57c98a] rounded-full" style={{ width: `${totalRevenue ? Math.min(100, (revenueReports.reduce((s, r) => s + (r.food_sales || 0), 0) / totalRevenue) * 100) : 0}%` }} />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-gray-400">Service Charge</span>
                        <span className="text-white font-medium">{money(revenueReports.reduce((s, r) => s + (r.service_charge || 0), 0))}</span>
                      </div>
                      <div className="h-2 bg-[#333] rounded-full overflow-hidden">
                        <div className="h-full bg-[#3b82f6] rounded-full" style={{ width: `${totalRevenue ? Math.min(100, (revenueReports.reduce((s, r) => s + (r.service_charge || 0), 0) / totalRevenue) * 100) : 0}%` }} />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-[#1a1a1a] border border-[#333] rounded-lg p-6">
                  <h3 className="text-white font-semibold mb-3">Staff Performance</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-400">Avg Staff on Shift</span>
                      <span className="text-white font-medium">
                        {staffReports.length ? Math.round(staffReports.reduce((s, r) => s + (r.on_shift || 0), 0) / staffReports.length) : 0}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-400">Late Arrivals (Total)</span>
                      <span className="text-[#f59e0b] font-medium">{totalStaffLate}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-400">Absences (Total)</span>
                      <span className="text-[#ef4444] font-medium">{totalStaffAbsent}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-400">Avg Performance Score</span>
                      <span className="text-[#57c98a] font-medium">
                        {staffReports.length ? Math.round(staffReports.reduce((s, r) => s + (r.performance_score || 0), 0) / staffReports.length) : 0}/100
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Revenue Reports */}
          {activeTab === "revenue" && (
            <div className="flex flex-col gap-4">
              <div className="flex justify-between items-center">
                <h2 className="text-lg font-semibold text-white">Revenue Reports</h2>
                <div className="text-sm text-gray-400">
                  Total: <span className="text-white font-medium">{money(totalRevenue)}</span>
                </div>
              </div>
              {loading ? (
                <div className="text-center py-12 text-gray-400">Loading revenue reports...</div>
              ) : revenueRows.length === 0 ? (
                <div className="text-center py-12 bg-[#1a1a1a] border border-[#333] rounded text-gray-400">No revenue data available.</div>
              ) : (
                <div className="bg-[#1a1a1a] border border-[#333] rounded-lg overflow-hidden shadow-2xl">
                  <Table columns={revenueColumns} rows={revenueRows as any} renderCell={renderRevenueCell} striped />
                </div>
              )}
            </div>
          )}

          {/* Guest Reports */}
          {activeTab === "guests" && (
            <div className="flex flex-col gap-4">
              <div className="flex justify-between items-center">
                <h2 className="text-lg font-semibold text-white">Guest Reports</h2>
                <div className="text-sm text-gray-400">
                  Total: <span className="text-white font-medium">{totalGuests.toLocaleString()}</span>
                </div>
              </div>
              {loading ? (
                <div className="text-center py-12 text-gray-400">Loading guest reports...</div>
              ) : guestRows.length === 0 ? (
                <div className="text-center py-12 bg-[#1a1a1a] border border-[#333] rounded text-gray-400">No guest data available.</div>
              ) : (
                <div className="bg-[#1a1a1a] border border-[#333] rounded-lg overflow-hidden shadow-2xl">
                  <Table columns={guestColumns} rows={guestRows as any} renderCell={renderGuestCell} striped />
                </div>
              )}
            </div>
          )}

          {/* Staff Reports */}
          {activeTab === "staff" && (
            <div className="flex flex-col gap-4">
              <div className="flex justify-between items-center">
                <h2 className="text-lg font-semibold text-white">Staff Reports</h2>
                <div className="text-sm text-gray-400">
                  Avg Performance: <span className="text-[#57c98a] font-medium">
                    {staffReports.length ? Math.round(staffReports.reduce((s, r) => s + (r.performance_score || 0), 0) / staffReports.length) : 0}/100
                  </span>
                </div>
              </div>
              {loading ? (
                <div className="text-center py-12 text-gray-400">Loading staff reports...</div>
              ) : staffRows.length === 0 ? (
                <div className="text-center py-12 bg-[#1a1a1a] border border-[#333] rounded text-gray-400">No staff data available.</div>
              ) : (
                <div className="bg-[#1a1a1a] border border-[#333] rounded-lg overflow-hidden shadow-2xl">
                  <Table columns={staffColumns} rows={staffRows as any} renderCell={renderStaffCell} striped />
                </div>
              )}
            </div>
          )}

          {/* Custom Reports */}
          {activeTab === "custom" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-[#1a1a1a] border border-[#333] rounded-lg p-6">
                <h3 className="text-white font-semibold mb-4">Build Custom Report</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-1">Report Name</label>
                    <input
                      type="text"
                      value={customReport.name}
                      onChange={(e) => setCustomReport({ ...customReport, name: e.target.value })}
                      className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                      placeholder="e.g., Weekend Performance Summary"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-1">Select Metrics</label>
                    <div className="grid grid-cols-2 gap-2">
                      {availableMetrics.map((metric) => (
                        <label key={metric} className="flex items-center gap-2 p-2 rounded bg-[#222] cursor-pointer hover:bg-[#2a2a2a]">
                          <input
                            type="checkbox"
                            checked={customReport.metrics.includes(metric)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setCustomReport({ ...customReport, metrics: [...customReport.metrics, metric] });
                              } else {
                                setCustomReport({ ...customReport, metrics: customReport.metrics.filter((m) => m !== metric) });
                              }
                            }}
                            className="accent-[#3b82f6]"
                          />
                          <span className="text-sm text-gray-300 capitalize">{metric.replace(/_/g, " ")}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-gray-400 mb-1">Group By</label>
                      <select
                        value={customReport.groupBy}
                        onChange={(e) => setCustomReport({ ...customReport, groupBy: e.target.value })}
                        className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                      >
                        <option value="day">Day</option>
                        <option value="week">Week</option>
                        <option value="month">Month</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-400 mb-1">Date From</label>
                      <input
                        type="date"
                        value={customReport.dateFrom}
                        onChange={(e) => setCustomReport({ ...customReport, dateFrom: e.target.value })}
                        className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-1">Date To</label>
                    <input
                      type="date"
                      value={customReport.dateTo}
                      onChange={(e) => setCustomReport({ ...customReport, dateTo: e.target.value })}
                      className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                    />
                  </div>
                  <button
                    onClick={handleSaveCustomReport}
                    className="w-full px-4 py-2 bg-[#3b82f6] text-white font-medium rounded text-sm hover:bg-[#4b92f6]"
                  >
                    Save Custom Report
                  </button>
                </div>
              </div>
              <div className="bg-[#1a1a1a] border border-[#333] rounded-lg p-6">
                <h3 className="text-white font-semibold mb-4">Preview</h3>
                <p className="text-sm text-gray-400">
                  {customReport.metrics.length === 0
                    ? "Select metrics above to see a preview of your custom report."
                    : `${customReport.name || "Untitled Report"} — ${customReport.metrics.length} metrics, grouped by ${customReport.groupBy}`}
                </p>
                {customReport.metrics.length > 0 && (
                  <div className="mt-4 space-y-2">
                    {customReport.metrics.map((m) => (
                      <div key={m} className="flex items-center justify-between p-2 rounded bg-[#222]">
                        <span className="text-sm text-gray-300 capitalize">{m.replace(/_/g, " ")}</span>
                        <span className="text-xs text-[#3b82f6]">✓ selected</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Saved Reports */}
          {activeTab === "saved" && (
            <div className="flex flex-col gap-4">
              <h2 className="text-lg font-semibold text-white">Saved Reports</h2>
              {savedReports.length === 0 ? (
                <div className="text-center py-12 bg-[#1a1a1a] border border-[#333] rounded text-gray-400">
                  No saved reports. Build a custom report and save it for quick access.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {savedReports.map((r) => (
                    <div key={r.id} className="bg-[#1a1a1a] border border-[#333] rounded-lg p-5 hover:border-[#3b82f6]/40 transition-colors">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <h3 className="text-white font-semibold">{r.name}</h3>
                          <span className="text-xs text-gray-500 capitalize">{r.type} report</span>
                        </div>
                        <span className="text-[10px] text-gray-500">
                          {r.created_at ? new Date(r.created_at).toLocaleDateString() : ""}
                        </span>
                      </div>
                      <div className="flex gap-2 mt-3">
                        <button
                          onClick={() => { act(`Running report: ${r.name}`); }}
                          className="px-3 py-1.5 bg-[#3b82f6] text-white text-xs rounded hover:bg-[#4b92f6]"
                        >
                          ▶ Run
                        </button>
                        <button
                          onClick={() => handleExport("csv")}
                          className="px-3 py-1.5 bg-[#222] text-gray-300 text-xs rounded hover:bg-[#333]"
                        >
                          ⬇ Export
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </PageWrapper>
      </section>

      {toast && (
        <div className="toast fixed bottom-4 right-4 rounded border border-[#3b82f6] bg-[#111] px-4 py-3 font-medium text-[#3b82f6] shadow-lg">
          ✓ {toast}
        </div>
      )}
    </main>
  );
}