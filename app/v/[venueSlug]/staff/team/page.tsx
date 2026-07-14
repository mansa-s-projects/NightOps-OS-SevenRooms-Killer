"use client";

import { useState, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import { CommandSidebar } from "@/components/layout/CommandSidebar";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { getWorkforceStaff } from "@/lib/demo-data";
import type { VenueKey } from "@/lib/types";

export default function TeamDirectoryPage() {
  const params = useParams();
  const router = useRouter();
  const venueSlug = (params?.venueSlug as VenueKey) || "ora";
  const [query, setQuery] = useState("");
  const [selectedDept, setSelectedDept] = useState<string | null>(null);

  const staff = getWorkforceStaff(venueSlug);

  const filteredStaff = useMemo(() => {
    return staff.filter((s) => {
      const matchesQuery =
        query === "" ||
        s.name.toLowerCase().includes(query.toLowerCase()) ||
        s.email.toLowerCase().includes(query.toLowerCase()) ||
        s.phone.includes(query);
      const matchesDept = !selectedDept || s.department === selectedDept;
      return matchesQuery && matchesDept;
    });
  }, [staff, query, selectedDept]);

  const departments = [...new Set(staff.map((s) => s.department))];

  return (
    <main className="app-shell" style={{ "--accent": "#d4a94d" } as React.CSSProperties}>
      <CommandSidebar venue={venueSlug} onVenueChange={(v) => router.push(`/v/${v}/staff/team`)} active="staff" onNavChange={() => {}} />
      <section className="workspace">
        <CommandHeader title="Team Directory" subtitle="COMPLETE STAFF PROFILES" query={query} onQueryChange={setQuery} onAlertsClick={() => {}} onQuickActionClick={() => {}} />

        <div className="page" style={{ padding: "24px 40px", display: "flex", flexDirection: "column", gap: "24px" }}>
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
              {filteredStaff.length} staff members
            </span>
          </div>

          {/* PROFILE GRID */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "16px" }}>
            {filteredStaff.map((member) => (
              <div
                key={member.id}
                style={{
                  padding: "16px",
                  background: "#1a1a1a",
                  border: "1px solid #333",
                  borderRadius: "4px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                  cursor: "pointer",
                  transition: "all 0.2s",
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLDivElement).style.borderColor = "#d4a94d";
                  (e.currentTarget as HTMLDivElement).style.background = "#1a1a1a";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLDivElement).style.borderColor = "#333";
                }}
              >
                {/* Avatar */}
                <div
                  style={{
                    width: "48px",
                    height: "48px",
                    background: "#d4a94d",
                    borderRadius: "4px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#0a0a0a",
                    fontWeight: "700",
                    fontSize: "18px",
                  }}
                >
                  {member.name
                    .split(" ")
                    .map((n) => n[0])
                    .join("")}
                </div>

                {/* Name & Role */}
                <div>
                  <div style={{ fontSize: "13px", fontWeight: "600", color: "#fff" }}>{member.name}</div>
                  <div style={{ fontSize: "11px", color: "#d4a94d", marginTop: "2px" }}>{member.role}</div>
                </div>

                {/* Info */}
                <div style={{ display: "flex", flexDirection: "column", gap: "4px", fontSize: "11px", color: "#6b7280" }}>
                  <div>
                    <span style={{ color: "#788080" }}>ID:</span> {member.employeeCode}
                  </div>
                  <div>
                    <span style={{ color: "#788080" }}>Email:</span> {member.email}
                  </div>
                  <div>
                    <span style={{ color: "#788080" }}>Phone:</span> {member.phone}
                  </div>
                  <div>
                    <span style={{ color: "#788080" }}>Type:</span> {member.employmentType}
                  </div>
                </div>

                {/* Status Badge */}
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    padding: "4px 8px",
                    background: member.status === "checked_in" ? "#c8e6c920" : "#37474f20",
                    color: member.status === "checked_in" ? "#57c98a" : "#6b7280",
                    borderRadius: "3px",
                    fontSize: "10px",
                    fontWeight: "600",
                    alignSelf: "flex-start",
                  }}
                >
                  <span
                    style={{
                      width: "4px",
                      height: "4px",
                      background: member.status === "checked_in" ? "#57c98a" : "#6b7280",
                      borderRadius: "50%",
                    }}
                  />
                  {member.status === "checked_in" ? "On Duty" : "Off Duty"}
                </div>

                {/* Actions */}
                <div style={{ display: "flex", gap: "8px", marginTop: "8px" }}>
                  <button
                    style={{
                      flex: 1,
                      padding: "6px 8px",
                      background: "#d4a94d20",
                      border: "1px solid #d4a94d40",
                      color: "#d4a94d",
                      borderRadius: "3px",
                      fontSize: "11px",
                      fontWeight: "600",
                      cursor: "pointer",
                      transition: "all 0.2s",
                    }}
                    onMouseEnter={(e) => {
                      (e.currentTarget as HTMLButtonElement).style.background = "#d4a94d40";
                    }}
                    onMouseLeave={(e) => {
                      (e.currentTarget as HTMLButtonElement).style.background = "#d4a94d20";
                    }}
                  >
                    View Profile
                  </button>
                  <button
                    style={{
                      flex: 1,
                      padding: "6px 8px",
                      background: "transparent",
                      border: "1px solid #333",
                      color: "#6b7280",
                      borderRadius: "3px",
                      fontSize: "11px",
                      fontWeight: "600",
                      cursor: "pointer",
                      transition: "all 0.2s",
                    }}
                    onMouseEnter={(e) => {
                      (e.currentTarget as HTMLButtonElement).style.borderColor = "#d4a94d";
                      (e.currentTarget as HTMLButtonElement).style.color = "#d4a94d";
                    }}
                    onMouseLeave={(e) => {
                      (e.currentTarget as HTMLButtonElement).style.borderColor = "#333";
                      (e.currentTarget as HTMLButtonElement).style.color = "#6b7280";
                    }}
                  >
                    Edit
                  </button>
                </div>
              </div>
            ))}
          </div>

          {filteredStaff.length === 0 && (
            <div style={{ padding: "40px", textAlign: "center", color: "#6b7280" }}>
              No staff members found matching your criteria.
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
