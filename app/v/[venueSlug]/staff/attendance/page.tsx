"use client";

import { useState, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import { CommandSidebar } from "@/components/layout/CommandSidebar";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { Table, type TableColumn, type TableRow } from "@/components/theatre/Table";
import { getWorkforceStaff } from "@/lib/demo-data";
import type { VenueKey } from "@/lib/types";

interface AttendanceRecord {
  id: string;
  staffId: string;
  staffName: string;
  employeeCode: string;
  department: string;
  role: string;
  shiftStart: string;
  shiftEnd: string;
  checkedIn: string | null;
  checkedOut: string | null;
  lateMinutes: number;
  status: "on_time" | "late" | "absent" | "checked_in" | "checked_out";
}

type Tab = "live" | "today" | "corrections";

export default function AttendancePage() {
  const params = useParams();
  const router = useRouter();
  const venueSlug = (params?.venueSlug as VenueKey) || "ora";
  const staff = getWorkforceStaff(venueSlug);

  const [query, setQuery] = useState("");
  const [activeTab, setActiveTab] = useState<Tab>("live");
  const [selectedDept, setSelectedDept] = useState<string | null>(null);
  const [correctionModal, setCorrectionModal] = useState<{ staffId: string; staffName: string } | null>(null);
  const [correctionReason, setCorrectionReason] = useState("");
  const [clockInPIN, setClockInPIN] = useState("");
  const [showPINEntry, setShowPINEntry] = useState(false);

  // Generate mock attendance records from staff data
  const attendanceRecords: AttendanceRecord[] = staff.map((member, idx) => {
    const isAbsent = member.status === "absent";
    const isLate = member.status === "late";
    const checkedIn = isAbsent ? null : member.checkInTime;
    const lateMinutes = isLate ? Math.floor(Math.random() * 45) + 15 : 0;

    return {
      id: `attendance-${idx}`,
      staffId: member.id,
      staffName: member.name,
      employeeCode: member.employeeCode,
      department: member.department,
      role: member.role,
      shiftStart: member.shiftStart,
      shiftEnd: member.shiftEnd,
      checkedIn,
      checkedOut: null,
      lateMinutes,
      status: isAbsent ? "absent" : isLate ? "late" : checkedIn ? "checked_in" : "on_time",
    };
  });

  // Apply filters
  const filteredRecords = useMemo(() => {
    return attendanceRecords.filter((record) => {
      const matchesQuery =
        query === "" ||
        record.staffName.toLowerCase().includes(query.toLowerCase()) ||
        record.employeeCode.toLowerCase().includes(query.toLowerCase());
      const matchesDept = !selectedDept || record.department === selectedDept;
      return matchesQuery && matchesDept;
    });
  }, [attendanceRecords, query, selectedDept]);

  // Tab-specific data
  const liveRecords = filteredRecords.filter((r) => r.checkedIn !== null);
  const absenceRecords = filteredRecords.filter((r) => r.status === "absent");
  const lateRecords = filteredRecords.filter((r) => r.status === "late");

  const departments = [...new Set(staff.map((s) => s.department))];

  const handleClockIn = (staffId: string) => {
    setShowPINEntry(true);
  };

  const submitClockIn = () => {
    // In real system, verify PIN and call API
    if (clockInPIN.length === 4) {
      setShowPINEntry(false);
      setClockInPIN("");
      alert("Clocked in successfully!");
    } else {
      alert("Invalid PIN");
    }
  };

  const handleCorrection = (record: AttendanceRecord) => {
    setCorrectionModal({ staffId: record.staffId, staffName: record.staffName });
  };

  const submitCorrection = () => {
    if (correctionReason) {
      setCorrectionModal(null);
      setCorrectionReason("");
      alert("Attendance correction submitted for approval");
    }
  };

  // Table columns
  const attendanceColumns: TableColumn[] = [
    { key: "staffName", label: "STAFF NAME", width: "160px" },
    { key: "employeeCode", label: "EMPLOYEE ID", width: "110px", align: "center" },
    { key: "department", label: "DEPARTMENT", width: "130px" },
    { key: "role", label: "ROLE", width: "130px" },
    { key: "shiftStart", label: "SHIFT", width: "100px", align: "center" },
    { key: "checkedIn", label: "CHECKED IN", width: "110px", align: "center" },
    { key: "lateMinutes", label: "LATE", width: "80px", align: "center" },
    { key: "status", label: "STATUS", width: "110px", align: "center" },
    { key: "actions", label: "", width: "80px", align: "center" },
  ];

  const renderCell = (row: TableRow, column: TableColumn) => {
    const record = row as unknown as AttendanceRecord;

    if (column.key === "status") {
      const statusColors: Record<string, { bg: string; text: string; label: string }> = {
        on_time: { bg: "#c8e6c920", text: "#57c98a", label: "On Time" },
        checked_in: { bg: "#c8e6c920", text: "#57c98a", label: "Checked In" },
        late: { bg: "#fff3cd20", text: "#f59e0b", label: "Late" },
        absent: { bg: "#ffebee20", text: "#ef4444", label: "Absent" },
        checked_out: { bg: "#3b82f620", text: "#3b82f6", label: "Checked Out" },
      };
      const status = statusColors[record.status] || statusColors.on_time;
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

    if (column.key === "lateMinutes") {
      if (record.lateMinutes === 0) {
        return <span style={{ color: "#57c98a" }}>—</span>;
      }
      return <span style={{ color: "#f59e0b", fontWeight: "600" }}>+{record.lateMinutes}m</span>;
    }

    if (column.key === "actions") {
      return (
        <button
          onClick={() => handleCorrection(record)}
          style={{
            padding: "4px 8px",
            background: "#1a1a1a",
            border: "1px solid #333",
            color: "#d4a94d",
            borderRadius: "3px",
            fontSize: "10px",
            cursor: "pointer",
            fontWeight: "600",
          }}
        >
          Correct
        </button>
      );
    }

    return row[column.key];
  };

  return (
    <main className="app-shell" style={{ "--accent": "#d4a94d" } as React.CSSProperties}>
      <CommandSidebar venue={venueSlug} onVenueChange={(v) => router.push(`/v/${v}/staff/attendance`)} active="staff" onNavChange={() => {}} />
      <section className="workspace">
        <CommandHeader title="Attendance" subtitle="CLOCK IN & CORRECTIONS" query={query} onQueryChange={setQuery} onAlertsClick={() => {}} onQuickActionClick={() => {}} />

        <div className="page" style={{ padding: "24px 40px", display: "flex", flexDirection: "column", gap: "24px" }}>
          {/* TABS */}
          <div style={{ display: "flex", gap: "12px", borderBottom: "1px solid #333", paddingBottom: "12px" }}>
            {(["live", "today", "corrections"] as Tab[]).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                style={{
                  padding: "8px 16px",
                  background: "transparent",
                  border: "none",
                  borderBottom: activeTab === tab ? "2px solid #d4a94d" : "none",
                  color: activeTab === tab ? "#d4a94d" : "#6b7280",
                  fontSize: "12px",
                  fontWeight: "600",
                  textTransform: "uppercase",
                  cursor: "pointer",
                  transition: "all 0.2s",
                }}
              >
                {tab === "live" && `Live (${liveRecords.length})`}
                {tab === "today" && `Today's Summary`}
                {tab === "corrections" && `Corrections Pending`}
              </button>
            ))}
          </div>

          {/* FILTERS */}
          <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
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

            <span style={{ color: "#6b7280", fontSize: "12px" }}>
              {filteredRecords.length} of {attendanceRecords.length} staff
            </span>
          </div>

          {/* LIVE TAB */}
          {activeTab === "live" && (
            <div>
              <div style={{ marginBottom: "12px" }}>
                <h3 style={{ fontSize: "13px", fontWeight: "600", color: "#d4a94d", textTransform: "uppercase" }}>
                  Currently Checked In: {liveRecords.length} / {attendanceRecords.length}
                </h3>
              </div>
              <div className="bg-[#1a1a1a] border border-[#333] rounded-lg overflow-hidden shadow-2xl">
                <Table columns={attendanceColumns} rows={liveRecords} renderCell={renderCell} striped />
              </div>
            </div>
          )}

          {/* TODAY'S SUMMARY TAB */}
          {activeTab === "today" && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "16px" }}>
              <SummaryCard
                title="Expected"
                value={attendanceRecords.length}
                icon="📋"
                color="#d4a94d"
              />
              <SummaryCard
                title="Checked In"
                value={liveRecords.length}
                icon="✓"
                color="#57c98a"
                percentage={Math.round((liveRecords.length / attendanceRecords.length) * 100)}
              />
              <SummaryCard
                title="Late"
                value={lateRecords.length}
                icon="⏱"
                color="#f59e0b"
              />
              <SummaryCard
                title="Absent"
                value={absenceRecords.length}
                icon="✕"
                color="#ef4444"
              />
            </div>
          )}

          {/* CORRECTIONS TAB */}
          {activeTab === "corrections" && (
            <div>
              <p style={{ color: "#6b7280", fontSize: "12px", marginBottom: "16px" }}>
                Submitted corrections waiting for manager approval
              </p>
              <div style={{ background: "#1a1a1a", border: "1px solid #333", borderRadius: "4px", padding: "20px", textAlign: "center", color: "#6b7280" }}>
                No pending corrections
              </div>
            </div>
          )}
        </div>
      </section>

      {/* PIN ENTRY MODAL */}
      {showPINEntry && (
        <div style={{ position: "fixed", inset: 0, zIndex: 50, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.8)", backdropFilter: "blur(4px)" }}>
          <div style={{ width: "100%", maxWidth: "320px", background: "#1a1a1a", borderRadius: "8px", border: "1px solid #333", padding: "24px", display: "flex", flexDirection: "column", gap: "16px" }}>
            <h2 style={{ fontSize: "16px", fontWeight: "600", color: "#fff" }}>Clock In</h2>
            <p style={{ fontSize: "12px", color: "#6b7280" }}>Enter your 4-digit PIN</p>
            <input
              type="password"
              maxLength={4}
              value={clockInPIN}
              onChange={(e) => setClockInPIN(e.target.value.replace(/\D/g, ""))}
              placeholder="••••"
              style={{
                padding: "8px 12px",
                background: "#0a0a0a",
                border: "1px solid #333",
                borderRadius: "4px",
                color: "#d4a94d",
                fontSize: "24px",
                textAlign: "center",
                letterSpacing: "8px",
              }}
            />
            <div style={{ display: "flex", gap: "8px" }}>
              <button
                onClick={() => { setShowPINEntry(false); setClockInPIN(""); }}
                style={{ flex: 1, padding: "8px 12px", background: "#1a1a1a", border: "1px solid #333", color: "#6b7280", borderRadius: "4px", fontSize: "12px", fontWeight: "600", cursor: "pointer" }}
              >
                Cancel
              </button>
              <button
                onClick={submitClockIn}
                style={{ flex: 1, padding: "8px 12px", background: "#d4a94d", color: "#0a0a0a", border: "none", borderRadius: "4px", fontSize: "12px", fontWeight: "600", cursor: "pointer" }}
              >
                Submit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CORRECTION MODAL */}
      {correctionModal && (
        <div style={{ position: "fixed", inset: 0, zIndex: 50, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.8)", backdropFilter: "blur(4px)" }}>
          <div style={{ width: "100%", maxWidth: "400px", background: "#1a1a1a", borderRadius: "8px", border: "1px solid #333", padding: "24px", display: "flex", flexDirection: "column", gap: "16px" }}>
            <h2 style={{ fontSize: "16px", fontWeight: "600", color: "#fff" }}>Attendance Correction</h2>
            <p style={{ fontSize: "12px", color: "#6b7280" }}>{correctionModal.staffName}</p>
            <textarea
              value={correctionReason}
              onChange={(e) => setCorrectionReason(e.target.value)}
              placeholder="Reason for correction..."
              style={{
                padding: "8px 12px",
                background: "#0a0a0a",
                border: "1px solid #333",
                borderRadius: "4px",
                color: "#d4a94d",
                fontSize: "12px",
                minHeight: "80px",
                resize: "none",
              }}
            />
            <div style={{ display: "flex", gap: "8px" }}>
              <button
                onClick={() => { setCorrectionModal(null); setCorrectionReason(""); }}
                style={{ flex: 1, padding: "8px 12px", background: "#1a1a1a", border: "1px solid #333", color: "#6b7280", borderRadius: "4px", fontSize: "12px", fontWeight: "600", cursor: "pointer" }}
              >
                Cancel
              </button>
              <button
                onClick={submitCorrection}
                style={{ flex: 1, padding: "8px 12px", background: "#d4a94d", color: "#0a0a0a", border: "none", borderRadius: "4px", fontSize: "12px", fontWeight: "600", cursor: "pointer" }}
              >
                Submit
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

interface SummaryCardProps {
  title: string;
  value: number;
  icon: string;
  color: string;
  percentage?: number;
}

function SummaryCard({ title, value, icon, color, percentage }: SummaryCardProps) {
  return (
    <div
      style={{
        padding: "16px",
        background: "#1a1a1a",
        border: `1px solid ${color}33`,
        borderRadius: "4px",
        display: "flex",
        flexDirection: "column",
        gap: "8px",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
        <span style={{ fontSize: "20px" }}>{icon}</span>
        <span style={{ fontSize: "11px", color: "#6b7280", textTransform: "uppercase", fontWeight: "600" }}>{title}</span>
      </div>
      <div style={{ fontSize: "24px", fontWeight: "700", color }}>
        {value}
        {percentage && <span style={{ fontSize: "14px", color: "#6b7280", marginLeft: "8px" }}>({percentage}%)</span>}
      </div>
    </div>
  );
}
