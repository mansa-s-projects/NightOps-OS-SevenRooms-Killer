"use client";

import { useState, useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { FloorRepository } from "@/lib/repositories/floor";
import { TableRepository, type TableStatusRecord as TableStatusType } from "@/lib/repositories/table";
import type { VenueKey } from "@/lib/types";

const TABLE_STATUS_COLORS: Record<string, { bg: string; border: string; text: string }> = {
  available: { bg: "#57c98a20", border: "#57c98a", text: "Available" },
  held: { bg: "#3b82f620", border: "#3b82f6", text: "Held" },
  reserved: { bg: "#e4a94d20", border: "#e4a94d", text: "Reserved" },
  arrived: { bg: "#a555d820", border: "#a555d8", text: "Arrived" },
  seated: { bg: "#a555d820", border: "#a555d8", text: "Seated" },
  open: { bg: "#8b5cf620", border: "#8b5cf6", text: "Open" },
  service_requested: { bg: "#f59e0b20", border: "#f59e0b", text: "Service" },
  cleaning_required: { bg: "#ef444420", border: "#ef4444", text: "Cleaning" },
  maintenance: { bg: "#6b728020", border: "#6b7280", text: "Maintenance" },
  closed: { bg: "#6b728020", border: "#6b7280", text: "Closed" },
  blocked: { bg: "#ef444420", border: "#ef4444", text: "Blocked" },
};

interface FloorObjectRenderable {
  id: string;
  objectType: string;
  displayName: string;
  positionX: number;
  positionY: number;
  width: number;
  height: number;
  rotation: number;
  properties: Record<string, any>;
  zIndex: number;
  hidden: boolean;
  layer: string;
}

export default function LiveFloorPage() {
  const params = useParams();
  const router = useRouter();
  const venueSlug = (params?.venueSlug as VenueKey) || "ora";

  const [floorPlan, setFloorPlan] = useState<any>(null);
  const [tableStatuses, setTableStatuses] = useState<Record<string, TableStatusType>>({});
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const canvasRef = useRef<HTMLDivElement>(null);

  // Load floor and table data
  useEffect(() => {
    let cancelled = false;
    const timeout = setTimeout(() => {
      if (!cancelled) { setLoading(false); setError("Request timed out loading floor data."); }
    }, 15000);

    const loadData = async () => {
      try {
        setLoading(true);
        const plan = await FloorRepository.getActiveFloorPlan(venueSlug);
        if (cancelled) return;
        setFloorPlan(plan);

        // Load table statuses
        const tables = await TableRepository.list(venueSlug);
        if (cancelled) return;
        const statuses: Record<string, TableStatusType> = {};
        for (const table of tables) {
          const status = await TableRepository.getStatus(table.id, venueSlug);
          if (status) statuses[table.id] = status;
        }
        if (!cancelled) setTableStatuses(statuses);
      } catch (err) {
        if (!cancelled) {
          console.error("Failed to load floor data:", err);
          setError("Failed to load floor data.");
        }
      } finally {
        if (!cancelled) { setLoading(false); clearTimeout(timeout); }
      }
    };

    loadData();
    return () => { cancelled = true; clearTimeout(timeout); };
  }, [venueSlug]);

  const handleTableClick = (tableId: string) => {
    setSelectedTableId(selectedTableId === tableId ? null : tableId);
  };

  const handleStatusChange = async (tableId: string, newStatus: string) => {
    try {
      const updated = await TableRepository.updateStatus(tableId, venueSlug, newStatus as any, "Operator action");
      setTableStatuses((prev) => ({
        ...prev,
        [tableId]: updated,
      }));
    } catch (err) {
      console.error("Failed to update table status:", err);
    }
  };

  if (loading) {
    return (
      <>
        <section className="workspace">
          <CommandHeader title="Live Floor" subtitle="OPERATIONAL COMMAND" query="" onQueryChange={() => {}} onAlertsClick={() => {}} onQuickActionClick={() => {}} />
          <PageWrapper style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div style={{ color: "#6b7280", fontSize: "14px" }}>Loading floor plan...</div>
          </PageWrapper>
        </section>
      </>
    );
  }

  if (error) {
    return (
      <>
        <section className="workspace">
          <CommandHeader title="Live Floor" subtitle="OPERATIONAL COMMAND" query="" onQueryChange={() => {}} onAlertsClick={() => {}} onQuickActionClick={() => {}} />
          <PageWrapper style={{ display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: "16px" }}>
            <div style={{ color: "#ef4444", fontSize: "14px" }}>{error}</div>
            <button onClick={() => window.location.reload()} style={{ padding: "8px 16px", background: "#333", border: "1px solid #555", borderRadius: "4px", color: "white", cursor: "pointer", fontSize: "12px" }}>Retry</button>
          </PageWrapper>
        </section>
      </>
    );
  }

  if (!floorPlan) {
    return (
      <>
        <section className="workspace">
          <CommandHeader title="Live Floor" subtitle="OPERATIONAL COMMAND" query="" onQueryChange={() => {}} onAlertsClick={() => {}} onQuickActionClick={() => {}} />
          <PageWrapper style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div style={{ color: "#6b7280", fontSize: "14px" }}>No floor plan published for this venue.</div>
          </PageWrapper>
        </section>
      </>
    );
  }

  const tables = floorPlan.objects?.filter((obj: any) => obj.objectType === "table") || [];
  const zones = floorPlan.objects?.filter((obj: any) => obj.objectType === "zone") || [];

  return (
    <>
      <section className="workspace flex flex-col">
        <CommandHeader title="Live Floor" subtitle="OPERATIONAL COMMAND" query="" onQueryChange={() => {}} onAlertsClick={() => {}} onQuickActionClick={() => {}} />

        <div className="flex-1 flex overflow-hidden bg-[#0a0a0a]">
          {/* Main Canvas Area */}
          <div className="flex-1 flex flex-col">
            {/* Floor Name */}
            <div className="px-6 py-3 border-b border-[#333] bg-[#0f0f0f]">
              <h2 className="text-sm font-semibold text-white">{floorPlan.name}</h2>
            </div>

            {/* Canvas */}
            <div
              ref={canvasRef}
              className="flex-1 relative bg-[#151515] overflow-hidden"
              style={{
                backgroundImage: "radial-gradient(#333 0.5px, transparent 0.5px)",
                backgroundSize: "20px 20px",
              }}
            >
              {/* Zones background */}
              {zones.map((zone: any) => (
                <div
                  key={zone.id}
                  className="absolute border-2 border-dashed opacity-30 pointer-events-none"
                  style={{
                    left: `${zone.positionX}px`,
                    top: `${zone.positionY}px`,
                    width: `${zone.width}px`,
                    height: `${zone.height}px`,
                    borderColor: zone.properties?.color || "#666",
                  }}
                >
                  <div className="text-xs text-gray-600 p-1">{zone.displayName}</div>
                </div>
              ))}

              {/* Render Tables */}
              {tables.map((table: any) => {
                const tableStatus = tableStatuses[table.id];
                const status = tableStatus?.status || "available";
                const colors = TABLE_STATUS_COLORS[status];
                const isSelected = selectedTableId === table.id;

                return (
                  <div
                    key={table.id}
                    onClick={() => handleTableClick(table.id)}
                    className="absolute cursor-pointer transition-all hover:brightness-125"
                    style={{
                      left: `${table.positionX}px`,
                      top: `${table.positionY}px`,
                      width: `${table.width}px`,
                      height: `${table.height}px`,
                      backgroundColor: colors.bg,
                      border: `2px solid ${isSelected ? "#fff" : colors.border}`,
                      borderRadius: "6px",
                      boxShadow: isSelected ? `0 0 15px ${colors.border}80` : "none",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      zIndex: isSelected ? 10 : 5,
                    }}
                  >
                    <div className="text-xs font-bold text-white drop-shadow-md">{table.displayName}</div>
                    {status !== "available" && (
                      <div className="text-[10px] font-mono mt-1 opacity-80" style={{ color: colors.border }}>
                        {colors.text}
                      </div>
                    )}
                    {tableStatus?.partySize && (
                      <div className="text-[10px] font-mono opacity-70 text-gray-300">{tableStatus.partySize} PAX</div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Inspector Drawer */}
          {selectedTableId && (
            <div className="w-80 bg-[#1a1a1a] border-l border-[#333] flex flex-col shadow-2xl overflow-hidden">
              {(() => {
                const selectedTable = tables.find((t: any) => t.id === selectedTableId);
                const tableStatus = tableStatuses[selectedTableId];
                const currentStatus = tableStatus?.status || "available";
                const colors = TABLE_STATUS_COLORS[currentStatus];

                return (
                  <>
                    {/* Header */}
                    <div className="p-4 border-b border-[#333] flex justify-between items-center flex-shrink-0">
                      <h3 className="text-lg font-bold text-white">{selectedTable?.displayName}</h3>
                      <button onClick={() => setSelectedTableId(null)} className="text-gray-400 hover:text-white text-xl">
                        ✕
                      </button>
                    </div>

                    {/* Content */}
                    <div className="flex-1 overflow-y-auto p-6 space-y-6">
                      {/* Status */}
                      <div>
                        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</label>
                        <div className="mt-2 inline-flex items-center gap-2 px-3 py-1.5 rounded text-sm font-semibold" style={{ backgroundColor: colors.bg, color: colors.border }}>
                          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: colors.border }}></div>
                          {colors.text}
                        </div>
                      </div>

                      {/* Capacity */}
                      {selectedTable?.properties?.capacity && (
                        <div>
                          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Capacity</label>
                          <div className="mt-1 text-lg font-bold text-white">{selectedTable.properties.capacity} Seats</div>
                        </div>
                      )}

                      {/* Reservation Info */}
                      {tableStatus?.guestName && (
                        <div>
                          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Guest</label>
                          <div className="mt-1 text-base font-semibold text-white">{tableStatus.guestName}</div>
                          {tableStatus.partySize && <div className="text-sm text-gray-400">{tableStatus.partySize} Guests</div>}
                        </div>
                      )}

                      {/* Spend Info */}
                      {selectedTable?.properties?.minSpend && (
                        <div>
                          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Minimum Spend</label>
                          <div className="mt-1 text-base font-semibold text-white">AED {selectedTable.properties.minSpend}</div>
                        </div>
                      )}

                      {/* Actions — proper per-status action buttons */}
                      <div className="space-y-2 pt-4 border-t border-[#333]">
                        {currentStatus === "available" && (
                          <>
                            <button
                              onClick={() => handleStatusChange(selectedTableId, "reserved")}
                              className="w-full px-3 py-2 text-sm bg-[#e4a94d] text-black font-semibold rounded hover:bg-[#f4b95d] transition-colors"
                            >
                              Create Reservation
                            </button>
                            <button
                              onClick={() => handleStatusChange(selectedTableId, "seated")}
                              className="w-full px-3 py-2 text-sm bg-[#a555d8] text-white font-semibold rounded hover:bg-[#b565e0] transition-colors"
                            >
                              Seat Walk In
                            </button>
                            <button
                              onClick={() => handleStatusChange(selectedTableId, "held")}
                              className="w-full px-3 py-2 text-sm bg-[#222] hover:bg-[#333] border border-[#333] text-white rounded transition-colors"
                            >
                              Place Hold
                            </button>
                            <button
                              onClick={() => handleStatusChange(selectedTableId, "seated")}
                              className="w-full px-3 py-2 text-sm bg-[#222] hover:bg-[#333] border border-[#333] text-white rounded transition-colors"
                            >
                              Mark Occupied
                            </button>
                            <button
                              onClick={() => handleStatusChange(selectedTableId, "blocked")}
                              className="w-full px-3 py-2 text-sm bg-[#222] hover:bg-[#333] border border-[#333] text-white rounded transition-colors"
                            >
                              Block Table
                            </button>
                          </>
                        )}
                        {currentStatus === "held" && (
                          <>
                            <button
                              onClick={() => handleStatusChange(selectedTableId, "reserved")}
                              className="w-full px-3 py-2 text-sm bg-[#e4a94d] text-black font-semibold rounded hover:bg-[#f4b95d] transition-colors"
                            >
                              Convert to Reservation
                            </button>
                            <button
                              onClick={() => handleStatusChange(selectedTableId, "available")}
                              className="w-full px-3 py-2 text-sm bg-[#222] hover:bg-[#333] border border-[#333] text-white rounded transition-colors"
                            >
                              Release Hold
                            </button>
                          </>
                        )}
                        {currentStatus === "reserved" && (
                          <>
                            <button
                              onClick={() => handleStatusChange(selectedTableId, "arrived")}
                              className="w-full px-3 py-2 text-sm bg-[#a555d8] text-white font-semibold rounded hover:bg-[#b565e0] transition-colors"
                            >
                              Check In Guest
                            </button>
                            <button
                              onClick={() => handleStatusChange(selectedTableId, "available")}
                              className="w-full px-3 py-2 text-sm bg-[#222] hover:bg-[#333] border border-[#333] text-white rounded transition-colors"
                            >
                              Release (Cancel)
                            </button>
                          </>
                        )}
                        {currentStatus === "arrived" && (
                          <button
                            onClick={() => handleStatusChange(selectedTableId, "seated")}
                            className="w-full px-3 py-2 text-sm bg-[#a555d8] text-white font-semibold rounded hover:bg-[#b565e0] transition-colors"
                          >
                            Seat Party
                          </button>
                        )}
                        {currentStatus === "seated" && (
                          <>
                            <button
                              onClick={() => handleStatusChange(selectedTableId, "open")}
                              className="w-full px-3 py-2 text-sm bg-[#8b5cf6] text-white font-semibold rounded hover:bg-[#9b6cf6] transition-colors"
                            >
                              Open Table Command
                            </button>
                            <button
                              onClick={() => handleStatusChange(selectedTableId, "cleaning_required")}
                              className="w-full px-3 py-2 text-sm bg-[#222] hover:bg-[#333] border border-[#333] text-white rounded transition-colors"
                            >
                              Request Cleaning
                            </button>
                          </>
                        )}
                        {currentStatus === "open" && (
                          <>
                            <button
                              onClick={() => handleStatusChange(selectedTableId, "cleaning_required")}
                              className="w-full px-3 py-2 text-sm bg-[#222] hover:bg-[#333] border border-[#333] text-white rounded transition-colors"
                            >
                              Request Cleaning
                            </button>
                            <button
                              onClick={() => handleStatusChange(selectedTableId, "available")}
                              className="w-full px-3 py-2 text-sm bg-[#57c98a] text-black font-semibold rounded hover:bg-[#67d99a] transition-colors"
                            >
                              Mark Available
                            </button>
                          </>
                        )}
                        {currentStatus === "cleaning_required" && (
                          <button
                            onClick={() => handleStatusChange(selectedTableId, "available")}
                            className="w-full px-3 py-2 text-sm bg-[#57c98a] text-black font-semibold rounded hover:bg-[#67d99a] transition-colors"
                          >
                            Mark Available
                          </button>
                        )}
                        {currentStatus === "maintenance" && (
                          <button
                            onClick={() => handleStatusChange(selectedTableId, "available")}
                            className="w-full px-3 py-2 text-sm bg-[#57c98a] text-black font-semibold rounded hover:bg-[#67d99a] transition-colors"
                          >
                            Mark Available
                          </button>
                        )}
                        {currentStatus === "blocked" && (
                          <button
                            onClick={() => handleStatusChange(selectedTableId, "available")}
                            className="w-full px-3 py-2 text-sm bg-[#57c98a] text-black font-semibold rounded hover:bg-[#67d99a] transition-colors"
                          >
                            Unblock Table
                          </button>
                        )}
                        {currentStatus === "closed" && (
                          <button
                            onClick={() => handleStatusChange(selectedTableId, "available")}
                            className="w-full px-3 py-2 text-sm bg-[#57c98a] text-black font-semibold rounded hover:bg-[#67d99a] transition-colors"
                          >
                            Reopen Table
                          </button>
                        )}
                      </div>
                    </div>
                  </>
                );
              })()}
            </div>
          )}
        </div>
      </section>
    </>
  );
}