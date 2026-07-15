"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { IncidentsRepository } from "@/lib/repositories/incidents";
import { CommandSidebar } from "@/components/layout/CommandSidebar";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Table, type TableColumn, type TableRow } from "@/components/theatre/Table";

export default function IncidentsPage() {
  const params = useParams();
  const router = useRouter();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";

  const [incidents, setIncidents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [venueId, setVenueId] = useState("");
  const [organizationId, setOrganizationId] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingIncident, setEditingIncident] = useState<any>(null);
  const [formData, setFormData] = useState({
    category: "minor_issue",
    description: "",
    severity: "low",
    location: "",
  });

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

  useEffect(() => {
    if (venueId && organizationId) {
      loadIncidents();
    }
  }, [venueId, organizationId, statusFilter]);

  const loadIncidents = useCallback(async () => {
    if (!venueId || !organizationId) return;
    try {
      setLoading(true);
      const data = await IncidentsRepository.list(supabase, {
        organizationId,
        venueId,
        status: statusFilter || undefined,
      });
      setIncidents(data || []);
    } catch (err) {
      setError("Failed to load incidents");
    } finally {
      setLoading(false);
    }
  }, [supabase, organizationId, venueId, statusFilter]);

  const handleSaveIncident = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!formData.description) {
        setError("Description is required");
        return;
      }
      const { data } = await (supabase as any).auth.getUser();
      const userId = (data?.user as any)?.id || "";
      try {
        if (editingIncident) {
          await IncidentsRepository.update(supabase, editingIncident.id, organizationId, {
            resolution: editingIncident.resolution || "",
          });
        } else {
          await IncidentsRepository.create(supabase, {
            organization_id: organizationId,
            venue_id: venueId,
            reported_by: userId,
            ...formData,
          });
        }
        setEditingIncident(null);
        setIsModalOpen(false);
        setFormData({ category: "minor_issue", description: "", severity: "low", location: "" });
        loadIncidents();
      } catch (err) {
        setError("Failed to save incident");
      }
    },
    [editingIncident, organizationId, venueId, formData, supabase, loadIncidents]
  );

  const filteredIncidents = useMemo(() => {
    let result = incidents;
    if (query) {
      result = result.filter((i) =>
        i.description?.toLowerCase().includes(query.toLowerCase()) ||
        i.category?.toLowerCase().includes(query.toLowerCase())
      );
    }
    return result;
  }, [incidents, query]);

  const columns: TableColumn[] = [
    { key: "category", label: "CATEGORY", width: "140px" },
    { key: "description", label: "DESCRIPTION", width: "280px" },
    { key: "location", label: "LOCATION", width: "120px" },
    { key: "severity", label: "SEVERITY", width: "100px", align: "center" },
    { key: "status", label: "STATUS", width: "100px", align: "center" },
    { key: "actions", label: "", width: "80px", align: "center" },
  ];

  const renderCell = (row: TableRow, col: TableColumn) => {
    const incident = incidents.find((i) => i.id === row.id);
    if (!incident) return "—";

    if (col.key === "severity") {
      const colors: Record<string, string> = {
        low: "#57c98a",
        medium: "#f59e0b",
        high: "#ef4444",
      };
      return (
        <span
          className="px-2 py-0.5 rounded text-[10px] font-bold uppercase"
          style={{ backgroundColor: `${colors[incident.severity] || colors.low}20`, color: colors[incident.severity] || colors.low }}
        >
          {incident.severity}
        </span>
      );
    }
    if (col.key === "status") {
      const colors: Record<string, string> = {
        open: "#3b82f6",
        resolved: "#57c98a",
        closed: "#6b7280",
      };
      return (
        <span
          className="px-2 py-0.5 rounded text-[10px] font-bold uppercase"
          style={{ backgroundColor: `${colors[incident.status] || colors.open}20`, color: colors[incident.status] || colors.open }}
        >
          {incident.status}
        </span>
      );
    }
    if (col.key === "actions") {
      return (
        <div className="flex gap-2">
          <button
            onClick={() => {
              setEditingIncident(incident);
              setFormData({
                category: incident.category,
                description: incident.description,
                severity: incident.severity,
                location: incident.location || "",
              });
              setIsModalOpen(true);
            }}
            className="text-gray-400 hover:text-blue-400 text-sm"
          >
            ✎
          </button>
        </div>
      );
    }
    return row[col.key] || "—";
  };

  const tableRows = filteredIncidents.map((i) => ({
    id: i.id,
    category: i.category || "—",
    description: i.description || "—",
    location: i.location || "—",
    severity: i.severity,
    status: i.status,
  }));

  return (
    <main className="app-shell" style={{ "--accent": "#ef4444" } as React.CSSProperties}>
      <CommandSidebar
        venue={venueSlug}
        onVenueChange={(v) => router.push(`/v/${v}/incidents`)}
        active="incidents"
        onNavChange={() => {}}
      />
      <section className="workspace">
        <CommandHeader
          title="Incidents"
          subtitle="SAFETY & COMPLIANCE TRACKING"
          query={query}
          onQueryChange={setQuery}
          onAlertsClick={() => {}}
          onQuickActionClick={() => {
            setEditingIncident(null);
            setFormData({ type: "minor_issue", description: "", severity: "low", location: "", status: "open" });
            setIsModalOpen(true);
          }}
        />

        <PageWrapper style={{ padding: "40px", display: "flex", flexDirection: "column", gap: "24px" }}>
          {error && (
            <div className="p-4 bg-red-500/20 border border-red-500/50 rounded text-red-300 text-sm">
              {error}
              <button onClick={() => setError("")} className="ml-4">Dismiss</button>
            </div>
          )}

          <div className="flex gap-2">
            {["open", "resolved", "closed"].map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(statusFilter === status ? null : status)}
                className={`px-4 py-2 rounded text-sm font-medium ${
                  statusFilter === status
                    ? status === "resolved" ? "bg-[#57c98a] text-black" : status === "closed" ? "bg-[#6b7280] text-white" : "bg-[#3b82f6] text-white"
                    : "bg-[#222] text-gray-300"
                }`}
              >
                {status.charAt(0).toUpperCase() + status.slice(1)} ({incidents.filter((i) => i.status === status).length})
              </button>
            ))}
          </div>

          {loading ? (
            <div className="text-center py-12 text-gray-400">Loading incidents...</div>
          ) : tableRows.length === 0 ? (
            <div className="text-center py-12 bg-[#1a1a1a] border border-[#333] rounded text-gray-400">
              No incidents found
            </div>
          ) : (
            <div className="bg-[#1a1a1a] border border-[#333] rounded-lg overflow-hidden shadow-2xl">
              <Table columns={columns} rows={tableRows as any} renderCell={renderCell} striped />
            </div>
          )}
        </PageWrapper>
      </section>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-[#1a1a1a] rounded-lg shadow-xl border border-[#333] p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-white">{editingIncident ? "Edit Incident" : "New Incident"}</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleSaveIncident} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Description *</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                  rows={3}
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                  >
                    <option value="minor_issue">Minor Issue</option>
                    <option value="safety_concern">Safety Concern</option>
                    <option value="accident">Accident</option>
                    <option value="conflict">Conflict</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Severity</label>
                  <select
                    value={formData.severity}
                    onChange={(e) => setFormData({ ...formData, severity: e.target.value })}
                    className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Location</label>
                <input
                  type="text"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                  placeholder="e.g., VIP Section"
                />
              </div>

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
                  className="px-4 py-2 text-sm rounded bg-[#ef4444] text-white font-medium hover:bg-[#ff5555]"
                >
                  {editingIncident ? "Update" : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
