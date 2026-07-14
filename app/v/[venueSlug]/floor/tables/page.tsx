"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { CommandSidebar } from "@/components/layout/CommandSidebar";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { TableRepository } from "@/lib/repositories/table";
import type { VenueKey } from "@/lib/types";
import type { Table } from "@/lib/repositories/table";

export default function TableInventoryPage() {
  const params = useParams();
  const router = useRouter();
  const venueSlug = (params?.venueSlug as VenueKey) || "ora";

  const [tables, setTables] = useState<Table[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTable, setEditingTable] = useState<Table | null>(null);
  const [formData, setFormData] = useState<Partial<Table>>({});
  const [toast, setToast] = useState("");

  // Load tables
  useEffect(() => {
    const loadTables = async () => {
      try {
        setLoading(true);
        const data = await TableRepository.list(venueSlug);
        setTables(data);
      } catch (err) {
        console.error("Failed to load tables:", err);
      } finally {
        setLoading(false);
      }
    };

    loadTables();
  }, [venueSlug]);

  // Filter tables
  const filteredTables = useMemo(() => {
    return tables.filter((t) => {
      const matchesQuery =
        query === "" ||
        t.displayName.toLowerCase().includes(query.toLowerCase()) ||
        t.tableCode.toLowerCase().includes(query.toLowerCase()) ||
        t.zoneId.toLowerCase().includes(query.toLowerCase());
      const matchesType = !selectedType || t.tableType === selectedType;
      return matchesQuery && matchesType;
    });
  }, [tables, query, selectedType]);

  const tableTypes = [...new Set(tables.map((t) => t.tableType))];

  const handleAddClick = () => {
    setEditingTable(null);
    setFormData({
      tableCode: "",
      displayName: "",
      tableType: "round",
      capacityMin: 2,
      capacityMax: 6,
      standingCapacity: 8,
      minSpend: 500,
      currency: "AED",
      bookable: true,
      vipOnly: false,
      accessible: false,
      combinable: true,
      defaultServerSection: "",
      zoneId: "",
      notes: "",
    });
    setIsModalOpen(true);
  };

  const handleEditClick = (table: Table) => {
    setEditingTable(table);
    setFormData(table);
    setIsModalOpen(true);
  };

  const handleSave = useCallback(async () => {
    try {
      if (editingTable) {
        const updated = await TableRepository.update(editingTable.id, venueSlug, formData);
        setTables((prev) =>
          prev.map((t) => (t.id === editingTable.id ? updated : t))
        );
        setToast("Table updated successfully");
      } else {
        const newTable = await TableRepository.create({
          ...(formData as any),
          venueId: venueSlug,
          floorObjectId: "",
        });
        setTables((prev) => [...prev, newTable]);
        setToast("Table created successfully");
      }
      setIsModalOpen(false);
    } catch (err) {
      setToast(`Error: ${err instanceof Error ? err.message : "Unknown error"}`);
    }
  }, [editingTable, formData, venueSlug]);

  const handleDelete = async (table: Table) => {
    if (!confirm(`Delete table ${table.displayName}? This action cannot be undone.`)) return;

    try {
      await TableRepository.delete(table.id, venueSlug);
      setTables((prev) => prev.filter((t) => t.id !== table.id));
      setToast("Table deleted successfully");
    } catch (err) {
      setToast(`Error: ${err instanceof Error ? err.message : "Failed to delete"}`);
    }
  };

  return (
    <main className="app-shell" style={{ "--accent": "#eb5b5b" } as React.CSSProperties}>
      <CommandSidebar venue={venueSlug} onVenueChange={(v) => router.push(`/v/${v}/floor/tables`)} active="floor" onNavChange={() => {}} />
      <section className="workspace flex flex-col">
        <CommandHeader title="Table Inventory" subtitle="COMPLETE TABLE MANAGEMENT" query={query} onQueryChange={setQuery} onAlertsClick={() => {}} onQuickActionClick={handleAddClick} />

        <PageWrapper style={{ padding: "24px 40px", display: "flex", flexDirection: "column", gap: "24px" }}>
          {toast && (
            <div style={{ padding: "12px", background: "#57c98a20", border: "1px solid #57c98a", borderRadius: "4px", color: "#57c98a", fontSize: "12px" }}>
              {toast}
            </div>
          )}

          {/* Header */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <h2 style={{ fontSize: "16px", fontWeight: "600", color: "#eb5b5b", textTransform: "uppercase", letterSpacing: "0.5px", margin: 0 }}>
                Table Inventory
              </h2>
              <p style={{ fontSize: "12px", color: "#6b7280", margin: "4px 0 0" }}>
                {filteredTables.length} of {tables.length} tables
              </p>
            </div>
            <button
              onClick={handleAddClick}
              style={{
                padding: "8px 16px",
                background: "#eb5b5b",
                color: "white",
                border: "none",
                borderRadius: "4px",
                fontSize: "12px",
                fontWeight: "600",
                cursor: "pointer",
                textTransform: "uppercase",
              }}
            >
              + Add Table
            </button>
          </div>

          {/* Filters */}
          <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
            <select
              value={selectedType || ""}
              onChange={(e) => setSelectedType(e.target.value || null)}
              style={{
                padding: "6px 10px",
                background: "#1a1a1a",
                border: "1px solid #333",
                borderRadius: "4px",
                color: "#eb5b5b",
                fontSize: "12px",
              }}
            >
              <option value="">All Types</option>
              {tableTypes.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          {/* Table List */}
          {loading ? (
            <div style={{ padding: "40px", textAlign: "center", color: "#6b7280" }}>Loading tables...</div>
          ) : filteredTables.length === 0 ? (
            <div style={{ padding: "40px", textAlign: "center", color: "#6b7280" }}>
              {query || selectedType ? "No tables found." : "No tables yet. Click 'Add Table' to create one."}
            </div>
          ) : (
            <div style={{ border: "1px solid #333", borderRadius: "6px", overflow: "hidden", background: "#0f0f0f" }}>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "120px 120px 100px 80px 80px 100px 80px 80px auto",
                  gap: "0",
                  padding: "12px 16px",
                  background: "#1a1a1a",
                  borderBottom: "1px solid #333",
                  fontSize: "11px",
                  fontWeight: "600",
                  color: "#6b7280",
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                }}
              >
                <div>Table</div>
                <div>Code</div>
                <div>Type</div>
                <div>Capacity</div>
                <div>Min Spend</div>
                <div>Zone</div>
                <div>Bookable</div>
                <div>VIP</div>
                <div>Actions</div>
              </div>

              {filteredTables.map((table) => (
                <div
                  key={table.id}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "120px 120px 100px 80px 80px 100px 80px 80px auto",
                    gap: "0",
                    padding: "12px 16px",
                    borderBottom: "1px solid #1a1a1a",
                    alignItems: "center",
                    fontSize: "12px",
                    color: "#ddd",
                  }}
                >
                  <div style={{ fontWeight: "600" }}>{table.displayName}</div>
                  <div style={{ color: "#6b7280", fontFamily: "monospace" }}>{table.tableCode}</div>
                  <div style={{ fontSize: "11px", color: "#6b7280", textTransform: "capitalize" }}>{table.tableType}</div>
                  <div>{table.capacityMax}</div>
                  <div style={{ color: "#57c98a", fontWeight: "500" }}>AED {table.minSpend}</div>
                  <div style={{ fontSize: "11px", color: "#6b7280" }}>{table.zoneId || "—"}</div>
                  <div>{table.bookable ? "✓" : "—"}</div>
                  <div>{table.vipOnly ? "✓" : "—"}</div>
                  <div style={{ display: "flex", gap: "6px" }}>
                    <button
                      onClick={() => handleEditClick(table)}
                      style={{
                        padding: "4px 10px",
                        background: "transparent",
                        border: "1px solid #333",
                        color: "#6b7280",
                        borderRadius: "3px",
                        fontSize: "11px",
                        cursor: "pointer",
                        transition: "all 0.2s",
                      }}
                      onMouseEnter={(e) => {
                        (e.target as HTMLButtonElement).style.borderColor = "#eb5b5b";
                        (e.target as HTMLButtonElement).style.color = "#eb5b5b";
                      }}
                      onMouseLeave={(e) => {
                        (e.target as HTMLButtonElement).style.borderColor = "#333";
                        (e.target as HTMLButtonElement).style.color = "#6b7280";
                      }}
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(table)}
                      style={{
                        padding: "4px 10px",
                        background: "transparent",
                        border: "1px solid #333",
                        color: "#6b7280",
                        borderRadius: "3px",
                        fontSize: "11px",
                        cursor: "pointer",
                        transition: "all 0.2s",
                      }}
                      onMouseEnter={(e) => {
                        (e.target as HTMLButtonElement).style.borderColor = "#ef4444";
                        (e.target as HTMLButtonElement).style.color = "#ef4444";
                      }}
                      onMouseLeave={(e) => {
                        (e.target as HTMLButtonElement).style.borderColor = "#333";
                        (e.target as HTMLButtonElement).style.color = "#6b7280";
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </PageWrapper>
      </section>

      {/* Add/Edit Modal */}
      {isModalOpen && (
        <div style={{ position: "fixed", inset: 0, zIndex: 50, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.7)", backdropFilter: "blur(4px)", padding: "16px" }}>
          <div style={{ width: "100%", maxWidth: "600px", background: "#1a1a1a", borderRadius: "8px", border: "1px solid #333", display: "flex", flexDirection: "column", boxShadow: "0 20px 60px rgba(0,0,0,0.4)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "20px", borderBottom: "1px solid #333" }}>
              <div>
                <h2 style={{ fontSize: "18px", fontWeight: "600", color: "white", margin: 0 }}>{editingTable ? "Edit Table" : "Add Table"}</h2>
                <p style={{ fontSize: "12px", color: "#6b7280", margin: "4px 0 0" }}>{venueSlug.toUpperCase()}</p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                style={{ background: "transparent", border: "none", color: "#6b7280", fontSize: "24px", cursor: "pointer" }}
              >
                ✕
              </button>
            </div>

            <div style={{ flex: 1, overflow: "y-auto", padding: "20px", display: "flex", flexDirection: "column", gap: "16px" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "11px", fontWeight: "600", color: "#6b7280", marginBottom: "6px", textTransform: "uppercase" }}>
                    Table Name
                  </label>
                  <input
                    type="text"
                    value={formData.displayName || ""}
                    onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
                    style={{ width: "100%", padding: "8px", background: "#222", border: "1px solid #444", borderRadius: "4px", color: "white" }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "11px", fontWeight: "600", color: "#6b7280", marginBottom: "6px", textTransform: "uppercase" }}>
                    Code
                  </label>
                  <input
                    type="text"
                    value={formData.tableCode || ""}
                    onChange={(e) => setFormData({ ...formData, tableCode: e.target.value })}
                    style={{ width: "100%", padding: "8px", background: "#222", border: "1px solid #444", borderRadius: "4px", color: "white" }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "11px", fontWeight: "600", color: "#6b7280", marginBottom: "6px", textTransform: "uppercase" }}>
                    Type
                  </label>
                  <select
                    value={formData.tableType || "round"}
                    onChange={(e) => setFormData({ ...formData, tableType: e.target.value as any })}
                    style={{ width: "100%", padding: "8px", background: "#222", border: "1px solid #444", borderRadius: "4px", color: "white" }}
                  >
                    <option value="round">Round</option>
                    <option value="square">Square</option>
                    <option value="rectangle">Rectangle</option>
                    <option value="vip">VIP</option>
                    <option value="booth">Booth</option>
                    <option value="bar">Bar</option>
                    <option value="sofa">Sofa</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "11px", fontWeight: "600", color: "#6b7280", marginBottom: "6px", textTransform: "uppercase" }}>
                    Zone
                  </label>
                  <input
                    type="text"
                    value={formData.zoneId || ""}
                    onChange={(e) => setFormData({ ...formData, zoneId: e.target.value })}
                    placeholder="e.g., zone_main"
                    style={{ width: "100%", padding: "8px", background: "#222", border: "1px solid #444", borderRadius: "4px", color: "white" }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "12px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "11px", fontWeight: "600", color: "#6b7280", marginBottom: "6px", textTransform: "uppercase" }}>
                    Min Capacity
                  </label>
                  <input
                    type="number"
                    value={formData.capacityMin || 2}
                    onChange={(e) => setFormData({ ...formData, capacityMin: parseInt(e.target.value) })}
                    style={{ width: "100%", padding: "8px", background: "#222", border: "1px solid #444", borderRadius: "4px", color: "white" }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "11px", fontWeight: "600", color: "#6b7280", marginBottom: "6px", textTransform: "uppercase" }}>
                    Max Capacity
                  </label>
                  <input
                    type="number"
                    value={formData.capacityMax || 6}
                    onChange={(e) => setFormData({ ...formData, capacityMax: parseInt(e.target.value) })}
                    style={{ width: "100%", padding: "8px", background: "#222", border: "1px solid #444", borderRadius: "4px", color: "white" }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "11px", fontWeight: "600", color: "#6b7280", marginBottom: "6px", textTransform: "uppercase" }}>
                    Min Spend (AED)
                  </label>
                  <input
                    type="number"
                    value={formData.minSpend || 500}
                    onChange={(e) => setFormData({ ...formData, minSpend: parseInt(e.target.value) })}
                    style={{ width: "100%", padding: "8px", background: "#222", border: "1px solid #444", borderRadius: "4px", color: "white" }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <label style={{ display: "flex", alignItems: "center", gap: "8px", color: "#ddd", cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={formData.bookable ?? true}
                    onChange={(e) => setFormData({ ...formData, bookable: e.target.checked })}
                    style={{ cursor: "pointer" }}
                  />
                  <span style={{ fontSize: "12px" }}>Bookable</span>
                </label>
                <label style={{ display: "flex", alignItems: "center", gap: "8px", color: "#ddd", cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={formData.vipOnly ?? false}
                    onChange={(e) => setFormData({ ...formData, vipOnly: e.target.checked })}
                    style={{ cursor: "pointer" }}
                  />
                  <span style={{ fontSize: "12px" }}>VIP Only</span>
                </label>
              </div>
            </div>

            <div style={{ display: "flex", gap: "12px", padding: "16px", borderTop: "1px solid #333", justifyContent: "flex-end" }}>
              <button
                onClick={() => setIsModalOpen(false)}
                style={{ padding: "8px 16px", background: "transparent", border: "1px solid #333", color: "#ddd", borderRadius: "4px", cursor: "pointer", fontSize: "12px" }}
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                style={{ padding: "8px 16px", background: "#eb5b5b", color: "white", border: "none", borderRadius: "4px", cursor: "pointer", fontSize: "12px", fontWeight: "600" }}
              >
                {editingTable ? "Update" : "Create"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
