"use client";

import { useState, useMemo, useCallback, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";

import { CommandHeader } from "@/components/layout/CommandHeader";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import type { VenueKey } from "@/lib/types";
import { getPermissions, hasPermission } from "@/lib/workforce/permissions";
import type { UserRole, Permission } from "@/lib/workforce/permissions";

// ─── Types ───────────────────────────────────────────────────

interface Department {
  id: string;
  name: string;
  type: string;
  manager: string;
  description?: string;
  venue_id?: string;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

interface StaffRole {
  id: string;
  department: string;
  title: string;
  level: number;
  description?: string;
  venue_id?: string;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

type TabView = "departments" | "roles" | "permissions";

// ─── Sub-components ──────────────────────────────────────────

function LoadingState({ text = "Loading..." }: { text?: string }) {
  return (
    <div className="flex items-center justify-center py-20">
      <div className="flex items-center gap-3 text-gray-400">
        <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
        <span className="text-sm">{text}</span>
      </div>
    </div>
  );
}

function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-4">
      <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-lg">
        <p className="text-red-400 text-sm">{message}</p>
      </div>
      {onRetry && (
        <button
          onClick={onRetry}
          className="px-4 py-2 bg-[#222] border border-[#333] rounded text-gray-300 hover:text-white text-sm transition-colors"
        >
          Retry
        </button>
      )}
    </div>
  );
}

function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3">
      <h3 className="text-gray-400 text-sm font-semibold">{title}</h3>
      <p className="text-gray-600 text-xs max-w-xs text-center">{description}</p>
      {action}
    </div>
  );
}

const roleLevelLabel = (level: number) => {
  const labels: Record<number, string> = {
    1: "Entry", 2: "Junior", 3: "Senior", 4: "Lead", 5: "Executive",
  };
  return labels[level] || `Level ${level}`;
};

// ─── Main Page ───────────────────────────────────────────────

