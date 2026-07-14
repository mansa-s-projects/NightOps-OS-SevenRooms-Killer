"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { CommandSidebar } from "@/components/layout/CommandSidebar";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { FloorRepository } from "@/lib/repositories/floor";
import type { VenueKey } from "@/lib/types";

interface Zone {
  id: string;
  code: string;
  name: string;
  color: string;
  capacity: number;
  manager?: string;
  notes: string;
}

const DEMO_ZONES: Record<VenueKey, Zone[]> = {
  group: [],
  ora: [
    { id: "zone_main", code: "MAIN", name: "Main Floor", color: "#3b82f6", capacity: 200, manager: "Ahmed", notes: "Primary dining and dancing area" },
    { id: "zone_vip_e", code: "VIP_E", name: "VIP East", color: "#d4a94d", capacity: 40, manager: "Nadia", notes: "Premium seating section" },
    { id: "zone_vip_w", code: "VIP_W", name: "VIP West", color: "#d4a94d", capacity: 40, manager: "Nadia", notes: "Premium seating section" },
    { id: "zone_bar", code: "BAR", name: "Main Bar", color: "#8b5cf6", capacity: 50, manager: "Yousef", notes: "Standing room and cocktails" },
    { id: "zone_stage", code: "STAGE", name: "Stage & Dance", color: "#f59e0b", capacity: 150, manager: "Rami", notes: "Live performances and dancing" },
  ],
  avenue: [
    { id: "zone_main_av", code: "MAIN", name: "Main Floor", color: "#3b82f6", capacity: 150, manager: "Lina", notes: "Primary area" },
    { id: "zone_vip_av", code: "VIP", name: "VIP Section", color: "#d4a94d", capacity: 30, manager: "Lina", notes: "Exclusive tables" },
    { id: "zone_bar_av", code: "BAR", name: "Bar Area", color: "#8b5cf6", capacity: 40, manager: "Karim", notes: "Main bar" },
  ],
  tape: [
    { id: "zone_main_bt", code: "MAIN", name: "Main Floor", color: "#3b82f6", capacity: 180, manager: "Hassan", notes: "Main dancing area" },
    { id: "zone_bar_bt", code: "BAR", name: "Bar Area", color: "#8b5cf6", capacity: 45, manager: "Hassan", notes: "Bar and standing" },
  ],
};

