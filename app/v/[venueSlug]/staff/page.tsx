"use client";

import { useState, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import { CommandSidebar } from "@/components/layout/CommandSidebar";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Table, type TableColumn, type TableRow } from "@/components/theatre/Table";
import { getWorkforceStaff, departmentCoverageKPI } from "@/lib/demo-data";
import type { VenueKey } from "@/lib/types";

export default function WorkforceCommandPage() {
  const params = useParams();
  const router = useRouter();
  const venueSlug = (params?.venueSlug as VenueKey) || "ora";
  const [query, setQuery] = useState("");
  const [selectedDept, setSelectedDept] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string | null>(null);

  const staff = getWorkforceStaff(venueSlug);
  const coverageData = useMemo(() => (venueSlug !== "group" ? departmentCoverageKPI[venueSlug] : []) || [], [venueSlug]);

  // Calculate KPIs
  const kpis = useMemo(() => {
    const scheduled = staff.length;
    const checkedIn = staff.filter((s) => s.status !== "absent" && s.status !== "late").length;
    const onFloor = staff.filter((s) => s.status === "on_floor" || s.status === "checked_in").length;
    const late = staff.filter((s) => s.status === "late").length;
    const absent = staff.filter((s) => s.status === "absent").length;
    const onBreak = staff.filter((s) => s.status === "on_break").length;
    const unassigned = staff.filter((s) => !s.assignedZone).length;
    const overtimeRisk = staff.filter((s) => {
      const start = parseInt(s.shiftStart);
      const end = parseInt(s.shiftEnd.split(":")[0]);
      return end > 4 || (end < start);
    }).length;
    const openShiftGaps = coverageData.reduce((acc: number, dept: any) => acc + Math.max(0, (dept as any).shortage), 0);
    const complianceWarnings = 0;

    return {
      scheduled,
      checkedIn,
      onFloor,
      late,
      absent,
      onBreak,
      unassigned,
      overtimeRisk,
      openShiftGaps,
      complianceWarnings,
    };
  }, [staff, coverageData]);

  // Filter staff
  const filteredStaff = useMemo(() => {
    return staff.filter((s) => {
      const matchesQuery =
        query === "" ||
        s.name.toLowerCase().includes(query.toLowerCase()) ||
        s.role.toLowerCase().includes(query.toLowerCase());
      const matchesDept = !selectedDept || s.department === selectedDept;
      const matchesStatus = !selectedStatus || s.status === selectedStatus;
      return matchesQuery && matchesDept && matchesStatus;
    });
  }, [staff, query, selectedDept, selectedStatus]);

  const staffColumns: TableColumn[] = [
    { key: "name", label: "STAFF NAME", width: "180px" },
    { key: "employeeCode", label: "EMPLOYEE ID", width: "100px", align: "center" },
    { key: "department", label: "DEPARTMENT", width: "140px" },
    { key: "role", label: "ROLE", width: "140px" },
    { key: "employmentType", label: "TYPE", width: "100px", align: "center" },
    { key: "shiftStart", label: "SHIFT TIME", width: "120px", align: "center" },
    { key: "checkInTime", label: "CHECK-IN", width: "100px", align: "center" },
    { key: "assignedZone", label: "ZONE", width: "120px" },
    { key: "status", label: "STATUS", width: "110px", align: "center" },
    { key: "manager", label: "MANAGER", width: "140px" },
    { key: "actions", label: "", width: "60px", align: "center" },
  ];

  const renderStaffCell = (row: TableRow, column: TableColumn) => {
    if (column.key === "name") {
      return <span className="font-semibold text-white">{row.name}</span>;
    }
    if (column.key === "status") {
      const statusColors: Record<string, { bg: string; text: string; label: string }> = {
        scheduled: { bg: "#37474f20", text: "#6b7280", label: "Scheduled" },
        confirmed: { bg: "#e3f2fd20", text: "#3b82f6", label: "Confirmed" },
        checked_in: { bg: "#c8e6c920", text: "#57c98a", label: "Checked In" },
        on_floor: { bg: "#c8e6c920", text: "#57c98a", label: "On Floor" },
        on_break: { bg: "#fff3cd20", text: "#f59e0b", label: "On Break" },
        late: { bg: "#ffebee20", text: "#ef4444", label: "Late" },
        absent: { bg: "#ffebee20", text: "#ef4444", label: "Absent" },
      };
      const status = statusColors[row.status as string] || statusColors.scheduled;
      return (
        <div
          className="inline-flex items-center gap-2 px-2 py-0.5 rounded text-xs font-semibold uppercase tracking-wider"
          style={{ backgroundColor: status.bg, color: status.text }}
        >
          <span className="inline-block w-2 h-2 rounded-full" style={{ background: status.text }}></span>
          {status.label}
        </div>
      );
    }
    if (column.key === "actions") {
      return (
        <button className="text-gray-500 hover:text-white transition-colors text-sm">
          •••
        </button>
      );
    }
    return row[column.key] || "—";
  };

  const coverageColumns: TableColumn[] = [
    { key: "department", label: "DEPARTMENT", width: "160px" },
    { key: "required", label: "REQUIRED", width: "100px", align: "center" },
    { key: "scheduled", label: "SCHEDULED", width: "100px", align: "center" },
    { key: "checkedIn", label: "CHECKED IN", width: "110px", align: "center" },
    { key: "shortage", label: "SHORTAGE", width: "100px", align: "center" },
    { key: "coverage", label: "COVERAGE", width: "110px", align: "center" },
    { key: "status", label: "STATUS", width: "100px", align: "center" },
  ];

  const renderCoverageCell = (row: TableRow, column: TableColumn) => {
    if (column.key === "status") {
      const status = row.shortage > 0 ? (row.shortage > 1 ? "critical" : "warning") : "covered";
      const statusDisplay = {
        covered: { text: "Covered", bg: "#c8e6c920", color: "#57c98a" },
        warning: { text: "Warning", bg: "#fff3cd20", color: "#f59e0b" },
        critical: { text: "Critical", bg: "#ffebee20", color: "#ef4444" },
      };
      const display = statusDisplay[status];
      return (
        <div
          className="inline-flex items-center gap-2 px-2 py-0.5 rounded text-xs font-semibold uppercase"
          style={{ backgroundColor: display.bg, color: display.color }}
        >
          {display.text}
        </div>
      );
    }
    if (column.key === "coverage") {
      const coverage = Math.round(((row.checkedIn as number) / (row.required as number)) * 100);
      return <span className="font-mono">{coverage}%</span>;
    }
    if (column.key === "shortage") {
      const shortage = row.shortage as number;
      return (
        <span className={shortage > 0 ? "text-red-400 font-semibold" : "text-green-400"}>
          {shortage > 0 ? `−${shortage}` : "0"}
        </span>
      );
    }
    return row[column.key];
  };

  const departments = [...new Set(staff.map((s) => s.department))];
  const statuses = [
    { value: "checked_in", label: "Checked In" },
    { value: "on_floor", label: "On Floor" },
    { value: "on_break", label: "On Break" },
    { value: "late", label: "Late" },
    { value: "absent", label: "Absent" },
    { value: "scheduled", label: "Scheduled" },
  ];

  return (
    <main className="app-shell" style={{ "--accent": "#d4a94d" } as React.CSSProperties}>
      <CommandSidebar venue={venueSlug} onVenueChange={(v) => router.push(`/v/${v}/staff`)} active="staff" onNavChange={() => {}} />
      <section className="workspace">
        <CommandHeader title="Workforce Command" subtitle="LIVE OPERATIONAL DASHBOARD" query={query} onQueryChange={setQuery} onAlertsClick={() => {}} onQuickActionClick={() => {}} />

        <PageWrapper style={{ padding: "24px 40px", display: "flex", flexDirection: "column", gap: "32px" }}>
          {/* KPI STRIP */}
          <div className="kpi-strip" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: "12px" }}>
            <KPICard title="Scheduled" value={kpis.scheduled} icon="📋" color="#d4a94d" />
            <KPICard title="Checked In" value={kpis.checkedIn} icon="✓" color="#57c98a" />
            <KPICard title="On Floor" value={kpis.onFloor} icon="♙" color="#3b82f6" />
            <KPICard title="Late" value={kpis.late} icon="⏱" color="#f59e0b" />
            <KPICard title="Absent" value={kpis.absent} icon="✕" color="#ef4444" />
            <KPICard title="On Break" value={kpis.onBreak} icon="☕" color="#a78bfa" />
            <KPICard title="Unassigned" value={kpis.unassigned} icon="❌" color="#6b7280" />
            <KPICard title="Overtime Risk" value={kpis.overtimeRisk} icon="⚡" color="#ec4899" />
            <KPICard title="Coverage Gaps" value={kpis.openShiftGaps} icon="△" color="#ef4444" />
            <KPICard title="Warnings" value={kpis.complianceWarnings} icon="⚠" color="#f59e0b" />
          </div>

          {/* DEPARTMENT COVERAGE */}
          <div>
            <h2 style={{ fontSize: "14px", fontWeight: "600", color: "#d4a94d", marginBottom: "12px", textTransform: "uppercase", letterSpacing: "0.5px" }}>
              Department Coverage Live
            </h2>
            <div className="bg-[#1a1a1a] border border-[#333] rounded-lg overflow-hidden shadow-2xl">
              <Table columns={coverageColumns} rows={coverageData.map((c: any, i: number) => ({ id: `coverage-${i}`, ...c, checkedIn: c.checkedIn }))} renderCell={renderCoverageCell} striped />
            </div>
          </div>

          {/* FILTERS */}
          <div style={{ display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" }}>
            <select
              value={selectedDept || ""}
              onChange={(e) => setSelectedDept(e.target.value || null)}
              style={{
                padding: "6px 10px",
                background: "#1a1a1a",
                border: "1px solid #333",
                borderRadius: "4px",
                color: "#d4a94d",
                fontSize: "12px",
              }}
            >
              <option value="">All Departments</option>
              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>

            <select
              value={selectedStatus || ""}
              onChange={(e) => setSelectedStatus(e.target.value || null)}
              style={{
                padding: "6px 10px",
                background: "#1a1a1a",
                border: "1px solid #333",
                borderRadius: "4px",
                color: "#d4a94d",
                fontSize: "12px",
              }}
            >
              <option value="">All Statuses</option>
              {statuses.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>

            <span style={{ color: "#6b7280", fontSize: "12px" }}>
              {filteredStaff.length} of {staff.length} staff
            </span>
          </div>

          {/* STAFF ROSTER TABLE */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
              <h2 style={{ fontSize: "14px", fontWeight: "600", color: "#d4a94d", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                Staff Roster
              </h2>
              <button
                style={{
                  padding: "6px 12px",
                  background: "#d4a94d",
                  color: "#0a0a0a",
                  border: "none",
                  borderRadius: "4px",
                  fontSize: "11px",
                  fontWeight: "600",
                  cursor: "pointer",
                  textTransform: "uppercase",
                }}
              >
                Export Shift Sheet
              </button>
            </div>
            <div className="bg-[#1a1a1a] border border-[#333] rounded-lg overflow-hidden shadow-2xl">
              <Table columns={staffColumns} rows={filteredStaff} renderCell={renderStaffCell} striped />
            </div>
          </div>
        </PageWrapper>
      </section>
    </main>
  );
}

interface KPICardProps {
  title: string;
  value: number;
  icon: string;
  color: string;
}

function KPICard({ title, value, icon, color }: KPICardProps) {
  return (
    <div
      style={{
        padding: "16px 12px",
        background: "#1a1a1a",
        border: `1px solid ${color}33`,
        borderRadius: "4px",
        display: "flex",
        flexDirection: "column",
        gap: "8px",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
        <span style={{ fontSize: "14px" }}>{icon}</span>
        <span style={{ fontSize: "10px", color: "#6b7280", textTransform: "uppercase", fontWeight: "600" }}>{title}</span>
      </div>
      <div style={{ fontSize: "20px", fontWeight: "700", color }}>{value}</div>
    </div>
  );
}
