"use client";

import { useState, useMemo, useCallback, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { CommandSidebar } from "@/components/layout/CommandSidebar";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import type { VenueKey } from "@/lib/types";
import { getWorkforceStaff, workforceDepartments, staffRoles } from "@/lib/demo-data";
import { getPermissions, hasPermission } from "@/lib/workforce/permissions";
import type { UserRole, Permission } from "@/lib/workforce/permissions";
import type { WorkforceStaffMember } from "@/lib/types";

interface Department {
  id: string;
  name: string;
  type: string;
  manager: string;
}

interface StaffRole {
  id: string;
  department: string;
  title: string;
  level: number;
}

type TabView = "departments" | "roles" | "permissions";

export default function DepartmentsRolesPage() {
  const params = useParams();
  const router = useRouter();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as VenueKey) || "ora";

  const [query, setQuery] = useState("");
  const [selectedTab, setSelectedTab] = useState<TabView>("departments");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDepartment, setEditingDepartment] = useState<Department | null>(null);
  const [selectedDeptFilter, setSelectedDeptFilter] = useState<string>("");
  const [selectedRoleFilter, setSelectedRoleFilter] = useState<string>("");
  const [formData, setFormData] = useState({ name: "", type: "", manager: "" });

  const [departments, setDepartments] = useState<Department[]>([]);
  const [roles, setRoles] = useState<StaffRole[]>([]);
  const [staff, setStaff] = useState<WorkforceStaffMember[]>([]);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        setDepartments(workforceDepartments);
        setRoles(staffRoles);
        setStaff(getWorkforceStaff(venueSlug));
        setError("");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load data");
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [venueSlug]);

  const deptStaffCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    departments.forEach((d) => {
      counts[d.type] = staff.filter((s) => s.department === d.type).length;
    });
    return counts;
  }, [departments, staff]);

  const filteredDepartments = useMemo(() => {
    if (!query) return departments;
    const q = query.toLowerCase();
    return departments.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.type.toLowerCase().includes(q) ||
        d.manager.toLowerCase().includes(q)
    );
  }, [departments, query]);

  const filteredRoles = useMemo(() => {
    let result = [...roles];
    if (selectedDeptFilter) {
      result = result.filter((r) => r.department === selectedDeptFilter);
    }
    if (query) {
      const q = query.toLowerCase();
      result = result.filter((r) => r.title.toLowerCase().includes(q));
    }
    return result;
  }, [roles, selectedDeptFilter, query]);

  const filteredPermissions = useMemo(() => {
    const userRoles: UserRole[] = [
      "platform_owner", "organization_owner", "general_manager",
      "duty_manager", "supervisor", "department_head",
      "finance", "hr", "hostess", "waiter",
      "bartender", "security", "promoter", "auditor",
    ];
    let result = userRoles.map((role) => ({
      role,
      permissions: getPermissions(role),
    }));
    if (selectedRoleFilter) {
      result = result.filter((r) =>
        r.role.toLowerCase().includes(selectedRoleFilter.toLowerCase())
      );
    }
    if (query) {
      const q = query.toLowerCase();
      result = result.filter(
        (r) =>
          r.role.replace(/_/g, " ").toLowerCase().includes(q) ||
          r.permissions.some((p: string) => p.toLowerCase().includes(q))
      );
    }
    return result;
  }, [selectedRoleFilter, query]);

  const handleAddClick = () => {
    setEditingDepartment(null);
    setFormData({ name: "", type: "", manager: "" });
    setIsModalOpen(true);
  };

  const handleEditClick = (dept: Department) => {
    setEditingDepartment(dept);
    setFormData({ name: dept.name, type: dept.type, manager: dept.manager });
    setIsModalOpen(true);
  };

  const handleDeleteClick = async (dept: Department) => {
    if (!confirm(`Delete "${dept.name}" department? This action cannot be undone.`)) return;
    try {
      setDepartments((prev) => prev.filter((d) => d.id !== dept.id));
      setRoles((prev) => prev.filter((r) => r.department !== dept.type));
      setToast(`Department "${dept.name}" deleted successfully`);
    } catch (err) {
      setError("Failed to delete department");
    }
  };

  const handleSaveDepartment = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!formData.name || !formData.type) {
        setError("Name and type are required");
        return;
      }
      try {
        if (editingDepartment) {
          setDepartments((prev) =>
            prev.map((d) =>
              d.id === editingDepartment.id ? { ...d, ...formData } : d
            )
          );
          setToast(`Department "${formData.name}" updated successfully`);
        } else {
          const newDept: Department = {
            id: `dept-${Date.now()}`,
            name: formData.name,
            type: formData.type.toLowerCase().replace(/\s+/g, "_"),
            manager: formData.manager || "Unassigned",
          };
          setDepartments((prev) => [...prev, newDept]);
          setToast(`Department "${formData.name}" created successfully`);
        }
        setIsModalOpen(false);
        setEditingDepartment(null);
        setFormData({ name: "", type: "", manager: "" });
      } catch (err) {
        setError("Failed to save department");
      }
    },
    [editingDepartment, formData]
  );

  const roleLevelLabel = (level: number) => {
    const labels: Record<number, string> = {
      1: "Entry", 2: "Junior", 3: "Senior", 4: "Lead", 5: "Executive",
    };
    return labels[level] || `Level ${level}`;
  };

  const departmentTypes: string[] = useMemo(() => {
    return [...new Set(departments.map((d) => d.type))];
  }, [departments]);

  const allPermissions: Permission[] = useMemo(() => {
    return [
      "workforce.view", "workforce.manage",
      "staff.view", "staff.create", "staff.edit", "staff.archive", "staff.assign_venue",
      "schedule.view", "schedule.manage", "schedule.publish",
      "attendance.view", "attendance.correct",
      "deployment.view", "deployment.manage",
      "performance.view", "performance.manage",
      "payroll.view", "payroll.manage", "payroll.approve",
      "documents.view", "documents.manage",
      "compliance.manage",
    ];
  }, []);

  return (
    <main className="app-shell" style={{ "--accent": "#d4a94d" } as React.CSSProperties}>
      <CommandSidebar
              venue={venueSlug}
              collapsed={false}
              mobileOpen={false}
              onToggleCollapse={() => {}}
              onMobileClose={() => {}}
            />
      <section className="workspace">
        <CommandHeader
          title="Departments & Roles"
          subtitle="ORGANIZATIONAL STRUCTURE"
          query={query}
          onQueryChange={setQuery}
          onAlertsClick={() => {}}
          onQuickActionClick={handleAddClick}
        />

        <PageWrapper style={{ padding: "24px 40px", display: "flex", flexDirection: "column", gap: "24px" }}>
          {error && (
            <div style={{ padding: "12px", background: "#ef444420", border: "1px solid #ef4444", borderRadius: "4px", color: "#ef4444", fontSize: "12px" }}>
              {error}
              <button onClick={() => setError("")} style={{ marginLeft: "12px", background: "none", border: "none", color: "#ef4444", cursor: "pointer", fontSize: "12px", textDecoration: "underline" }}>Dismiss</button>
            </div>
          )}

          {toast && (
            <div style={{ padding: "12px", background: "#57c98a20", border: "1px solid #57c98a", borderRadius: "4px", color: "#57c98a", fontSize: "12px" }}>
              {toast}
              <button onClick={() => setToast("")} style={{ marginLeft: "12px", background: "none", border: "none", color: "#57c98a", cursor: "pointer", fontSize: "12px", textDecoration: "underline" }}>Dismiss</button>
            </div>
          )}

          {/* TABS */}
          <div style={{ display: "flex", gap: "4px", borderBottom: "1px solid #333", paddingBottom: "0" }}>
            {(["departments", "roles", "permissions"] as TabView[]).map((tab) => (
              <button
                key={tab}
                onClick={() => setSelectedTab(tab)}
                style={{
                  padding: "10px 20px",
                  background: selectedTab === tab ? "#1a1a1a" : "transparent",
                  border: "none",
                  borderBottom: selectedTab === tab ? "2px solid #d4a94d" : "2px solid transparent",
                  color: selectedTab === tab ? "#d4a94d" : "#6b7280",
                  fontSize: "12px",
                  fontWeight: "600",
                  cursor: "pointer",
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                  transition: "all 0.2s",
                }}
              >
                {tab === "departments" && `Departments (${departments.length})`}
                {tab === "roles" && `Roles (${roles.length})`}
                {tab === "permissions" && "Permissions"}
              </button>
            ))}
          </div>

          {/* ========== DEPARTMENTS TAB ========== */}
          {selectedTab === "departments" && (
            <>
              <div style={{ display: "flex", gap: "16px", flexWrap: "wrap" }}>
                <div style={{ padding: "12px 20px", background: "#1a1a1a", border: "1px solid #333", borderRadius: "4px" }}>
                  <div style={{ fontSize: "22px", fontWeight: "700", color: "#d4a94d" }}>{departments.length}</div>
                  <div style={{ fontSize: "10px", color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.5px", marginTop: "2px" }}>Departments</div>
                </div>
                <div style={{ padding: "12px 20px", background: "#1a1a1a", border: "1px solid #333", borderRadius: "4px" }}>
                  <div style={{ fontSize: "22px", fontWeight: "700", color: "#d4a94d" }}>{roles.length}</div>
                  <div style={{ fontSize: "10px", color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.5px", marginTop: "2px" }}>Roles</div>
                </div>
                <div style={{ padding: "12px 20px", background: "#1a1a1a", border: "1px solid #333", borderRadius: "4px" }}>
                  <div style={{ fontSize: "22px", fontWeight: "700", color: "#d4a94d" }}>{staff.length}</div>
                  <div style={{ fontSize: "10px", color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.5px", marginTop: "2px" }}>Total Staff</div>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: "12px" }}>
                {filteredDepartments.map((dept) => {
                  const staffCount = deptStaffCounts[dept.type] || 0;
                  const deptRoles = roles.filter((r) => r.department === dept.type);
                  return (
                    <div
                      key={dept.id}
                      style={{ padding: "16px", background: "#1a1a1a", border: "1px solid #333", borderRadius: "4px", display: "flex", flexDirection: "column", gap: "12px", transition: "all 0.2s" }}
                      onMouseEnter={(e) => { (e.currentTarget as HTMLDivElement).style.borderColor = "#d4a94d"; }}
                      onMouseLeave={(e) => { (e.currentTarget as HTMLDivElement).style.borderColor = "#333"; }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                        <div>
                          <div style={{ fontSize: "14px", fontWeight: "600", color: "#fff" }}>{dept.name}</div>
                          <div style={{ fontSize: "11px", color: "#d4a94d", marginTop: "2px", textTransform: "uppercase", letterSpacing: "0.3px" }}>{dept.type}</div>
                        </div>
                        <div style={{ padding: "4px 10px", background: "#d4a94d20", borderRadius: "3px", fontSize: "11px", fontWeight: "600", color: "#d4a94d" }}>{staffCount} staff</div>
                      </div>
                      <div style={{ fontSize: "11px", color: "#6b7280", display: "flex", gap: "16px" }}>
                        <div><span style={{ color: "#788080" }}>Manager:</span> {dept.manager}</div>
                        <div><span style={{ color: "#788080" }}>Roles:</span> {deptRoles.length}</div>
                      </div>
                      {deptRoles.length > 0 && (
                        <div style={{ display: "flex", flexWrap: "wrap", gap: "4px" }}>
                          {deptRoles.slice(0, 4).map((r) => (
                            <span key={r.id} style={{ padding: "2px 6px", background: "#222", border: "1px solid #333", borderRadius: "3px", fontSize: "10px", color: "#9ca3af" }}>{r.title}</span>
                          ))}
                          {deptRoles.length > 4 && <span style={{ padding: "2px 6px", fontSize: "10px", color: "#6b7280" }}>+{deptRoles.length - 4} more</span>}
                        </div>
                      )}
                      <div style={{ display: "flex", gap: "8px", marginTop: "4px" }}>
                        <button onClick={() => handleEditClick(dept)} style={{ flex: 1, padding: "6px 8px", background: "#d4a94d20", border: "1px solid #d4a94d40", color: "#d4a94d", borderRadius: "3px", fontSize: "11px", fontWeight: "600", cursor: "pointer" }}>Edit</button>
                        <button onClick={() => handleDeleteClick(dept)} style={{ flex: 1, padding: "6px 8px", background: "transparent", border: "1px solid #333", color: "#6b7280", borderRadius: "3px", fontSize: "11px", fontWeight: "600", cursor: "pointer" }}>Delete</button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {filteredDepartments.length === 0 && !loading && (
                <div style={{ padding: "40px", textAlign: "center", color: "#6b7280", fontSize: "12px" }}>
                  {query ? "No departments match your search." : "No departments yet. Click the button above to create one."}
                </div>
              )}
            </>
          )}

          {/* ========== ROLES TAB ========== */}
          {selectedTab === "roles" && (
            <>
              <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
                <select
                  value={selectedDeptFilter}
                  onChange={(e) => setSelectedDeptFilter(e.target.value)}
                  style={{ padding: "6px 10px", background: "#1a1a1a", border: "1px solid #333", borderRadius: "4px", color: "#d4a94d", fontSize: "12px" }}
                >
                  <option value="">All Departments</option>
                  {departmentTypes.map((t) => {
                    const dept = departments.find((d) => d.type === t);
                    return <option key={t} value={t}>{dept?.name || t}</option>;
                  })}
                </select>
                <span style={{ fontSize: "11px", color: "#6b7280" }}>{filteredRoles.length} of {roles.length} roles</span>
              </div>

              <div style={{ background: "#1a1a1a", border: "1px solid #333", borderRadius: "4px", overflow: "hidden" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid #333" }}>
                      <th style={{ padding: "10px 14px", textAlign: "left", color: "#d4a94d", fontWeight: "600", fontSize: "10px", textTransform: "uppercase", letterSpacing: "0.5px" }}>Role Title</th>
                      <th style={{ padding: "10px 14px", textAlign: "left", color: "#d4a94d", fontWeight: "600", fontSize: "10px", textTransform: "uppercase", letterSpacing: "0.5px" }}>Department</th>
                      <th style={{ padding: "10px 14px", textAlign: "center", color: "#d4a94d", fontWeight: "600", fontSize: "10px", textTransform: "uppercase", letterSpacing: "0.5px" }}>Level</th>
                      <th style={{ padding: "10px 14px", textAlign: "center", color: "#d4a94d", fontWeight: "600", fontSize: "10px", textTransform: "uppercase", letterSpacing: "0.5px" }}>Staff</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRoles.map((role, idx) => {
                      const dept = departments.find((d) => d.type === role.department);
                      const roleStaffCount = staff.filter((s) => s.role === role.title).length;
                      return (
                        <tr key={role.id} style={{ borderBottom: idx < filteredRoles.length - 1 ? "1px solid #2a2a2a" : "none", background: idx % 2 === 0 ? "transparent" : "#151515" }}>
                          <td style={{ padding: "10px 14px", color: "#fff", fontWeight: "500" }}>{role.title}</td>
                          <td style={{ padding: "10px 14px", color: "#9ca3af" }}>{dept?.name || role.department}</td>
                          <td style={{ padding: "10px 14px", textAlign: "center" }}>
                            <span style={{ padding: "2px 8px", borderRadius: "3px", fontSize: "10px", fontWeight: "600", background: role.level >= 4 ? "#d4a94d20" : role.level >= 3 ? "#3b82f620" : "#222", color: role.level >= 4 ? "#d4a94d" : role.level >= 3 ? "#3b82f6" : "#6b7280" }}>{roleLevelLabel(role.level)}</span>
                          </td>
                          <td style={{ padding: "10px 14px", textAlign: "center", color: "#6b7280" }}>{roleStaffCount}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {filteredRoles.length === 0 && !loading && (
                <div style={{ padding: "40px", textAlign: "center", color: "#6b7280", fontSize: "12px" }}>
                  {query || selectedDeptFilter ? "No roles match your criteria." : "No roles defined."}
                </div>
              )}
            </>
          )}

          {/* ========== PERMISSIONS TAB ========== */}
          {selectedTab === "permissions" && (
            <>
              <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
                <select
                  value={selectedRoleFilter}
                  onChange={(e) => setSelectedRoleFilter(e.target.value)}
                  style={{ padding: "6px 10px", background: "#1a1a1a", border: "1px solid #333", borderRadius: "4px", color: "#d4a94d", fontSize: "12px" }}
                >
                  <option value="">All Roles</option>
                  {filteredPermissions.map((p) => (
                    <option key={p.role} value={p.role}>{p.role.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}</option>
                  ))}
                </select>
                <span style={{ fontSize: "11px", color: "#6b7280" }}>{filteredPermissions.length} roles with {allPermissions.length} permission categories</span>
              </div>

              <div style={{ background: "#1a1a1a", border: "1px solid #333", borderRadius: "4px", overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "11px", minWidth: "600px" }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid #333" }}>
                      <th style={{ padding: "10px 14px", textAlign: "left", color: "#d4a94d", fontWeight: "600", fontSize: "10px", textTransform: "uppercase", letterSpacing: "0.5px", minWidth: "150px", position: "sticky", left: 0, background: "#1a1a1a", zIndex: 1 }}>Role</th>
                      {allPermissions.map((perm) => (
                        <th key={perm} style={{ padding: "10px 8px", textAlign: "center", color: "#d4a94d", fontWeight: "600", fontSize: "9px", textTransform: "uppercase", letterSpacing: "0.3px", whiteSpace: "nowrap" }} title={perm}>{perm.split(".")[1]}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPermissions.map((entry, idx) => (
                      <tr key={entry.role} style={{ borderBottom: idx < filteredPermissions.length - 1 ? "1px solid #2a2a2a" : "none", background: idx % 2 === 0 ? "transparent" : "#151515" }}>
                        <td style={{ padding: "8px 14px", color: "#fff", fontWeight: "500", position: "sticky", left: 0, background: idx % 2 === 0 ? "#1a1a1a" : "#151515", zIndex: 1, whiteSpace: "nowrap" }}>
                          {entry.role.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
                        </td>
                        {allPermissions.map((perm) => {
                          const granted = hasPermission(entry.role as UserRole, perm);
                          return (
                            <td key={perm} style={{ padding: "8px", textAlign: "center" }}>
                              <span style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: "18px", height: "18px", borderRadius: "3px", fontSize: "10px", fontWeight: "700", background: granted ? "#57c98a20" : "#222", color: granted ? "#57c98a" : "#444" }}>
                                {granted ? "\u2713" : "\u2014"}
                              </span>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {filteredPermissions.length === 0 && !loading && (
                <div style={{ padding: "40px", textAlign: "center", color: "#6b7280", fontSize: "12px" }}>No roles found matching your criteria.</div>
              )}
            </>
          )}

          {loading && (
            <div style={{ padding: "40px", textAlign: "center", color: "#6b7280" }}>Loading organizational data...</div>
          )}
        </PageWrapper>
      </section>

      {/* ========== CREATE/EDIT DEPARTMENT MODAL ========== */}
      {isModalOpen && (
        <div style={{ position: "fixed", inset: 0, zIndex: 50, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.8)", backdropFilter: "blur(4px)", padding: "16px" }}>
          <div style={{ width: "100%", maxWidth: "440px", background: "#1a1a1a", borderRadius: "8px", border: "1px solid #333", padding: "24px", boxShadow: "0 20px 60px rgba(0,0,0,0.5)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
              <h2 style={{ fontSize: "16px", fontWeight: "700", color: "#fff", margin: 0 }}>{editingDepartment ? "Edit Department" : "New Department"}</h2>
              <button onClick={() => { setIsModalOpen(false); setEditingDepartment(null); }} style={{ background: "none", border: "none", color: "#6b7280", cursor: "pointer", fontSize: "18px" }}>✕</button>
            </div>

            <form onSubmit={handleSaveDepartment} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div>
                <label style={{ display: "block", fontSize: "11px", fontWeight: "500", color: "#9ca3af", marginBottom: "6px" }}>Department Name *</label>
                <input type="text" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="e.g. VIP Services" required
                  style={{ width: "100%", padding: "10px 12px", background: "#222", border: "1px solid #444", borderRadius: "4px", color: "#fff", fontSize: "13px", outline: "none", boxSizing: "border-box" }} />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "11px", fontWeight: "500", color: "#9ca3af", marginBottom: "6px" }}>Department Key (slug) *</label>
                <input type="text" value={formData.type} onChange={(e) => setFormData({ ...formData, type: e.target.value.toLowerCase().replace(/\s+/g, "_") })} placeholder="e.g. vip_services" required
                  style={{ width: "100%", padding: "10px 12px", background: "#222", border: "1px solid #444", borderRadius: "4px", color: "#fff", fontSize: "13px", outline: "none", boxSizing: "border-box" }} />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "11px", fontWeight: "500", color: "#9ca3af", marginBottom: "6px" }}>Department Manager</label>
                <input type="text" value={formData.manager} onChange={(e) => setFormData({ ...formData, manager: e.target.value })} placeholder="e.g. Nadia Rahal"
                  style={{ width: "100%", padding: "10px 12px", background: "#222", border: "1px solid #444", borderRadius: "4px", color: "#fff", fontSize: "13px", outline: "none", boxSizing: "border-box" }} />
              </div>
              <div style={{ display: "flex", gap: "12px", justifyContent: "flex-end", borderTop: "1px solid #333", paddingTop: "16px", marginTop: "8px" }}>
                <button type="button" onClick={() => { setIsModalOpen(false); setEditingDepartment(null); }} style={{ padding: "8px 16px", background: "transparent", border: "1px solid #333", borderRadius: "4px", color: "#9ca3af", fontSize: "12px", fontWeight: "500", cursor: "pointer" }}>Cancel</button>
                <button type="submit" style={{ padding: "8px 20px", background: "#d4a94d", border: "none", borderRadius: "4px", color: "#0a0a0a", fontSize: "12px", fontWeight: "600", cursor: "pointer" }}>{editingDepartment ? "Update Department" : "Create Department"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}