"use client";

import { useState, useMemo, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { CommandSidebar } from "@/components/layout/CommandSidebar";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { getWorkforceStaff, workforceDepartments } from "@/lib/demo-data";
import type { VenueKey } from "@/lib/types";

interface ScheduleShift {
  id: string;
  staffId: string;
  staffName: string;
  department: string;
  startTime: string;
  endTime: string;
  date: string;
}

type ViewMode = "day" | "week" | "month";

export default function SchedulePage() {
  const params = useParams();
  const router = useRouter();
  const venueSlug = (params?.venueSlug as VenueKey) || "ora";
  const staff = getWorkforceStaff(venueSlug);

  const [viewMode, setViewMode] = useState<ViewMode>("week");
  const [selectedDate, setSelectedDate] = useState(new Date(2026, 6, 13)); // July 13, 2026
  const [selectedDept, setSelectedDept] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [shifts, setShifts] = useState<ScheduleShift[]>([]);
  const [selectedStaff, setSelectedStaff] = useState<string | null>(null);

  const filteredStaff = useMemo(() => {
    return staff.filter((s) => {
      const matchesQuery = query === "" || s.name.toLowerCase().includes(query.toLowerCase());
      const matchesDept = !selectedDept || s.department === selectedDept;
      return matchesQuery && matchesDept;
    });
  }, [staff, query, selectedDept]);

  const departments = [...new Set(staff.map((s) => s.department))];

  const handleDragStart = (e: React.DragEvent<HTMLDivElement>, staffId: string) => {
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("staffId", staffId);
    setSelectedStaff(staffId);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>, date: string, timeSlot: string) => {
    e.preventDefault();
    const staffId = e.dataTransfer.getData("staffId");
    const member = staff.find((s) => s.id === staffId);

    if (member) {
      const newShift: ScheduleShift = {
        id: `shift-${Date.now()}`,
        staffId,
        staffName: member.name,
        department: member.department,
        startTime: timeSlot,
        endTime: getEndTime(timeSlot),
        date,
      };

      setShifts((prev) => [...prev, newShift]);
    }
  };

  const getEndTime = (startTime: string) => {
    const [hours] = startTime.split(":").map(Number);
    const endHours = (hours + 8) % 24;
    return `${String(endHours).padStart(2, "0")}:00`;
  };

  const removeShift = (shiftId: string) => {
    setShifts((prev) => prev.filter((s) => s.id !== shiftId));
  };

  const getWeekDays = () => {
    const days = [];
    const startDate = new Date(selectedDate);
    startDate.setDate(startDate.getDate() - startDate.getDay()); // Start from Sunday

    for (let i = 0; i < 7; i++) {
      const date = new Date(startDate);
      date.setDate(date.getDate() + i);
      days.push(date);
    }
    return days;
  };

  const timeSlots = ["18:00", "19:00", "20:00", "21:00", "22:00", "23:00"];
  const weekDays = getWeekDays();

  const formatDateString = (date: Date) => date.toISOString().split("T")[0];
  const formatDate = (date: Date) => date.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });

  return (
    <main className="app-shell" style={{ "--accent": "#d4a94d" } as React.CSSProperties}>
      <CommandSidebar venue={venueSlug} onVenueChange={(v) => router.push(`/v/${v}/staff/schedule`)} active="staff" onNavChange={() => {}} />
      <section className="workspace">
        <CommandHeader title="Schedule & Rotas" subtitle="SHIFT BUILDER" query={query} onQueryChange={setQuery} onAlertsClick={() => {}} onQuickActionClick={() => {}} />

        <div className="page" style={{ padding: "24px 40px", display: "flex", flexDirection: "column", gap: "24px" }}>
          {/* VIEW MODE TOGGLE */}
          <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
            <div style={{ display: "flex", gap: "4px", background: "#1a1a1a", border: "1px solid #333", borderRadius: "4px", padding: "4px" }}>
              {(["day", "week", "month"] as ViewMode[]).map((mode) => (
                <button
                  key={mode}
                  onClick={() => setViewMode(mode)}
                  style={{
                    padding: "6px 12px",
                    background: viewMode === mode ? "#d4a94d" : "transparent",
                    color: viewMode === mode ? "#0a0a0a" : "#6b7280",
                    border: "none",
                    borderRadius: "3px",
                    fontSize: "11px",
                    fontWeight: "600",
                    textTransform: "uppercase",
                    cursor: "pointer",
                    transition: "all 0.2s",
                  }}
                >
                  {mode}
                </button>
              ))}
            </div>

            <button
              onClick={() => setSelectedDate(new Date())}
              style={{
                padding: "6px 12px",
                background: "#1a1a1a",
                border: "1px solid #333",
                color: "#d4a94d",
                borderRadius: "4px",
                fontSize: "11px",
                fontWeight: "600",
                cursor: "pointer",
              }}
            >
              Today
            </button>

            <span style={{ color: "#6b7280", fontSize: "12px" }}>
              {formatDate(selectedDate)}
            </span>

            <div style={{ marginLeft: "auto", display: "flex", gap: "8px" }}>
              <button
                onClick={() => setShifts([])}
                style={{
                  padding: "6px 12px",
                  background: "#1a1a1a",
                  border: "1px solid #333",
                  color: "#6b7280",
                  borderRadius: "4px",
                  fontSize: "11px",
                  fontWeight: "600",
                  cursor: "pointer",
                }}
              >
                Clear All
              </button>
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
                }}
              >
                Publish Rota
              </button>
            </div>
          </div>

          {/* MAIN LAYOUT */}
          <div style={{ display: "grid", gridTemplateColumns: "240px 1fr", gap: "24px" }}>
            {/* STAFF PANEL */}
            <div>
              <h3 style={{ fontSize: "12px", fontWeight: "600", color: "#d4a94d", marginBottom: "12px", textTransform: "uppercase" }}>
                Available Staff
              </h3>

              <select
                value={selectedDept || ""}
                onChange={(e) => setSelectedDept(e.target.value || null)}
                style={{
                  width: "100%",
                  padding: "6px 8px",
                  background: "#1a1a1a",
                  border: "1px solid #333",
                  borderRadius: "4px",
                  color: "#d4a94d",
                  fontSize: "11px",
                  marginBottom: "12px",
                }}
              >
                <option value="">All Departments</option>
                {departments.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>

              <div style={{ display: "flex", flexDirection: "column", gap: "4px", maxHeight: "600px", overflowY: "auto" }}>
                {filteredStaff.map((member) => (
                  <div
                    key={member.id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, member.id)}
                    style={{
                      padding: "8px 10px",
                      background: selectedStaff === member.id ? "#d4a94d20" : "#1a1a1a",
                      border: `1px solid ${selectedStaff === member.id ? "#d4a94d" : "#333"}`,
                      borderRadius: "4px",
                      cursor: "move",
                      fontSize: "11px",
                      color: "#d4a94d",
                      transition: "all 0.2s",
                    }}
                  >
                    <div style={{ fontWeight: "600" }}>{member.name}</div>
                    <div style={{ fontSize: "10px", color: "#6b7280", marginTop: "2px" }}>{member.role}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* SCHEDULE GRID */}
            <div>
              <div style={{ overflowX: "auto" }}>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: `60px repeat(${viewMode === "week" ? 7 : 1}, 1fr)`,
                    gap: "8px",
                    minWidth: viewMode === "week" ? "1200px" : "400px",
                  }}
                >
                  {/* HEADER ROW */}
                  <div />
                  {(viewMode === "week" ? weekDays : [selectedDate]).map((date) => (
                    <div
                      key={formatDateString(date)}
                      style={{
                        padding: "8px",
                        background: "#1a1a1a",
                        border: "1px solid #333",
                        borderRadius: "4px",
                        textAlign: "center",
                        fontSize: "11px",
                        fontWeight: "600",
                        color: "#d4a94d",
                      }}
                    >
                      {formatDate(date)}
                    </div>
                  ))}

                  {/* TIME SLOTS */}
                  {timeSlots.map((timeSlot) => (
                    <div key={timeSlot} style={{ gridColumn: "1", padding: "8px", fontSize: "10px", color: "#6b7280", textAlign: "center" }}>
                      {timeSlot}
                    </div>
                  ))}

                  {/* SHIFT CELLS */}
                  {timeSlots.map((timeSlot) =>
                    (viewMode === "week" ? weekDays : [selectedDate]).map((date) => {
                      const dateStr = formatDateString(date);
                      const dayShifts = shifts.filter((s) => s.date === dateStr && s.startTime === timeSlot);

                      return (
                        <div
                          key={`${dateStr}-${timeSlot}`}
                          onDragOver={handleDragOver}
                          onDrop={(e) => handleDrop(e, dateStr, timeSlot)}
                          style={{
                            padding: "8px",
                            background: dayShifts.length > 0 ? "#1a1a1a" : "#0a0a0a",
                            border: dayShifts.length > 0 ? "1px solid #d4a94d" : "1px dashed #333",
                            borderRadius: "4px",
                            minHeight: "80px",
                            cursor: "pointer",
                            transition: "all 0.2s",
                            display: "flex",
                            flexDirection: "column",
                            gap: "4px",
                          }}
                          onMouseEnter={(e) => {
                            if (dayShifts.length === 0) {
                              (e.currentTarget as HTMLDivElement).style.borderColor = "#d4a94d";
                            }
                          }}
                          onMouseLeave={(e) => {
                            if (dayShifts.length === 0) {
                              (e.currentTarget as HTMLDivElement).style.borderColor = "#333";
                            }
                          }}
                        >
                          {dayShifts.map((shift) => (
                            <div
                              key={shift.id}
                              style={{
                                padding: "4px 6px",
                                background: "#d4a94d20",
                                border: "1px solid #d4a94d",
                                borderRadius: "3px",
                                fontSize: "9px",
                                color: "#d4a94d",
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                group: "hover",
                              }}
                            >
                              <div>{shift.staffName.split(" ")[0]}</div>
                              <button
                                onClick={() => removeShift(shift.id)}
                                style={{
                                  background: "none",
                                  border: "none",
                                  color: "#ef4444",
                                  cursor: "pointer",
                                  fontSize: "10px",
                                  padding: "0 4px",
                                }}
                              >
                                ✕
                              </button>
                            </div>
                          ))}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* SHIFT SUMMARY */}
          {shifts.length > 0 && (
            <div style={{ padding: "16px", background: "#1a1a1a", border: "1px solid #333", borderRadius: "4px" }}>
              <h3 style={{ fontSize: "12px", fontWeight: "600", color: "#d4a94d", marginBottom: "12px", textTransform: "uppercase" }}>
                Scheduled Shifts ({shifts.length})
              </h3>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: "12px" }}>
                {shifts.map((shift) => (
                  <div key={shift.id} style={{ padding: "12px", background: "#0a0a0a", border: "1px solid #333", borderRadius: "4px", fontSize: "11px" }}>
                    <div style={{ fontWeight: "600", color: "#d4a94d" }}>{shift.staffName}</div>
                    <div style={{ color: "#6b7280", marginTop: "4px" }}>
                      {shift.date} · {shift.startTime}-{shift.endTime}
                    </div>
                    <div style={{ color: "#6b7280", marginTop: "2px", fontSize: "10px" }}>{shift.department}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
