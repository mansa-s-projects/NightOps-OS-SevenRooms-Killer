"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { FloorTablesRepository } from "@/lib/repositories/floorTables";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Table, type TableColumn, type TableRow } from "@/components/theatre/Table";

export default function FloorPage() {
  const params = useParams();
  const router = useRouter();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";

  const [tables, setTables] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [venueId, setVenueId] = useState("");
  const [organizationId, setOrganizationId] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTable, setEditingTable] = useState<any>(null);
  const [formData, setFormData] = useState({
    code: "",
    capacity: 2,
    zone: "main",
    status: "available",
    minSpend: 0,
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
      loadTables();
    }
  }, [venueId, organizationId]);

  const loadTables = useCallback(async () => {
    if (!venueId || !organizationId) return;
    try {
      setLoading(true);
      const data = await FloorTablesRepository.list(supabase, {
        organizationId,
        venueId,
      });
      setTables(data || []);
    } catch (err) {
      setError("Failed to load tables");
    } finally {
      setLoading(false);
    }
  }, [supabase, organizationId, venueId]);

  const handleSaveTable = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!formData.code) {
        setError("Table code is required");
        return;
      }
      try {
        if (editingTable) {
          await FloorTablesRepository.update(supabase, editingTable.id, organizationId, formData);
        } else {
          await FloorTablesRepository.create(supabase, {
            organization_id: organizationId,
            venue_id: venueId,
            ...formData,
          });
        }
        setEditingTable(null);
        setIsModalOpen(false);
        setFormData({ code: "", capacity: 2, zone: "main", status: "available", minSpend: 0 });
        loadTables();
      } catch (err) {
        setError("Failed to save table");
      }
    },
    [editingTable, organizationId, venueId, formData, supabase, loadTables]
  );

  const handleDelete = useCallback(
    async (id: string) => {
      if (!confirm("Delete table?")) return;
      try {
        await FloorTablesRepository.delete(supabase, id, organizationId);
        loadTables();
      } catch (err) {
        setError("Failed to delete table");
      }
    },
    [supabase, organizationId, loadTables]
  );

  const filteredTables = useMemo(() => {
    let result = tables;
    if (statusFilter) {
      result = result.filter((t) => t.status === statusFilter);
    }
    if (query) {
      result = result.filter((t) => t.code?.toLowerCase().includes(query.toLowerCase()) || t.zone?.toLowerCase().includes(query.toLowerCase()));
    }
    return result;
  }, [tables, query, statusFilter]);

  const columns: TableColumn[] = [
    { key: "code", label: "TABLE CODE", width: "120px" },
    { key: "capacity", label: "CAPACITY", width: "100px", align: "center" },
    { key: "zone", label: "ZONE", width: "120px" },
    { key: "status", label: "STATUS", width: "110px", align: "center" },
    { key: "minSpend", label: "MIN SPEND", width: "120px", align: "right" },
    { key: "actions", label: "", width: "80px", align: "center" },
  ];

  const renderCell = (row: TableRow, col: TableColumn) => {
    const table = tables.find((t) => t.id === row.id);
    if (!table) return "—";

    if (col.key === "status") {
      const colors: Record<string, string> = {
        available: "#57c98a",
        reserved: "#3b82f6",
        seated: "#a555d8",
        unavailable: "#6b7280",
      };
      return (
        <span
          className="px-2 py-0.5 rounded text-[10px] font-bold uppercase"
          style={{ backgroundColor: `${colors[table.status] || colors.available}20`, color: colors[table.status] || colors.available }}
        >
          {table.status}
        </span>
      );
    }
    if (col.key === "minSpend") {
      return table.minimum_spend ? `AED ${table.minimum_spend.toLocaleString()}` : "—";
    }
    if (col.key === "actions") {
      return (
        <div className="flex gap-2">
          <button
            onClick={() => {
              setEditingTable(table);
              setFormData({
                code: table.code,
                capacity: table.capacity || 2,
                zone: table.zone || "main",
                status: table.status,
                minSpend: table.minimum_spend || 0,
              });
              setIsModalOpen(true);
            }}
            className="text-gray-400 hover:text-blue-400 text-sm"
          >
            ✎
          </button>
          <button
            onClick={() => handleDelete(table.id)}
            className="text-gray-400 hover:text-red-400 text-sm"
          >
            ✕
          </button>
        </div>
      );
    }
    return row[col.key] || "—";
  };

  const tableRows = filteredTables.map((t) => ({
    id: t.id,
    code: t.code,
    capacity: t.capacity || "—",
    zone: t.zone || "—",
    status: t.status,
    minSpend: t.minimum_spend || 0,
  }));

  const statusCounts = {
    available: tables.filter((t) => t.status === "available").length,
    reserved: tables.filter((t) => t.status === "reserved").length,
    seated: tables.filter((t) => t.status === "seated").length,
    unavailable: tables.filter((t) => t.status === "unavailable").length,
  };

  return (
    <>
      <section className="workspace">
        <CommandHeader
          title="Floor Plan"
          subtitle="TABLE MANAGEMENT & LIVE STATUS"
          query={query}
          onQueryChange={setQuery}
          onAlertsClick={() => {}}
          onQuickActionClick={() => {
            setEditingTable(null);
            setFormData({ code: "", capacity: 2, zone: "main", status: "available", minSpend: 0 });
            setIsModalOpen(true);
          }}
        />

        <PageWrapper className="p-4 md:p-10" style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          {error && (
            <div className="p-4 bg-red-500/20 border border-red-500/50 rounded text-red-300 text-sm">
              {error}
              <button onClick={() => setError("")} className="ml-4">Dismiss</button>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {Object.entries(statusCounts).map(([status, count]) => (
              <button
                key={status}
                onClick={() => setStatusFilter(statusFilter === status ? null : status)}
                className={`px-4 py-2 rounded text-sm font-medium ${
                  statusFilter === status
                    ? "bg-[#57c98a] text-black"
                    : "bg-[#222] text-gray-300 hover:text-gray-200"
                }`}
              >
                {status.charAt(0).toUpperCase() + status.slice(1)} ({count})
              </button>
            ))}
          </div>

          {loading ? (
            <div className="text-center py-12 text-gray-400">Loading tables...</div>
          ) : tableRows.length === 0 ? (
            <div className="text-center py-12 bg-[#1a1a1a] border border-[#333] rounded text-gray-400">
              No tables found
            </div>
          ) : (
            <>
              {/* Desktop Table View */}
              <div className="hidden md:block bg-[#1a1a1a] border border-[#333] rounded-lg overflow-hidden shadow-2xl">
                <Table columns={columns} rows={tableRows as any} renderCell={renderCell} striped />
              </div>

              {/* Mobile Card View */}
              <div className="block md:hidden space-y-3">
                {filteredTables.map((table) => {
                  const colors: Record<string, string> = {
                    available: "#57c98a",
                    reserved: "#3b82f6",
                    seated: "#a555d8",
                    unavailable: "#6b7280",
                  };
                  return (
                    <div
                      key={table.id}
                      className="bg-[#151518] border border-white/5 rounded-xl p-4 flex flex-col gap-3 shadow-md"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-extrabold text-[#d8aa55] tracking-wider">
                            {table.code}
                          </span>
                          <span className="text-xs text-white/50">
                            · {table.capacity || 2} PAX
                          </span>
                        </div>
                        <span
                          className="px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider"
                          style={{
                            backgroundColor: `${colors[table.status] || colors.available}15`,
                            color: colors[table.status] || colors.available
                          }}
                        >
                          {table.status}
                        </span>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-white/5">
                        <div className="flex flex-col gap-0.5">
                          <span className="text-[9px] text-white/40 uppercase tracking-wider">Zone / Minimum Spend</span>
                          <span className="text-xs font-semibold text-white/80">
                            {table.zone || "Main"} · {table.minimum_spend ? `AED ${table.minimum_spend.toLocaleString()}` : "No minimum"}
                          </span>
                        </div>

                        <div className="flex gap-2">
                          <button
                            onClick={() => {
                              setEditingTable(table);
                              setFormData({
                                code: table.code,
                                capacity: table.capacity || 2,
                                zone: table.zone || "main",
                                status: table.status,
                                minSpend: table.minimum_spend || 0,
                              });
                              setIsModalOpen(true);
                            }}
                            className="w-8 h-8 rounded-lg bg-white/5 border border-white/5 flex items-center justify-center text-white/60 hover:text-white transition-colors"
                          >
                            ✎
                          </button>
                          <button
                            onClick={() => handleDelete(table.id)}
                            className="w-8 h-8 rounded-lg bg-red-950/20 border border-red-500/10 flex items-center justify-center text-red-400 hover:text-red-300 transition-colors"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </PageWrapper>
      </section>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-[#1a1a1a] rounded-lg shadow-xl border border-[#333] p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-white">{editingTable ? "Edit Table" : "New Table"}</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleSaveTable} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Table Code *</label>
                <input
                  type="text"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                  placeholder="e.g., A1, B3"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Capacity</label>
                  <input
                    type="number"
                    value={formData.capacity}
                    onChange={(e) => setFormData({ ...formData, capacity: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                    min="1"
                    max="12"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Zone</label>
                  <input
                    type="text"
                    value={formData.zone}
                    onChange={(e) => setFormData({ ...formData, zone: e.target.value })}
                    className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                    placeholder="e.g., Main"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Min Spend (AED)</label>
                <input
                  type="number"
                  value={formData.minSpend}
                  onChange={(e) => setFormData({ ...formData, minSpend: parseFloat(e.target.value) })}
                  className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                  min="0"
                />
              </div>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
              >
                <option value="available">Available</option>
                <option value="reserved">Reserved</option>
                <option value="seated">Seated</option>
                <option value="unavailable">Unavailable</option>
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
                  className="px-4 py-2 text-sm rounded bg-[#57c98a] text-black font-medium hover:bg-[#68d99b]"
                >
                  {editingTable ? "Update" : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}