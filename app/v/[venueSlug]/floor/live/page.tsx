"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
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

  // Pan and Zoom camera states for mobile viewports
  const [zoomScale, setZoomScale] = useState(1);
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);
  const [isPanning, setIsPanning] = useState(false);
  const startPan = useRef({ x: 0, y: 0 });

  const [isEditMode, setIsEditMode] = useState(false);
  const [designForm, setDesignForm] = useState({
    displayName: "",
    capacity: 4,
    minSpend: 0,
    type: "round",
  });

  const tables = floorPlan?.objects?.filter((obj: any) => obj.objectType === "table") || [];
  const zones = floorPlan?.objects?.filter((obj: any) => obj.objectType === "zone") || [];

  // fitFloor fits the floor plan bounding box to the container dimensions
  const fitFloor = useCallback(() => {
    if (!floorPlan?.objects || floorPlan.objects.length === 0) return;
    
    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;
    
    floorPlan.objects.forEach((obj: any) => {
      minX = Math.min(minX, obj.positionX);
      maxX = Math.max(maxX, obj.positionX + obj.width);
      minY = Math.min(minY, obj.positionY);
      maxY = Math.max(maxY, obj.positionY + obj.height);
    });
    
    const floorW = maxX - minX;
    const floorH = maxY - minY;
    
    const containerW = canvasRef.current ? canvasRef.current.clientWidth : window.innerWidth;
    const containerH = canvasRef.current ? canvasRef.current.clientHeight : window.innerHeight - 200;
    
    const scaleX = (containerW - 40) / (floorW || 1);
    const scaleY = (containerH - 40) / (floorH || 1);
    
    const newScale = Math.max(0.2, Math.min(1.5, Math.min(scaleX, scaleY)));
    setZoomScale(newScale);
    
    // Center the floor layout
    const centerOffsetX = (containerW - floorW * newScale) / 2;
    const centerOffsetY = (containerH - floorH * newScale) / 2;
    setPanX(centerOffsetX / newScale - minX);
    setPanY(centerOffsetY / newScale - minY);
  }, [floorPlan]);

  // Handle auto-fit on load
  useEffect(() => {
    if (floorPlan) {
      const t = setTimeout(fitFloor, 100);
      return () => clearTimeout(t);
    }
  }, [floorPlan, fitFloor]);

  // Pan handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    if (isEditMode) return;
    setIsPanning(true);
    startPan.current = { x: e.clientX - panX * zoomScale, y: e.clientY - panY * zoomScale };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isPanning) return;
    const newPanX = (e.clientX - startPan.current.x) / zoomScale;
    const newPanY = (e.clientY - startPan.current.y) / zoomScale;
    setPanX(newPanX);
    setPanY(newPanY);
  };

  const handleMouseUp = () => {
    setIsPanning(false);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (isEditMode || e.touches.length > 1) return;
    setIsPanning(true);
    const touch = e.touches[0];
    startPan.current = { x: touch.clientX - panX * zoomScale, y: touch.clientY - panY * zoomScale };
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isPanning || e.touches.length > 1) return;
    const touch = e.touches[0];
    const newPanX = (touch.clientX - startPan.current.x) / zoomScale;
    const newPanY = (touch.clientY - startPan.current.y) / zoomScale;
    setPanX(newPanX);
    setPanY(newPanY);
  };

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
        const tablesList = await TableRepository.list(venueSlug);
        if (cancelled) return;
        const statuses: Record<string, TableStatusType> = {};
        for (const table of tablesList) {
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
    if (isEditMode) {
      const selectedTable = tables.find((t: any) => t.id === tableId);
      if (selectedTable) {
        setDesignForm({
          displayName: selectedTable.displayName || "",
          capacity: selectedTable.properties?.capacity || 4,
          minSpend: selectedTable.properties?.minSpend || 0,
          type: selectedTable.properties?.type || "round",
        });
      }
    }
  };

  const handleTableMove = useCallback(async (tableId: string, newX: number, newY: number) => {
    setFloorPlan((prev: any) => {
      if (!prev) return prev;
      const updatedObjects = prev.objects.map((obj: any) => {
        if (obj.id === tableId) {
          return { ...obj, positionX: Math.max(0, newX), positionY: Math.max(0, newY) };
        }
        return obj;
      });
      return { ...prev, objects: updatedObjects };
    });

    try {
      if (floorPlan?.id) {
        await FloorRepository.updateObject(floorPlan.id, venueSlug, tableId, {
          positionX: Math.max(0, newX),
          positionY: Math.max(0, newY),
        });
      }
    } catch (err) {
      console.error("Failed to persist table movement:", err);
    }
  }, [floorPlan?.id, venueSlug]);

  const handleDesignFormChange = async (patch: any) => {
    if (!selectedTableId || !floorPlan) return;

    setFloorPlan((prev: any) => {
      if (!prev) return prev;
      const updatedObjects = prev.objects.map((obj: any) => {
        if (obj.id === selectedTableId) {
          const updatedProps = { ...obj.properties, ...patch };
          return {
            ...obj,
            displayName: patch.displayName !== undefined ? patch.displayName : obj.displayName,
            code: patch.displayName !== undefined ? patch.displayName : obj.code,
            properties: updatedProps,
          };
        }
        return obj;
      });
      return { ...prev, objects: updatedObjects };
    });

    try {
      const selectedTable = tables.find((t: any) => t.id === selectedTableId);
      if (selectedTable) {
        const updatedProps = { ...selectedTable.properties, ...patch };
        await FloorRepository.updateObject(floorPlan.id, venueSlug, selectedTableId, {
          displayName: patch.displayName !== undefined ? patch.displayName : selectedTable.displayName,
          code: patch.displayName !== undefined ? patch.displayName : selectedTable.code,
          properties: updatedProps,
        });
      }
    } catch (err) {
      console.error("Failed to update table design properties:", err);
    }
  };

  const handleDeleteTable = async (tableId: string) => {
    if (!floorPlan) return;
    if (!confirm("Are you sure you want to delete this table?")) return;

    setFloorPlan((prev: any) => {
      if (!prev) return prev;
      return {
        ...prev,
        objects: prev.objects.filter((obj: any) => obj.id !== tableId),
      };
    });
    setSelectedTableId(null);

    try {
      await FloorRepository.deleteObject(floorPlan.id, venueSlug, tableId);
    } catch (err) {
      console.error("Failed to delete table:", err);
    }
  };

  const handleAddTable = async () => {
    if (!floorPlan) return;
    const tableIndex = tables.length + 1;
    const newTableId = `t_new_${Date.now()}`;
    const newTable = {
      id: newTableId,
      objectType: "table",
      code: `T-${tableIndex}`,
      displayName: `T-${tableIndex}`,
      positionX: 200 + (tables.length % 5) * 60,
      positionY: 200 + Math.floor(tables.length / 5) * 60,
      width: 55,
      height: 55,
      rotation: 0,
      properties: { type: "round", capacity: 4, minSpend: 500 },
      zIndex: 2,
      locked: false,
      hidden: false,
      layer: "tables",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setFloorPlan((prev: any) => {
      if (!prev) return prev;
      return {
        ...prev,
        objects: [...prev.objects, newTable],
      };
    });
    setSelectedTableId(newTableId);
    setDesignForm({
      displayName: newTable.displayName,
      capacity: newTable.properties.capacity,
      minSpend: newTable.properties.minSpend,
      type: newTable.properties.type,
    });

    try {
      await FloorRepository.addObject(floorPlan.id, venueSlug, newTable as any);
    } catch (err) {
      console.error("Failed to add table:", err);
    }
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

  return (
    <>
      <section className="workspace flex flex-col">
        <CommandHeader title="Live Floor" subtitle="OPERATIONAL COMMAND" query="" onQueryChange={() => {}} onAlertsClick={() => {}} onQuickActionClick={() => {}} />

        <div className="flex-1 flex overflow-hidden bg-[#0a0a0a]">
          {/* Main Canvas Area */}
          <div className="flex-1 flex flex-col">
            {/* Floor Name / Mode Selector */}
            <div className="px-6 py-3 border-b border-[#333] bg-[#0f0f0f] flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">{floorPlan.name}</h2>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => {
                    setIsEditMode(!isEditMode);
                    setSelectedTableId(null);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-colors ${
                    isEditMode
                      ? "bg-amber-500 text-black hover:bg-amber-400 font-bold"
                      : "bg-[#222] text-gray-300 hover:text-white border border-[#333]"
                  }`}
                >
                  {isEditMode ? "💾 Exit Design Mode" : "📐 Edit Layout (Move Tables)"}
                </button>
                {isEditMode && (
                  <button
                    onClick={handleAddTable}
                    className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold uppercase tracking-wider transition-colors"
                  >
                    ＋ Add Table
                  </button>
                )}
              </div>
            </div>

            {/* Canvas */}
            <div
              ref={canvasRef}
              className={`flex-1 relative bg-[#151515] overflow-hidden ${isPanning ? 'cursor-grabbing' : 'cursor-grab'}`}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleMouseUp}
              style={{
                backgroundImage: "radial-gradient(#333 0.5px, transparent 0.5px)",
                backgroundSize: `${20 * zoomScale}px ${20 * zoomScale}px`,
                backgroundPosition: `${panX * zoomScale}px ${panY * zoomScale}px`,
              }}
            >
              {/* Floating Camera Controls for Mobile & Desktop Fit */}
              <div className="absolute right-4 top-4 z-20 flex flex-col gap-2 pointer-events-auto">
                <button
                  onClick={() => setZoomScale(z => Math.min(2.0, z + 0.15))}
                  className="w-10 h-10 rounded-xl bg-black/85 border border-white/10 flex items-center justify-center text-white text-lg font-bold hover:bg-[#222] transition-colors"
                >
                  ＋
                </button>
                <button
                  onClick={() => setZoomScale(z => Math.max(0.15, z - 0.15))}
                  className="w-10 h-10 rounded-xl bg-black/85 border border-white/10 flex items-center justify-center text-white text-lg font-bold hover:bg-[#222] transition-colors"
                >
                  －
                </button>
                <button
                  onClick={fitFloor}
                  className="w-10 h-10 rounded-xl bg-black/85 border border-white/10 flex items-center justify-center text-white text-[10px] font-bold hover:bg-[#222] transition-colors uppercase tracking-wider"
                  title="Fit Floor"
                >
                  FIT
                </button>
              </div>

              {/* Transform Wrapper for panning & zooming */}
              <div
                style={{
                  transform: `scale(${zoomScale}) translate(${panX}px, ${panY}px)`,
                  transformOrigin: "top left",
                  position: "absolute",
                  inset: 0,
                  width: "100%",
                  height: "100%",
                  pointerEvents: "none",
                }}
              >
                <div style={{ pointerEvents: "auto", width: "100%", height: "100%", position: "relative" }}>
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

                if (isEditMode) {
                  return (
                    <motion.div
                      key={table.id}
                      drag
                      dragMomentum={false}
                      onDragEnd={(_, info) => {
                        const newX = table.positionX + info.offset.x;
                        const newY = table.positionY + info.offset.y;
                        handleTableMove(table.id, newX, newY);
                      }}
                      onClick={() => handleTableClick(table.id)}
                      initial={{ x: table.positionX, y: table.positionY }}
                      animate={{ x: table.positionX, y: table.positionY }}
                      className="absolute cursor-grab active:cursor-grabbing border-2"
                      style={{
                        width: `${table.width}px`,
                        height: `${table.height}px`,
                        backgroundColor: "#151515",
                        borderColor: isSelected ? "#fff" : "#e4a94d",
                        borderRadius: "6px",
                        boxShadow: isSelected ? "0 0 15px rgba(228, 169, 77, 0.4)" : "none",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        justifyContent: "center",
                        zIndex: isSelected ? 10 : 5,
                      }}
                    >
                      <div className="text-[9px] text-[#e4a94d] font-bold tracking-wider">DRAG</div>
                      <div className="text-xs font-bold text-white mt-0.5">{table.displayName}</div>
                      <div className="text-[8px] text-gray-500 mt-0.5">{table.properties?.capacity || 4}p</div>
                    </motion.div>
                  );
                }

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
            </div>
          </div>

          {/* Inspector Drawer */}
          {selectedTableId && (
            <div className="w-80 bg-[#1a1a1a] border-l border-[#333] flex flex-col shadow-2xl overflow-hidden animate-in slide-in-from-right duration-200">
              {(() => {
                const selectedTable = tables.find((t: any) => t.id === selectedTableId);
                if (!selectedTable) return null;

                if (isEditMode) {
                  return (
                    <>
                      {/* Header */}
                      <div className="p-4 border-b border-[#333] flex justify-between items-center flex-shrink-0">
                        <h3 className="text-lg font-bold text-white">Edit Table</h3>
                        <button onClick={() => setSelectedTableId(null)} className="text-gray-400 hover:text-white text-xl">
                          ✕
                        </button>
                      </div>

                      {/* Content */}
                      <div className="flex-1 overflow-y-auto p-6 space-y-6">
                        {/* Table Label */}
                        <div>
                          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Table Code / Label</label>
                          <input
                            type="text"
                            value={designForm.displayName}
                            onChange={(e) => {
                              const val = e.target.value;
                              setDesignForm((prev) => ({ ...prev, displayName: val }));
                              handleDesignFormChange({ displayName: val });
                            }}
                            className="w-full mt-2 px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm focus:outline-none focus:border-[#d8aa55]"
                          />
                        </div>

                        {/* Capacity */}
                        <div>
                          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Seating Capacity</label>
                          <input
                            type="number"
                            min={1}
                            max={20}
                            value={designForm.capacity}
                            onChange={(e) => {
                              const val = parseInt(e.target.value) || 2;
                              setDesignForm((prev) => ({ ...prev, capacity: val }));
                              handleDesignFormChange({ capacity: val });
                            }}
                            className="w-full mt-2 px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm focus:outline-none focus:border-[#d8aa55]"
                          />
                        </div>

                        {/* Min Spend */}
                        <div>
                          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Minimum Spend (AED)</label>
                          <input
                            type="number"
                            min={0}
                            value={designForm.minSpend}
                            onChange={(e) => {
                              const val = parseFloat(e.target.value) || 0;
                              setDesignForm((prev) => ({ ...prev, minSpend: val }));
                              handleDesignFormChange({ minSpend: val });
                            }}
                            className="w-full mt-2 px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm focus:outline-none focus:border-[#d8aa55]"
                          />
                        </div>

                        {/* Table Type */}
                        <div>
                          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Table Type / Shape</label>
                          <select
                            value={designForm.type}
                            onChange={(e) => {
                              const val = e.target.value;
                              setDesignForm((prev) => ({ ...prev, type: val }));
                              handleDesignFormChange({ type: val });
                            }}
                            className="w-full mt-2 px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm focus:outline-none focus:border-[#d8aa55]"
                          >
                            <option value="round">Round Table</option>
                            <option value="square">Square Table</option>
                            <option value="vip">VIP Sofa</option>
                            <option value="long">Long Table</option>
                          </select>
                        </div>

                        {/* Delete Action */}
                        <div className="pt-6 border-t border-[#333]">
                          <button
                            onClick={() => handleDeleteTable(selectedTableId)}
                            className="w-full px-3 py-2.5 text-xs bg-red-600/20 hover:bg-red-600/30 text-red-400 font-semibold rounded border border-red-500/30 transition-colors"
                          >
                            🗑 Delete Table
                          </button>
                        </div>
                      </div>
                    </>
                  );
                }

                // View Mode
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

                      {/* Actions */}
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