export default function DepartmentsRolesPage() {
  const params = useParams();
  const router = useRouter();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as VenueKey) || "ora";

  // ── UI state ──
  const [query, setQuery] = useState("");
  const [selectedTab, setSelectedTab] = useState<TabView>("departments");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  // ── Data state ──
  const [departments, setDepartments] = useState<Department[]>([]);
  const [roles, setRoles] = useState<StaffRole[]>([]);
  const [staffCount, setStaffCount] = useState(0);

  // ── Department modal state ──
  const [isDeptModalOpen, setIsDeptModalOpen] = useState(false);
  const [editingDepartment, setEditingDepartment] = useState<Department | null>(null);
  const [deptFormData, setDeptFormData] = useState({ name: "", type: "", manager: "" });
  const [deptFormLoading, setDeptFormLoading] = useState(false);

  // ── Role modal state ──
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [roleFormData, setRoleFormData] = useState({ title: "", department: "", level: 1 });
  const [roleFormLoading, setRoleFormLoading] = useState(false);

  // ── Filters ──
  const [selectedDeptFilter, setSelectedDeptFilter] = useState<string>("");
  const [selectedRoleFilter, setSelectedRoleFilter] = useState<string>("");

  // ── Resolve venue ID ──
  const [venueId, setVenueId] = useState<string | null>(null);

  // ── Load venue ID ──
  const loadVenueId = useCallback(async () => {
    try {
      let venueRow: any = null;
      try {
        const result = await (supabase as any)
          .from("venues")
          .select("id")
          .eq("slug", venueSlug)
          .maybeSingle();
        venueRow = result.data;
      } catch { /* fallthrough */ }

      if (!venueRow) {
        try {
          const res = await fetch(`/api/venues?slug=${encodeURIComponent(venueSlug)}`);
          if (res.ok) {
            const json = await res.json();
            venueRow = json.venues?.[0] || json.venue || json.data;
          }
        } catch { /* fallthrough */ }
      }

      setVenueId(venueRow?.id || null);
    } catch {
      setVenueId(null);
    }
  }, [supabase, venueSlug]);

  // ── Load data from Supabase ──
  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      // First ensure we have the venue ID
      if (!venueId) {
        await loadVenueId();
      }

      const currentVenueId = venueId;

      // Fetch departments
      let departmentsResult: Department[] = [];
      try {
        let query: any = (supabase as any)
          .from("staff_departments")
          .select("*")
          .order("name", { ascending: true });

        // If we have a venue ID, filter by it
        if (currentVenueId) {
          query = query.eq("venue_id", currentVenueId);
        }

        const { data, error: deptError } = await query;
        if (deptError) throw deptError;
        departmentsResult = (data || []).map((d: any) => ({
          id: d.id,
          name: d.name,
          type: d.type || d.name.toLowerCase().replace(/\s+/g, "_"),
          manager: d.manager || "Unassigned",
          description: d.description,
          is_active: d.is_active !== false,
        }));
      } catch (err) {
        console.warn("Could not fetch staff_departments:", err);
        // Leave empty array — empty state will show
      }

      // Fetch roles
      let rolesResult: StaffRole[] = [];
      try {
        let query: any = (supabase as any)
          .from("staff_roles")
          .select("*")
          .order("level", { ascending: true });

        if (currentVenueId) {
          query = query.eq("venue_id", currentVenueId);
        }

        const { data, error: rolesError } = await query;
        if (rolesError) throw rolesError;
        rolesResult = (data || []).map((r: any) => ({
          id: r.id,
          department: r.department,
          title: r.title,
          level: r.level || 1,
          description: r.description,
          is_active: r.is_active !== false,
        }));
      } catch (err) {
        console.warn("Could not fetch staff_roles:", err);
      }

      // Fetch staff profile count
      let totalStaff = 0;
      try {
        let query: any = (supabase as any)
          .from("staff_profiles")
          .select("id", { count: "exact", head: true });

        if (currentVenueId) {
          query = query.eq("venue_id", currentVenueId);
        }

        const { count, error: staffError } = await query;
        if (!staffError) {
          totalStaff = count || 0;
        }
      } catch (err) {
        console.warn("Could not count staff_profiles:", err);
      }

      setDepartments(departmentsResult);
      setRoles(rolesResult);
      setStaffCount(totalStaff);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load data");
    } finally {
      setLoading(false);
    }
  }, [supabase, venueSlug, venueId, loadVenueId]);

  // Load venue ID on mount
  useEffect(() => {
    loadVenueId();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [venueSlug]);

  // Load data whenever venueId changes
  useEffect(() => {
    if (venueId !== undefined) {
      loadData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [venueId]);

  // ── Derived data ──
  const deptStaffCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    // We derive staff counts from roles — each role can have staff assigned
    // For now, we show count of roles per dept as a proxy if no direct staff-department mapping
    departments.forEach((d) => {
      counts[d.type] = roles.filter((r) => r.department === d.type || r.department === d.name).length;
    });
    return counts;
  }, [departments, roles]);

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
      result = result.filter(
        (r) => r.department === selectedDeptFilter || r.department === departments.find((d) => d.type === selectedDeptFilter)?.name
      );
    }
    if (query) {
      const q = query.toLowerCase();
      result = result.filter((r) => r.title.toLowerCase().includes(q));
    }
    return result;
  }, [roles, selectedDeptFilter, query, departments]);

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

  const userRoles: UserRole[] = useMemo(() => {
    return [
      "platform_owner", "organization_owner", "general_manager",
      "duty_manager", "supervisor", "department_head",
      "finance", "hr", "hostess", "waiter",
      "bartender", "security", "promoter", "auditor",
    ];
  }, []);

  const filteredPermissions = useMemo(() => {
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
  }, [userRoles, selectedRoleFilter, query]);

  const departmentTypes: string[] = useMemo(() => {
    return [...new Set(departments.map((d) => d.type))];
  }, [departments]);

  // ── Handlers — Departments ──
  const handleAddDeptClick = () => {
    setEditingDepartment(null);
    setDeptFormData({ name: "", type: "", manager: "" });
    setIsDeptModalOpen(true);
  };

  const handleEditDeptClick = (dept: Department) => {
    setEditingDepartment(dept);
    setDeptFormData({ name: dept.name, type: dept.type, manager: dept.manager });
    setIsDeptModalOpen(true);
  };

  const handleArchiveDept = async (dept: Department) => {
    if (!confirm(`Archive "${dept.name}" department? This action cannot be undone.`)) return;
    try {
      await (supabase as any)
        .from("staff_departments")
        .update({ is_active: false })
        .eq("id", dept.id);

      setDepartments((prev) => prev.filter((d) => d.id !== dept.id));
      setToast(`Department "${dept.name}" archived successfully`);
    } catch (err) {
      setError("Failed to archive department");
    }
  };

  const handleSaveDepartment = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!deptFormData.name || !deptFormData.type) {
        setError("Name and type are required");
        return;
      }
      setDeptFormLoading(true);
      try {
        const deptType = deptFormData.type.toLowerCase().replace(/\s+/g, "_");

        if (editingDepartment) {
          await (supabase as any)
            .from("staff_departments")
            .update({
              name: deptFormData.name,
              type: deptType,
              manager: deptFormData.manager || "Unassigned",
              updated_at: new Date().toISOString(),
            })
            .eq("id", editingDepartment.id);

          setDepartments((prev) =>
            prev.map((d) =>
              d.id === editingDepartment.id
                ? { ...d, name: deptFormData.name, type: deptType, manager: deptFormData.manager || "Unassigned" }
                : d
            )
          );
          setToast(`Department "${deptFormData.name}" updated successfully`);
        } else {
          const { data, error } = await (supabase as any)
            .from("staff_departments")
            .insert([
              {
                name: deptFormData.name,
                type: deptType,
                manager: deptFormData.manager || "Unassigned",
                venue_id: venueId,
                is_active: true,
              },
            ])
            .select()
            .single();

          if (error) throw error;

          if (data) {
            const newDept: Department = {
              id: data.id,
              name: data.name,
              type: data.type || deptType,
              manager: data.manager || "Unassigned",
            };
            setDepartments((prev) => [...prev, newDept]);
          }
          setToast(`Department "${deptFormData.name}" created successfully`);
        }
        setIsDeptModalOpen(false);
        setEditingDepartment(null);
        setDeptFormData({ name: "", type: "", manager: "" });
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to save department");
      } finally {
        setDeptFormLoading(false);
      }
    },
    [editingDepartment, deptFormData, supabase, venueId]
  );

  // ── Handlers — Roles ──
  const handleAddRoleClick = () => {
    setRoleFormData({ title: "", department: departmentTypes[0] || "", level: 1 });
    setIsRoleModalOpen(true);
  };

  const handleSaveRole = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!roleFormData.title || !roleFormData.department) {
        setError("Title and department are required");
        return;
      }
      setRoleFormLoading(true);
      try {
        const { data, error } = await (supabase as any)
          .from("staff_roles")
          .insert([
            {
              title: roleFormData.title,
              department: roleFormData.department,
              level: roleFormData.level,
              venue_id: venueId,
              is_active: true,
            },
          ])
          .select()
          .single();

        if (error) throw error;

        if (data) {
          const newRole: StaffRole = {
            id: data.id,
            title: data.title,
            department: data.department,
            level: data.level || 1,
          };
          setRoles((prev) => [...prev, newRole]);
        }
        setToast(`Role "${roleFormData.title}" created successfully`);
        setIsRoleModalOpen(false);
        setRoleFormData({ title: "", department: "", level: 1 });
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to save role");
      } finally {
        setRoleFormLoading(false);
      }
    },
    [roleFormData, supabase, venueId]
  );

  // ── Toast auto-dismiss ──
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(""), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  return (
    <>
      <section className="workspace">
        <CommandHeader
          title="Departments & Roles"
          subtitle="ORGANIZATIONAL STRUCTURE"
          query={query}
          onQueryChange={setQuery}
          onAlertsClick={() => {}}
          onQuickActionClick={selectedTab === "departments" ? handleAddDeptClick : selectedTab === "roles" ? handleAddRoleClick : undefined}
          actions={
            <span className="text-xs text-gray-500">
              {selectedTab === "departments"
                ? `${departments.length} departments`
                : selectedTab === "roles"
                ? `${roles.length} roles`
                : `${filteredPermissions.length} roles`}
            </span>
          }
        />

        <PageWrapper style={{ padding: "24px 40px", display: "flex", flexDirection: "column", gap: "24px" }}>
          {/* Error banner */}
          {error && (
            <div className="flex items-center justify-between px-3 py-2 bg-red-500/10 border border-red-500/30 rounded">
              <span className="text-red-400 text-xs">{error}</span>
              <button onClick={() => setError("")} className="text-red-400 text-xs underline hover:text-red-300 ml-2 shrink-0">Dismiss</button>
            </div>
          )}

          {/* Toast */}
          {toast && (
            <div className="flex items-center justify-between px-3 py-2 bg-emerald-500/10 border border-emerald-500/30 rounded">
              <span className="text-emerald-400 text-xs">{toast}</span>
            </div>
          )}

          {/* TABS */}
          <div className="flex gap-0 border-b border-[#ffffff0d]">
            {(["departments", "roles", "permissions"] as TabView[]).map((tab) => (
              <button
                key={tab}
                onClick={() => setSelectedTab(tab)}
                className={`px-5 py-2.5 text-xs font-semibold uppercase tracking-wider transition-all duration-200 border-b-2 ${
                  selectedTab === tab
                    ? "text-[#d4a94d] border-[#d4a94d] bg-[#1a1a1a]"
                    : "text-gray-500 border-transparent hover:text-gray-300"
                }`}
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
              {/* Summary cards */}
              <div className="flex gap-4 flex-wrap">
                <div className="px-5 py-3 bg-[#1a1a1a] border border-[#333] rounded">
                  <div className="text-2xl font-bold text-[#d4a94d]">{departments.length}</div>
                  <div className="text-[10px] text-gray-500 uppercase tracking-wider mt-0.5">Departments</div>
                </div>
                <div className="px-5 py-3 bg-[#1a1a1a] border border-[#333] rounded">
                  <div className="text-2xl font-bold text-[#d4a94d]">{roles.length}</div>
                  <div className="text-[10px] text-gray-500 uppercase tracking-wider mt-0.5">Roles</div>
                </div>
                <div className="px-5 py-3 bg-[#1a1a1a] border border-[#333] rounded">
                  <div className="text-2xl font-bold text-[#d4a94d]">{staffCount}</div>
                  <div className="text-[10px] text-gray-500 uppercase tracking-wider mt-0.5">Total Staff</div>
                </div>
              </div>

              {loading ? (
                <LoadingState text="Loading departments..." />
              ) : filteredDepartments.length === 0 ? (
                <EmptyState
                  title={query ? "No departments match your search" : "No departments yet"}
                  description={query ? "Try a different search term." : "Create your first department to start organizing your team."}
                  action={
                    <button
                      onClick={handleAddDeptClick}
                      className="px-4 py-2 mt-2 bg-[#d4a94d] text-black text-xs font-semibold rounded hover:opacity-90 transition-opacity"
                    >
                      + Add Department
                    </button>
                  }
                />
              ) : (
                <div className="grid grid-cols-[repeat(auto-fill,minmax(320px,1fr))] gap-3">
                  {filteredDepartments.map((dept) => {
                    const staffCount_ = deptStaffCounts[dept.type] || 0;
                    const deptRoles = roles.filter((r) => r.department === dept.type || r.department === dept.name);
                    return (
                      <div
                        key={dept.id}
                        className="p-4 bg-[#1a1a1a] border border-[#333] rounded flex flex-col gap-3 transition-all duration-200 hover:border-[#d4a94d]"
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <div className="text-sm font-semibold text-white">{dept.name}</div>
                            <div className="text-[11px] text-[#d4a94d] mt-0.5 uppercase tracking-wide">{dept.type}</div>
                          </div>
                          <span className="px-2.5 py-1 bg-[#d4a94d]/10 rounded text-[11px] font-semibold text-[#d4a94d]">
                            {staffCount_} roles
                          </span>
                        </div>
                        <div className="text-[11px] text-gray-500 flex gap-4">
                          <div><span className="text-[#788080]">Manager:</span> {dept.manager}</div>
                          <div><span className="text-[#788080]">Roles:</span> {deptRoles.length}</div>
                        </div>
                        {deptRoles.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {deptRoles.slice(0, 4).map((r) => (
                              <span key={r.id} className="px-1.5 py-0.5 bg-[#222] border border-[#333] rounded text-[10px] text-gray-400">
                                {r.title}
                              </span>
                            ))}
                            {deptRoles.length > 4 && (
                              <span className="px-1.5 py-0.5 text-[10px] text-gray-600">+{deptRoles.length - 4} more</span>
                            )}
                          </div>
                        )}
                        <div className="flex gap-2 mt-1">
                          <button
                            onClick={() => handleEditDeptClick(dept)}
                            className="flex-1 py-1.5 bg-[#d4a94d]/10 border border-[#d4a94d]/30 text-[#d4a94d] rounded text-[11px] font-semibold hover:bg-[#d4a94d]/20 transition-colors"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleArchiveDept(dept)}
                            className="flex-1 py-1.5 bg-transparent border border-[#333] text-gray-500 rounded text-[11px] font-semibold hover:border-gray-400 hover:text-gray-300 transition-colors"
                          >
                            Archive
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* ========== ROLES TAB ========== */}
          {selectedTab === "roles" && (
            <>
              <div className="flex gap-3 items-center">
                <select
                  value={selectedDeptFilter}
                  onChange={(e) => setSelectedDeptFilter(e.target.value)}
                  className="px-2.5 py-1.5 bg-[#1a1a1a] border border-[#333] rounded text-[#d4a94d] text-xs focus:outline-none focus:border-[#d4a94d]/50"
                >
                  <option value="">All Departments</option>
                  {departmentTypes.map((t) => {
                    const dept = departments.find((d) => d.type === t);
                    return <option key={t} value={t}>{dept?.name || t}</option>;
                  })}
                </select>
                <span className="text-[11px] text-gray-500">{filteredRoles.length} of {roles.length} roles</span>
                <div className="ml-auto">
                  <button
                    onClick={handleAddRoleClick}
                    className="px-3 py-1.5 bg-[#d4a94d]/10 border border-[#d4a94d]/30 text-[#d4a94d] rounded text-xs font-semibold hover:bg-[#d4a94d]/20 transition-colors"
                  >
                    + Add Role
                  </button>
                </div>
              </div>

              {loading ? (
                <LoadingState text="Loading roles..." />
              ) : filteredRoles.length === 0 ? (
                <EmptyState
                  title={query || selectedDeptFilter ? "No roles match your criteria" : "No roles defined yet"}
                  description={query || selectedDeptFilter ? "Try adjusting your filters." : "Roles define positions within departments."}
                  action={
                    !query && !selectedDeptFilter ? (
                      <button
                        onClick={handleAddRoleClick}
                        className="px-4 py-2 mt-2 bg-[#d4a94d] text-black text-xs font-semibold rounded hover:opacity-90 transition-opacity"
                      >
                        + Add Role
                      </button>
                    ) : undefined
                  }
                />
              ) : (
                <div className="bg-[#1a1a1a] border border-[#333] rounded overflow-hidden">
                  <table className="w-full border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#333]">
                        <th className="px-3.5 py-2.5 text-left text-[#d4a94d] font-semibold text-[10px] uppercase tracking-wider">Role Title</th>
                        <th className="px-3.5 py-2.5 text-left text-[#d4a94d] font-semibold text-[10px] uppercase tracking-wider">Department</th>
                        <th className="px-3.5 py-2.5 text-center text-[#d4a94d] font-semibold text-[10px] uppercase tracking-wider">Level</th>
                        <th className="px-3.5 py-2.5 text-center text-[#d4a94d] font-semibold text-[10px] uppercase tracking-wider">Staff</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredRoles.map((role, idx) => {
                        const dept = departments.find(
                          (d) => d.type === role.department || d.name === role.department
                        );
                        return (
                          <tr
                            key={role.id}
                            className={`border-b border-[#2a2a2a] ${idx % 2 === 0 ? "bg-transparent" : "bg-[#151515]"}`}
                          >
                            <td className="px-3.5 py-2.5 text-white font-medium">{role.title}</td>
                            <td className="px-3.5 py-2.5 text-gray-400">{dept?.name || role.department}</td>
                            <td className="px-3.5 py-2.5 text-center">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                                  role.level >= 4
                                    ? "bg-[#d4a94d]/10 text-[#d4a94d]"
                                    : role.level >= 3
                                    ? "bg-blue-500/10 text-blue-400"
                                    : "bg-[#222] text-gray-500"
                                }`}
                              >
                                {roleLevelLabel(role.level)}
                              </span>
                            </td>
                            <td className="px-3.5 py-2.5 text-center text-gray-500">—</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {/* ========== PERMISSIONS TAB ========== */}
          {selectedTab === "permissions" && (
            <>
              <div className="flex gap-3 items-center">
                <select
                  value={selectedRoleFilter}
                  onChange={(e) => setSelectedRoleFilter(e.target.value)}
                  className="px-2.5 py-1.5 bg-[#1a1a1a] border border-[#333] rounded text-[#d4a94d] text-xs focus:outline-none focus:border-[#d4a94d]/50"
                >
                  <option value="">All Roles</option>
                  {filteredPermissions.map((p) => (
                    <option key={p.role} value={p.role}>
                      {p.role.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
                    </option>
                  ))}
                </select>
                <span className="text-[11px] text-gray-500">{filteredPermissions.length} roles with {allPermissions.length} permission categories</span>
              </div>

              <div className="bg-[#1a1a1a] border border-[#333] rounded overflow-x-auto">
                <table className="w-full border-collapse text-[11px]" style={{ minWidth: "600px" }}>
                  <thead>
                    <tr className="border-b border-[#333]">
                      <th
                        className="px-3.5 py-2.5 text-left text-[#d4a94d] font-semibold text-[10px] uppercase tracking-wider sticky left-0 bg-[#1a1a1a] z-10"
                        style={{ minWidth: "150px" }}
                      >
                        Role
                      </th>
                      {allPermissions.map((perm) => (
                        <th
                          key={perm}
                          className="px-2 py-2.5 text-center text-[#d4a94d] font-semibold text-[9px] uppercase tracking-wide whitespace-nowrap"
                          title={perm}
                        >
                          {perm.split(".")[1]}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPermissions.map((entry, idx) => (
                      <tr
                        key={entry.role}
                        className={`border-b border-[#2a2a2a] ${idx % 2 === 0 ? "bg-transparent" : "bg-[#151515]"}`}
                      >
                        <td
                          className="px-3.5 py-2 text-white font-medium sticky left-0 z-10 whitespace-nowrap"
                          style={{ background: idx % 2 === 0 ? "#1a1a1a" : "#151515" }}
                        >
                          {entry.role.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
                        </td>
                        {allPermissions.map((perm) => {
                          const granted = hasPermission(entry.role as UserRole, perm);
                          return (
                            <td key={perm} className="px-2 py-2 text-center">
                              <span
                                className="inline-flex items-center justify-center w-[18px] h-[18px] rounded text-[10px] font-bold"
                                style={{
                                  background: granted ? "rgba(87,201,138,0.12)" : "#222",
                                  color: granted ? "#57c98a" : "#444",
                                }}
                              >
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
                <div className="py-10 text-center text-gray-500 text-xs">No roles found matching your criteria.</div>
              )}
            </>
          )}
        </PageWrapper>
      </section>

      {/* ========== CREATE/EDIT DEPARTMENT MODAL ========== */}
      {isDeptModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          onClick={() => { setIsDeptModalOpen(false); setEditingDepartment(null); }}
        >
          <div
            className="w-full max-w-md bg-[#1a1a1a] rounded-lg border border-[#ffffff0d] p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-5">
              <h2 className="text-base font-bold text-white m-0">
                {editingDepartment ? "Edit Department" : "New Department"}
              </h2>
              <button
                onClick={() => { setIsDeptModalOpen(false); setEditingDepartment(null); }}
                className="text-gray-500 hover:text-white text-lg cursor-pointer bg-transparent border-none"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveDepartment} className="flex flex-col gap-4">
              <div>
                <label className="block text-[11px] font-medium text-gray-400 mb-1.5">Department Name *</label>
                <input
                  type="text"
                  value={deptFormData.name}
                  onChange={(e) => setDeptFormData({ ...deptFormData, name: e.target.value })}
                  placeholder="e.g. VIP Services"
                  required
                  className="w-full px-3 py-2.5 bg-[#222] border border-[#444] rounded text-white text-xs focus:border-[#d4a94d] focus:outline-none transition-colors box-border"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-gray-400 mb-1.5">Department Key (slug) *</label>
                <input
                  type="text"
                  value={deptFormData.type}
                  onChange={(e) =>
                    setDeptFormData({ ...deptFormData, type: e.target.value.toLowerCase().replace(/\s+/g, "_") })
                  }
                  placeholder="e.g. vip_services"
                  required
                  className="w-full px-3 py-2.5 bg-[#222] border border-[#444] rounded text-white text-xs focus:border-[#d4a94d] focus:outline-none transition-colors box-border"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-gray-400 mb-1.5">Department Manager</label>
                <input
                  type="text"
                  value={deptFormData.manager}
                  onChange={(e) => setDeptFormData({ ...deptFormData, manager: e.target.value })}
                  placeholder="e.g. Nadia Rahal"
                  className="w-full px-3 py-2.5 bg-[#222] border border-[#444] rounded text-white text-xs focus:border-[#d4a94d] focus:outline-none transition-colors box-border"
                />
              </div>
              <div className="flex gap-3 justify-end pt-4 border-t border-[#ffffff0d] mt-2">
                <button
                  type="button"
                  onClick={() => { setIsDeptModalOpen(false); setEditingDepartment(null); }}
                  className="px-4 py-2 bg-transparent border border-[#333] rounded text-gray-300 text-xs font-medium cursor-pointer hover:text-white transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={deptFormLoading}
                  className="px-5 py-2 bg-[#d4a94d] border-none rounded text-black text-xs font-semibold cursor-pointer hover:opacity-90 transition-opacity disabled:opacity-50"
                >
                  {deptFormLoading ? "Saving..." : editingDepartment ? "Update Department" : "Create Department"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========== ADD ROLE MODAL ========== */}
      {isRoleModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          onClick={() => setIsRoleModalOpen(false)}
        >
          <div
            className="w-full max-w-md bg-[#1a1a1a] rounded-lg border border-[#ffffff0d] p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-5">
              <h2 className="text-base font-bold text-white m-0">New Role</h2>
              <button
                onClick={() => setIsRoleModalOpen(false)}
                className="text-gray-500 hover:text-white text-lg cursor-pointer bg-transparent border-none"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveRole} className="flex flex-col gap-4">
              <div>
                <label className="block text-[11px] font-medium text-gray-400 mb-1.5">Role Title *</label>
                <input
                  type="text"
                  value={roleFormData.title}
                  onChange={(e) => setRoleFormData({ ...roleFormData, title: e.target.value })}
                  placeholder="e.g. Senior Bartender"
                  required
                  className="w-full px-3 py-2.5 bg-[#222] border border-[#444] rounded text-white text-xs focus:border-[#d4a94d] focus:outline-none transition-colors box-border"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-gray-400 mb-1.5">Department *</label>
                <select
                  value={roleFormData.department}
                  onChange={(e) => setRoleFormData({ ...roleFormData, department: e.target.value })}
                  required
                  className="w-full px-3 py-2.5 bg-[#222] border border-[#444] rounded text-white text-xs focus:border-[#d4a94d] focus:outline-none transition-colors box-border"
                >
                  <option value="">Select a department</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.type}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-gray-400 mb-1.5">Level</label>
                <select
                  value={roleFormData.level}
                  onChange={(e) => setRoleFormData({ ...roleFormData, level: parseInt(e.target.value) })}
                  className="w-full px-3 py-2.5 bg-[#222] border border-[#444] rounded text-white text-xs focus:border-[#d4a94d] focus:outline-none transition-colors box-border"
                >
                  <option value={1}>1 — Entry</option>
                  <option value={2}>2 — Junior</option>
                  <option value={3}>3 — Senior</option>
                  <option value={4}>4 — Lead</option>
                  <option value={5}>5 — Executive</option>
                </select>
              </div>
              <div className="flex gap-3 justify-end pt-4 border-t border-[#ffffff0d] mt-2">
                <button
                  type="button"
                  onClick={() => setIsRoleModalOpen(false)}
                  className="px-4 py-2 bg-transparent border border-[#333] rounded text-gray-300 text-xs font-medium cursor-pointer hover:text-white transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={roleFormLoading}
                  className="px-5 py-2 bg-[#d4a94d] border-none rounded text-black text-xs font-semibold cursor-pointer hover:opacity-90 transition-opacity disabled:opacity-50"
                >
                  {roleFormLoading ? "Saving..." : "Create Role"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