export default function ZonesPage() {
  const params = useParams();
  const router = useRouter();
  const venueSlug = (params?.venueSlug as VenueKey) || "ora";

  const [zones, setZones] = useState<Zone[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingZone, setEditingZone] = useState<Zone | null>(null);
  const [formData, setFormData] = useState<Partial<Zone>>({});
  const [toast, setToast] = useState("");

  useEffect(() => {
    setZones(DEMO_ZONES[venueSlug] || []);
  }, [venueSlug]);

  const handleAddClick = () => {
    setEditingZone(null);
    setFormData({
      code: "",
      name: "",
      color: "#3b82f6",
      capacity: 50,
      manager: "",
      notes: "",
    });
    setIsModalOpen(true);
  };

  const handleEditClick = (zone: Zone) => {
    setEditingZone(zone);
    setFormData(zone);
    setIsModalOpen(true);
  };

  const handleSave = () => {
    if (!formData.name || !formData.code) {
      setToast("Name and code are required");
      return;
    }

    if (editingZone) {
      setZones((prev) =>
        prev.map((z) =>
          z.id === editingZone.id
            ? { ...editingZone, ...formData }
            : z
        )
      );
      setToast("Zone updated successfully");
    } else {
      const newZone: Zone = {
        id: `zone_${Date.now()}`,
        code: formData.code as string,
        name: formData.name as string,
        color: formData.color || "#3b82f6",
        capacity: formData.capacity || 50,
        manager: formData.manager,
        notes: formData.notes || "",
      };
      setZones((prev) => [...prev, newZone]);
      setToast("Zone created successfully");
    }
    setIsModalOpen(false);
  };

  const handleDelete = (zone: Zone) => {
    if (!confirm(`Delete zone ${zone.name}?`)) return;
    setZones((prev) => prev.filter((z) => z.id !== zone.id));
    setToast("Zone deleted successfully");
  };

  return (
    <main className="app-shell" style={{ "--accent": "#eb5b5b" } as React.CSSProperties}>
      <CommandSidebar venue={venueSlug} onVenueChange={(v) => router.push(`/v/${v}/floor/zones`)} active="floor" onNavChange={() => {}} />
      <section className="workspace flex flex-col">
        <CommandHeader title="Zones & Sections" subtitle="SPATIAL ORGANIZATION" query="" onQueryChange={() => {}} onAlertsClick={() => {}} onQuickActionClick={handleAddClick} />

        <PageWrapper style={{ padding: "24px 40px", display: "flex", flexDirection: "column", gap: "24px" }}>
          {toast && (
            <div style={{ padding: "12px", background: "#57c98a20", border: "1px solid #57c98a", borderRadius: "4px", color: "#57c98a", fontSize: "12px" }}>
              {toast}
            </div>
          )}

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <h2 style={{ fontSize: "16px", fontWeight: "600", color: "#eb5b5b", textTransform: "uppercase", letterSpacing: "0.5px", margin: 0 }}>
                Zones & Sections
              </h2>
              <p style={{ fontSize: "12px", color: "#6b7280", margin: "4px 0 0" }}>
                {zones.length} zones configured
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
              + Add Zone
            </button>
          </div>

          {zones.length === 0 ? (
            <div style={{ padding: "40px", textAlign: "center", color: "#6b7280" }}>
              No zones configured. Click 'Add Zone' to create one.
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "16px" }}>
              {zones.map((zone) => (
                <div
                  key={zone.id}
                  style={{
                    padding: "16px",
                    background: "#1a1a1a",
                    border: "1px solid #333",
                    borderRadius: "6px",
                    borderLeftWidth: "4px",
                    borderLeftColor: zone.color,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", marginBottom: "12px" }}>
                    <div>
                      <h3 style={{ fontSize: "14px", fontWeight: "600", color: "white", margin: 0 }}>{zone.name}</h3>
                      <p style={{ fontSize: "11px", color: "#6b7280", margin: "2px 0 0", fontFamily: "monospace" }}>{zone.code}</p>
                    </div>
                    <button
                      onClick={() => handleEditClick(zone)}
                      style={{
                        padding: "4px 8px",
                        background: "transparent",
                        border: "1px solid #333",
                        color: "#6b7280",
                        borderRadius: "3px",
                        fontSize: "10px",
                        cursor: "pointer",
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
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "12px", fontSize: "12px" }}>
                    <div>
                      <span style={{ display: "block", fontSize: "10px", color: "#6b7280", marginBottom: "2px", textTransform: "uppercase" }}>
                        Capacity
                      </span>
                      <span style={{ fontWeight: "600", color: "white" }}>{zone.capacity} seats</span>
                    </div>
                    <div>
                      <span style={{ display: "block", fontSize: "10px", color: "#6b7280", marginBottom: "2px", textTransform: "uppercase" }}>
                        Manager
                      </span>
                      <span style={{ fontWeight: "500", color: "#ddd" }}>{zone.manager || "Unassigned"}</span>
                    </div>
                  </div>

                  {zone.notes && (
                    <p style={{ fontSize: "11px", color: "#8b8b8b", margin: "0 0 12px", fontStyle: "italic" }}>
                      {zone.notes}
                    </p>
                  )}

                  <button
                    onClick={() => handleDelete(zone)}
                    style={{
                      width: "100%",
                      padding: "6px",
                      background: "transparent",
                      border: "1px solid #ef444440",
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
                      (e.target as HTMLButtonElement).style.borderColor = "#ef444440";
                      (e.target as HTMLButtonElement).style.color = "#6b7280";
                    }}
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          )}
        </PageWrapper>
      </section>

      {/* Modal */}
      {isModalOpen && (
        <div style={{ position: "fixed", inset: 0, zIndex: 50, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.7)", backdropFilter: "blur(4px)" }}>
          <div style={{ width: "100%", maxWidth: "500px", background: "#1a1a1a", borderRadius: "8px", border: "1px solid #333", display: "flex", flexDirection: "column" }}>
            <div style={{ padding: "20px", borderBottom: "1px solid #333", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 style={{ fontSize: "18px", fontWeight: "600", color: "white", margin: 0 }}>
                {editingZone ? "Edit Zone" : "Add Zone"}
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                style={{ background: "transparent", border: "none", color: "#6b7280", fontSize: "24px", cursor: "pointer" }}
              >
                ✕
              </button>
            </div>

            <div style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "16px" }}>
              <div>
                <label style={{ display: "block", fontSize: "11px", fontWeight: "600", color: "#6b7280", marginBottom: "6px" }}>ZONE NAME</label>
                <input
                  type="text"
                  value={formData.name || ""}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  style={{ width: "100%", padding: "8px", background: "#222", border: "1px solid #444", borderRadius: "4px", color: "white" }}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "11px", fontWeight: "600", color: "#6b7280", marginBottom: "6px" }}>CODE</label>
                <input
                  type="text"
                  value={formData.code || ""}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  style={{ width: "100%", padding: "8px", background: "#222", border: "1px solid #444", borderRadius: "4px", color: "white" }}
                />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "11px", fontWeight: "600", color: "#6b7280", marginBottom: "6px" }}>COLOR</label>
                  <div style={{ display: "flex", gap: "8px" }}>
                    {["#3b82f6", "#d4a94d", "#8b5cf6", "#f59e0b", "#57c98a"].map((color) => (
                      <button
                        key={color}
                        onClick={() => setFormData({ ...formData, color })}
                        style={{
                          width: "32px",
                          height: "32px",
                          background: color,
                          border: formData.color === color ? "2px solid white" : "1px solid #555",
                          borderRadius: "4px",
                          cursor: "pointer",
                        }}
                      />
                    ))}
                  </div>
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "11px", fontWeight: "600", color: "#6b7280", marginBottom: "6px" }}>CAPACITY</label>
                  <input
                    type="number"
                    value={formData.capacity || 50}
                    onChange={(e) => setFormData({ ...formData, capacity: parseInt(e.target.value) })}
                    style={{ width: "100%", padding: "8px", background: "#222", border: "1px solid #444", borderRadius: "4px", color: "white" }}
                  />
                </div>
              </div>
              <div>
                <label style={{ display: "block", fontSize: "11px", fontWeight: "600", color: "#6b7280", marginBottom: "6px" }}>MANAGER</label>
                <input
                  type="text"
                  value={formData.manager || ""}
                  onChange={(e) => setFormData({ ...formData, manager: e.target.value })}
                  style={{ width: "100%", padding: "8px", background: "#222", border: "1px solid #444", borderRadius: "4px", color: "white" }}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "11px", fontWeight: "600", color: "#6b7280", marginBottom: "6px" }}>NOTES</label>
                <textarea
                  value={formData.notes || ""}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  style={{ width: "100%", padding: "8px", background: "#222", border: "1px solid #444", borderRadius: "4px", color: "white", minHeight: "80px", fontFamily: "inherit" }}
                />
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
                {editingZone ? "Update" : "Create"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
