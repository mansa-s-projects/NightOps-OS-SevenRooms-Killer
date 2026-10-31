"use client";

import { useState, useMemo, useCallback, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";

import { CommandHeader } from "@/components/layout/CommandHeader";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { AddStaffModal } from "@/components/staff/AddStaffModal";
import { StaffRepository } from "@/lib/repositories/staff";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import type { WorkforceStaffMember, VenueKey } from "@/lib/types";
import type { StaffCreateInput, StaffUpdateInput } from "@/lib/repositories/staff";

export default function TeamDirectoryPage() {
  const params = useParams();
  const router = useRouter();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as VenueKey) || "ora";
  const [query, setQuery] = useState("");
  const [selectedDept, setSelectedDept] = useState<string | null>(null);
  const [staff, setStaff] = useState<WorkforceStaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<WorkforceStaffMember | null>(null);
  const [toast, setToast] = useState("");
  const [orgId, setOrgId] = useState<string | null>(null);
  const [venueId, setVenueId] = useState<string | null>(null);

  // Invite flow state
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteName, setInviteName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRoleId, setInviteRoleId] = useState("");
  const [inviteRoles, setInviteRoles] = useState<{ id: string; label: string }[]>([]);
  const [inviteSending, setInviteSending] = useState(false);

  // CSV import flow state
  const [importingCsv, setImportingCsv] = useState(false);

  // Load staff data and resolve orgId for role dropdown
  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const [staffData, venueRes, rolesRes] = await Promise.all([
          StaffRepository.list(venueSlug, supabase),
          (supabase as any).from("venues").select("id, organization_id").eq("slug", venueSlug).single(),
          (supabase as any)
            .from("roles")
            .select("id, label, key")
            .order("label", { ascending: true }),
        ]);
        setStaff(staffData);
        if (venueRes.data) {
          setOrgId(venueRes.data.organization_id);
          setVenueId(venueRes.data.id);
        }
        if (rolesRes.data) {
          setInviteRoles(rolesRes.data.map((r: any) => ({ id: r.id, label: r.label || r.key })));
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load data");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [venueSlug, supabase]);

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

  const handleAddClick = () => {
    setEditingStaff(null);
    setIsModalOpen(true);
  };

  const handleEditClick = (member: WorkforceStaffMember) => {
    setEditingStaff(member);
    setIsModalOpen(true);
  };

  const handleSave = useCallback(
    async (input: StaffCreateInput | (StaffUpdateInput & { id: string })) => {
      try {
        if ("id" in input && input.id) {
          // Update
          await StaffRepository.update(input.id, input, venueSlug, supabase);
          setStaff((prev) =>
            prev.map((s) =>
              s.id === input.id ? { ...s, ...input } : s
            )
          );
          setToast("Staff member updated successfully");
        } else {
          // Create
          const newStaff = await StaffRepository.create(
            input as StaffCreateInput,
            venueSlug,
            supabase
          );
          setStaff((prev) => [...prev, newStaff]);
          setToast("Staff member created successfully");
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to save staff");
      }
    },
    [venueSlug, supabase]
  );

  const handleDeleteClick = async (member: WorkforceStaffMember) => {
    if (!confirm(`Delete ${member.name}? This action cannot be undone.`)) {
      return;
    }

    try {
      await StaffRepository.delete(member.id, venueSlug, supabase);
      setStaff((prev) => prev.filter((s) => s.id !== member.id));
      setToast("Staff member deleted successfully");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete staff");
    }
  };

  const sendInvite = async () => {
    if (!orgId) {
      setError("Organization not resolved — cannot send invite");
      return;
    }
    if (!inviteName.trim() || !inviteEmail.trim()) {
      setError("Name and email are required for an invitation");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inviteEmail.trim())) {
      setError("Please enter a valid email address");
      return;
    }
    setInviteSending(true);
    setError("");
    try {
      const res = await fetch("/api/invitations/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizationId: orgId,
          staffName: inviteName.trim(),
          staffEmail: inviteEmail.trim(),
          roleId: inviteRoleId,
          venueIds: venueId ? [venueId] : [],
          expiresInDays: 7,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || `Invite failed (${res.status})`);
      setToast(`Invitation sent to ${inviteEmail.trim()}`);
      setInviteOpen(false);
      setInviteName("");
      setInviteEmail("");
      setInviteRoleId("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send invitation");
    } finally {
      setInviteSending(false);
    }
  };

  const importCsv = async (file: File) => {
    const text = await file.text();
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) {
      setError("CSV must contain a header row followed by staff rows (name,email,phone,department,role)");
      return;
    }
    const header = lines[0].toLowerCase().split(",").map((h) => h.trim());
    const nameIdx = Math.max(header.indexOf("name"), header.indexOf("full_name"));
    const emailIdx = header.indexOf("email");
    const phoneIdx = header.indexOf("phone");
    const deptIdx = header.indexOf("department");
    const roleIdx = header.indexOf("role");
    const typeIdx = header.indexOf("employment_type");
    const hireIdx = header.indexOf("hire_date");
    if (nameIdx < 0 || emailIdx < 0) {
      setError("CSV requires at least 'name' and 'email' columns");
      return;
    }

    setImportingCsv(true);
    setError("");
    let created = 0;
    let failed = 0;
    for (let i = 1; i < lines.length; i++) {
      const cells = lines[i].split(",").map((c) => c.trim());
      const name = cells[nameIdx];
      const email = cells[emailIdx] || "";
      if (!name) {
        failed++;
        continue;
      }
      try {
        await StaffRepository.create(
          {
            name,
            email,
            phone: phoneIdx >= 0 ? cells[phoneIdx] || "" : "",
            department: deptIdx >= 0 ? cells[deptIdx] || "unassigned" : "unassigned",
            role: roleIdx >= 0 ? cells[roleIdx] || "Staff" : "Staff",
            employmentType:
              typeIdx >= 0 && ["full_time", "part_time", "temporary", "contractor", "performer"].includes(cells[typeIdx])
                ? (cells[typeIdx] as WorkforceStaffMember["employmentType"])
                : "full_time",
            hireDate: hireIdx >= 0 ? cells[hireIdx] || "" : "",
          },
          venueSlug,
          supabase
        );
        created++;
      } catch {
        failed++;
      }
    }
    setImportingCsv(false);
    if (created > 0) {
      setToast(`Imported ${created} staff member${created === 1 ? "" : "s"}${failed ? ` (${failed} skipped)` : ""}`);
      const refreshed = await StaffRepository.list(venueSlug, supabase);
      setStaff(refreshed);
    } else {
      setError(failed > 0 ? `No rows imported (${failed} failed)` : "No valid rows found in CSV");
    }
  };

  return (
    <>
      <section className="workspace">
        <CommandHeader title="Team Directory" subtitle="COMPLETE STAFF PROFILES" query={query} onQueryChange={setQuery} onAlertsClick={() => {}} onQuickActionClick={handleAddClick} />

        <PageWrapper style={{ padding: "24px 40px", display: "flex", flexDirection: "column", gap: "24px" }}>
          {error && (
            <div style={{ padding: "12px", background: "#ef444420", border: "1px solid #ef4444", borderRadius: "4px", color: "#ef4444", fontSize: "12px" }}>
              {error}
            </div>
          )}

          {toast && (
            <div style={{ padding: "12px", background: "#57c98a20", border: "1px solid #57c98a", borderRadius: "4px", color: "#57c98a", fontSize: "12px" }}>
              {toast}
            </div>
          )}

          {/* HEADER & ACTIONS */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <h2 style={{ fontSize: "16px", fontWeight: "600", color: "#d4a94d", textTransform: "uppercase", letterSpacing: "0.5px", margin: 0 }}>
                Staff Members
              </h2>
              <p style={{ fontSize: "12px", color: "#6b7280", margin: "4px 0 0" }}>
                {filteredStaff.length} of {staff.length} employees
              </p>
            </div>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <button
                onClick={handleAddClick}
                style={{
                  padding: "8px 16px",
                  background: "#d4a94d",
                  color: "#0a0a0a",
                  border: "none",
                  borderRadius: "4px",
                  fontSize: "12px",
                  fontWeight: "600",
                  cursor: "pointer",
                  textTransform: "uppercase",
                }}
              >
                + Add Staff
              </button>
              <button
                onClick={() => setInviteOpen((v) => !v)}
                style={{
                  padding: "8px 16px",
                  background: "transparent",
                  color: "#d4a94d",
                  border: "1px solid #d4a94d55",
                  borderRadius: "4px",
                  fontSize: "12px",
                  fontWeight: "600",
                  cursor: "pointer",
                  textTransform: "uppercase",
                }}
              >
                ✉ Invite Staff
              </button>
              <label
                style={{
                  padding: "8px 16px",
                  background: "transparent",
                  color: "#9aa0a6",
                  border: "1px solid #333",
                  borderRadius: "4px",
                  fontSize: "12px",
                  fontWeight: "600",
                  cursor: "pointer",
                  textTransform: "uppercase",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                {importingCsv ? "Importing…" : "⇪ Import CSV"}
                <input
                  type="file"
                  accept=".csv,text/csv"
                  style={{ display: "none" }}
                  disabled={importingCsv}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void importCsv(file);
                    e.target.value = "";
                  }}
                />
              </label>
              <button
                onClick={() => router.push(`/v/${venueSlug}/staff/departments`)}
                style={{
                  padding: "8px 16px",
                  background: "transparent",
                  color: "#9aa0a6",
                  border: "1px solid #333",
                  borderRadius: "4px",
                  fontSize: "12px",
                  fontWeight: "600",
                  cursor: "pointer",
                  textTransform: "uppercase",
                }}
              >
                Manage Departments
              </button>
            </div>
          </div>

          {/* INVITE PANEL */}
          {inviteOpen && (
            <div style={{ padding: "16px", background: "#141414", border: "1px solid #d4a94d33", borderRadius: "6px", display: "flex", flexDirection: "column", gap: "10px" }}>
              <div style={{ fontSize: "12px", color: "#9aa0a6" }}>Send a staff invitation (emails a secure accept link)</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "10px" }}>
                <input
                  type="text"
                  placeholder="Full name *"
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  style={{ padding: "8px 10px", background: "#0e0e0e", border: "1px solid #333", borderRadius: "4px", color: "#fff", fontSize: "12px" }}
                />
                <input
                  type="email"
                  placeholder="Email address *"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  style={{ padding: "8px 10px", background: "#0e0e0e", border: "1px solid #333", borderRadius: "4px", color: "#fff", fontSize: "12px" }}
                />
                <select
                  value={inviteRoleId}
                  onChange={(e) => setInviteRoleId(e.target.value)}
                  style={{ padding: "8px 10px", background: "#0e0e0e", border: "1px solid #333", borderRadius: "4px", color: "#fff", fontSize: "12px" }}
                >
                  <option value="">Select role…</option>
                  {inviteRoles.map((r) => (
                    <option key={r.id} value={r.id}>{r.label}</option>
                  ))}
                </select>
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
                <button
                  onClick={() => setInviteOpen(false)}
                  style={{ padding: "6px 12px", background: "transparent", border: "1px solid #333", borderRadius: "4px", color: "#9aa0a6", fontSize: "12px", cursor: "pointer" }}
                >
                  Cancel
                </button>
                <button
                  onClick={sendInvite}
                  disabled={inviteSending}
                  style={{ padding: "6px 14px", background: "#d4a94d", border: "none", borderRadius: "4px", color: "#0a0a0a", fontSize: "12px", fontWeight: "600", cursor: "pointer" }}
                >
                  {inviteSending ? "Sending…" : "Send Invitation"}
                </button>
              </div>
            </div>
          )}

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
                    .map((n: string) => n[0])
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
                    onClick={() => handleEditClick(member)}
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
                    Edit
                  </button>
                  <button
                    onClick={() => handleDeleteClick(member)}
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
                      (e.currentTarget as HTMLButtonElement).style.borderColor = "#ef4444";
                      (e.currentTarget as HTMLButtonElement).style.color = "#ef4444";
                    }}
                    onMouseLeave={(e) => {
                      (e.currentTarget as HTMLButtonElement).style.borderColor = "#333";
                      (e.currentTarget as HTMLButtonElement).style.color = "#6b7280";
                    }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>

          {loading && (
            <div style={{ padding: "40px", textAlign: "center", color: "#6b7280" }}>
              Loading staff data...
            </div>
          )}

          {!loading && filteredStaff.length === 0 && (
            <div style={{ padding: "48px 24px", textAlign: "center", border: "1px dashed #333", borderRadius: "8px", display: "flex", flexDirection: "column", gap: "12px", alignItems: "center" }}>
              <div style={{ fontSize: "28px" }}>👥</div>
              <div style={{ fontSize: "14px", fontWeight: "600", color: "#e3e6e8" }}>
                {query || selectedDept ? "No staff members found matching your criteria." : "No staff members yet."}
              </div>
              <div style={{ fontSize: "12px", color: "#6b7280", maxWidth: "420px" }}>
                Add your first team member, invite them by email, or import an existing CSV roster. All records are saved to Supabase — no demo data.
              </div>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", justifyContent: "center" }}>
                <button onClick={handleAddClick} style={{ padding: "8px 16px", background: "#d4a94d", color: "#0a0a0a", border: "none", borderRadius: "4px", fontSize: "12px", fontWeight: "600", cursor: "pointer", textTransform: "uppercase" }}>
                  + Add Staff
                </button>
                <button onClick={() => setInviteOpen(true)} style={{ padding: "8px 16px", background: "transparent", color: "#d4a94d", border: "1px solid #d4a94d55", borderRadius: "4px", fontSize: "12px", fontWeight: "600", cursor: "pointer", textTransform: "uppercase" }}>
                  ✉ Invite Staff
                </button>
                <button onClick={() => router.push(`/v/${venueSlug}/staff/departments`)} style={{ padding: "8px 16px", background: "transparent", color: "#9aa0a6", border: "1px solid #333", borderRadius: "4px", fontSize: "12px", fontWeight: "600", cursor: "pointer", textTransform: "uppercase" }}>
                  Manage Departments
                </button>
              </div>
            </div>
          )}
        </PageWrapper>
      </section>

      <AddStaffModal
        venue={venueSlug}
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingStaff(null);
        }}
        onSave={handleSave}
        initialData={editingStaff || undefined}
        isEditing={!!editingStaff}
        supabase={supabase}
        orgId={orgId}
      />
    </>
  );
}
