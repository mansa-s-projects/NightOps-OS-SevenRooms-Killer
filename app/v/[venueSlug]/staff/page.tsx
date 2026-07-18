"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { StaffProductionRepository } from "@/lib/repositories/staffProduction";
import { CommandSidebar } from "@/components/layout/CommandSidebar";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Table, type TableColumn, type TableRow } from "@/components/theatre/Table";

export default function WorkforceCommandPage() {
  const params = useParams();
  const router = useRouter();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";
  const [query, setQuery] = useState("");
  const [selectedDept, setSelectedDept] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string | null>(null);
  const [staff, setStaff] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [venueId, setVenueId] = useState("");
  const [organizationId, setOrganizationId] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<any>(null);
  const [formData, setFormData] = useState({
    full_name: "",
    email: "",
    phone: "",
    department: "",
    job_title: "",
    employment_status: "active",
  });

  // Load venue info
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

  // Load staff
  useEffect(() => {
    if (venueId && organizationId) {
      loadStaff();
    }
  }, [venueId, organizationId]);

  const loadStaff = useCallback(async () => {
    if (!venueId || !organizationId) return;
    try {
      setLoading(true);
      const data = await StaffProductionRepository.list(supabase, organizationId, venueId);
      setStaff(data || []);
      setError("");
    } catch (err) {
      console.error("Failed to load staff:", err);
      setError("Failed to load staff");
    } finally {
      setLoading(false);
    }
  }, [supabase, organizationId, venueId]);

  const handleSaveStaff = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!formData.full_name || !formData.email || !formData.department) {
        setError("Please fill all required fields");
        return;
      }
      try {
        if (editingStaff) {
          await StaffProductionRepository.update(supabase, editingStaff.id, organizationId, formData);
        } else {
          await StaffProductionRepository.create(supabase, {
            organization_id: organizationId,
            ...formData,
          });
        }
        setEditingStaff(null);
        setIsModalOpen(false);
        setFormData({ full_name: "", email: "", phone: "", department: "", job_title: "", employment_status: "active" });
        loadStaff();
      } catch (err) {
        setError("Failed to save staff member");
      }
    },
    [editingStaff, organizationId, venueId, formData, supabase, loadStaff]
  );

  const handleDelete = useCallback(
    async (id: string) => {
      if (!confirm("Delete staff member?")) return;
      try {
        await StaffProductionRepository.delete(supabase, id, organizationId);
        loadStaff();
      } catch (err) {
        setError("Failed to delete staff member");
      }
    },
    [supabase, organizationId, loadStaff]
  );

  const coverageData = useMemo(() => {
    const depts = [...new Set(staff.map((s: any) => s.department))];
    return depts.map((dept: any) => ({
      id: dept,
      department: dept,
      required: 3,
      scheduled: staff.filter((s: any) => s.department === dept).length,
      checkedIn: staff.filter((s: any) => s.department === dept && s.employment_status === "active").length,
      shortage: Math.max(0, 3 - staff.filter((s: any) => s.department === dept && s.employment_status === "active").length),
    }));
  }, [staff]);

  // Calculate KPIs
  const kpis = useMemo(() => {
    const scheduled = staff.length;
    const active = staff.filter((s) => s.employment_status === "active").length;
    const inactive = staff.filter((s) => s.employment_status === "inactive").length;
    const depts = [...new Set(staff.map((s) => s.department))].length;
    const openShiftGaps = coverageData.reduce((acc: number, dept: any) => acc + Math.max(0, (dept as any).shortage), 0);

    return {
      scheduled,
      active,
      inactive,
      depts,
      openShiftGaps,
      checkedIn: active,
      onFloor: active,
      late: 0,
      absent: 0,
      onBreak: 0,
      unassigned: 0,
      overtimeRisk: 0,
      complianceWarnings: 0,
    };
  }, [staff, coverageData]);

  // Filter staff
  const filteredStaff = useMemo(() => {
    return staff.filter((s) => {
      const fullName = s.profile?.full_name || s.full_name || "";
      const matchesQuery =
        query === "" ||
        fullName.toLowerCase().includes(query.toLowerCase()) ||
        (s.job_title || "").toLowerCase().includes(query.toLowerCase());
      const matchesDept = !selectedDept || s.department === selectedDept;
      const matchesStatus = !selectedStatus || s.employment_status === selectedStatus;
      return matchesQuery && matchesDept && matchesStatus;
    });
  }, [staff, query, selectedDept, selectedStatus]);

  const staffColumns: TableColumn[] = [
    { key: "name", label: "STAFF NAME", width: "180px" },
    { key: "email", label: "EMAIL", width: "200px" },
    { key: "department", label: "DEPARTMENT", width: "140px" },
    { key: "jobTitle", label: "JOB TITLE", width: "140px" },
    { key: "employmentStatus", label: "STATUS", width: "110px", align: "center" },
    { key: "actions", label: "", width: "80px", align: "center" },
  ];

  const renderStaffCell = (row: TableRow, column: TableColumn) => {
    const staffMember = staff.find((s) => s.id === row.id);
    const fullName = staffMember?.profile?.full_name || staffMember?.full_name || "";

    if (column.key === "name") {
      return <span className="font-semibold text-white">{fullName}</span>;
    }
    if (column.key === "employmentStatus") {
      const statusColors: Record<string, { bg: string; text: string; label: string }> = {
        active: { bg: "#c8e6c920", text: "#57c98a", label: "Active" },
        inactive: { bg: "#37474f20", text: "#6b7280", label: "Inactive" },
        on_leave: { bg: "#fff3cd20", text: "#f59e0b", label: "On Leave" },
      };
      const status = statusColors[row.employmentStatus as string] || statusColors.inactive;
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
        <div className="flex gap-2">
          <button
            onClick={() => {
              setEditingStaff(staffMember);
              setFormData({
                full_name: fullName,
                email: staffMember?.email || "",
                phone: staffMember?.phone || "",
                department: staffMember?.department || "",
                job_title: staffMember?.job_title || "",
                employment_status: staffMember?.employment_status || "active",
              });
              setIsModalOpen(true);
            }}
            className="text-gray-400 hover:text-blue-400 text-sm"
          >
            ✎
          </button>
          <button
            onClick={() => handleDelete(staffMember?.id)}
            className="text-gray-400 hover:text-red-400 text-sm"
          >
            ✕
          </button>
        </div>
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
    { value: "active", label: "Active" },
    { value: "inactive", label: "Inactive" },
    { value: "on_leave", label: "On Leave" },
  ];

  const tableRows = filteredStaff.map((s) => ({
    id: s.id,
    name: s.profile?.full_name || s.full_name || "",
    email: s.email || "",
    department: s.department || "—",
    jobTitle: s.job_title || "—",
    employmentStatus: s.employment_status || "inactive",
  }));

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
          title="Staff Directory"
          subtitle="TEAM MANAGEMENT"
          query={query}
          onQueryChange={setQuery}
          onAlertsClick={() => {}}
          onQuickActionClick={() => {
            setEditingStaff(null);
            setFormData({ full_name: "", email: "", phone: "", department: "", job_title: "", employment_status: "active" });
            setIsModalOpen(true);
          }}
        />

        <PageWrapper style={{ padding: "24px 40px", display: "flex", flexDirection: "column", gap: "32px" }}>
          {/* KPI STRIP */}
          <div className="kpi-strip" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: "12px" }}>
            <KPICard title="Total Staff" value={kpis.scheduled} icon="👥" color="#d4a94d" />
            <KPICard title="Active" value={kpis.active} icon="✓" color="#57c98a" />
            <KPICard title="Inactive" value={kpis.inactive} icon="—" color="#6b7280" />
            <KPICard title="Departments" value={kpis.depts} icon="🏢" color="#3b82f6" />
          </div>

          {/* ERROR */}
          {error && (
            <div className="p-4 bg-red-500/20 border border-red-500/50 rounded text-red-300 text-sm">
              {error}
              <button onClick={() => setError("")} className="ml-4 text-red-300 hover:text-red-200">
                Dismiss
              </button>
            </div>
          )}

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
                Staff Directory
              </h2>
              <button
                onClick={() => {
                  setEditingStaff(null);
                  setFormData({ full_name: "", email: "", phone: "", department: "", job_title: "", employment_status: "active" });
                  setIsModalOpen(true);
                }}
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
                + Add Staff
              </button>
            </div>
            {loading ? (
              <div className="text-center py-12 text-gray-400">Loading staff...</div>
            ) : tableRows.length === 0 ? (
              <div className="text-center py-12 bg-[#1a1a1a] border border-[#333] rounded text-gray-400">
                No staff found
              </div>
            ) : (
              <div className="bg-[#1a1a1a] border border-[#333] rounded-lg overflow-hidden shadow-2xl">
                <Table columns={staffColumns} rows={tableRows as any} renderCell={renderStaffCell} striped />
              </div>
            )}
          </div>
        </PageWrapper>
      </section>

      {/* MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-[#1a1a1a] rounded-lg shadow-xl border border-[#333] p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-white">{editingStaff ? "Edit Staff" : "Add Staff Member"}</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-white">
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveStaff} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Full Name *</label>
                <input
                  type="text"
                  value={formData.full_name}
                  onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Email *</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Phone</label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Department *</label>
                  <input
                    type="text"
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                    placeholder="e.g., Security"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Job Title</label>
                  <input
                    type="text"
                    value={formData.job_title}
                    onChange={(e) => setFormData({ ...formData, job_title: e.target.value })}
                    className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                  />
                </div>
              </div>
              <select
                value={formData.employment_status}
                onChange={(e) => setFormData({ ...formData, employment_status: e.target.value })}
                className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="on_leave">On Leave</option>
              </select>

              <div className="flex gap-3 justify-end pt-4 border-t border-[#333]">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-sm text-gray-300 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm rounded bg-[#d4a94d] text-black font-medium hover:bg-[#e4b95d]"
                >
                  {editingStaff ? "Update" : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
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
