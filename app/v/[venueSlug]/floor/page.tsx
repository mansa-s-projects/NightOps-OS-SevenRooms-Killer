"use client";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { CommandSidebar } from "@/components/layout/CommandSidebar";
import { CommandHeader } from "@/components/layout/CommandHeader";

type TableStatus = "available" | "booked" | "seated" | "late";

interface FloorTable {
  id: string;
  label: string;
  x: number; // percentage 0-100
  y: number; // percentage 0-100
  w: number; // width in pixels
  h: number; // height in pixels
  shape: "rect" | "circle";
  status: TableStatus;
  minSpend?: number;
  currentSpend?: number;
  guest?: string;
  party?: number;
  server?: string;
}

const MOCK_TABLES: FloorTable[] = [
  // VIP Section
  { id: "v1", label: "VIP-1", x: 10, y: 15, w: 80, h: 80, shape: "rect", status: "seated", minSpend: 2000, currentSpend: 800, guest: "John Doe", party: 4, server: "Alice" },
  { id: "v2", label: "VIP-2", x: 10, y: 35, w: 80, h: 80, shape: "rect", status: "booked", minSpend: 1500, guest: "Mike Johnson", party: 6, server: "Alice" },
  { id: "v3", label: "VIP-3", x: 10, y: 55, w: 80, h: 80, shape: "rect", status: "available", minSpend: 1500 },
  
  // Dance Floor (Round tables)
  { id: "df1", label: "DF-1", x: 45, y: 30, w: 60, h: 60, shape: "circle", status: "seated", minSpend: 500, currentSpend: 650, guest: "Sarah W.", party: 3, server: "Bob" },
  { id: "df2", label: "DF-2", x: 60, y: 30, w: 60, h: 60, shape: "circle", status: "late", minSpend: 500, currentSpend: 0, guest: "Emma D.", party: 4, server: "Bob" },
  { id: "df3", label: "DF-3", x: 45, y: 50, w: 60, h: 60, shape: "circle", status: "available", minSpend: 500 },
  { id: "df4", label: "DF-4", x: 60, y: 50, w: 60, h: 60, shape: "circle", status: "booked", minSpend: 500, guest: "Chris E.", party: 2, server: "Bob" },

  // Bar High Tops
  { id: "b1", label: "BAR-1", x: 80, y: 70, w: 40, h: 40, shape: "rect", status: "available" },
  { id: "b2", label: "BAR-2", x: 85, y: 70, w: 40, h: 40, shape: "rect", status: "seated", minSpend: 0, currentSpend: 120, guest: "Walk-in", party: 2, server: "Charlie" },
  { id: "b3", label: "BAR-3", x: 90, y: 70, w: 40, h: 40, shape: "rect", status: "available" },
];

const STATUS_COLORS: Record<TableStatus, { bg: string; border: string }> = {
  available: { bg: "#57c98a20", border: "#57c98a" },
  booked: { bg: "#e4a94d20", border: "#e4a94d" },
  seated: { bg: "#a555d820", border: "#a555d8" },
  late: { bg: "#eb5b5b20", border: "#eb5b5b" },
};

export default function FloorPlanPage() {
  const params = useParams();
  const router = useRouter();
  const venueSlug = (params?.venueSlug as string) || "ora";
  const [active, setActive] = useState("floor");
  const [query, setQuery] = useState("");
  const [selectedTable, setSelectedTable] = useState<FloorTable | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);

  return (
    <main className="app-shell" style={{ "--accent": "#eb5b5b" } as React.CSSProperties}>
      <CommandSidebar venue={venueSlug} onVenueChange={(v) => router.push("/v/" + v + "/floor")} active={active} onNavChange={(n) => setActive(n)} />
      
      <section className="workspace flex">
        <div className="flex-1 flex flex-col relative">
          <CommandHeader title="Floor Plan" subtitle="TABLE MANAGEMENT" query={query} onQueryChange={setQuery} onAlertsClick={() => {}} onQuickActionClick={() => {}} />
          
          <div className="flex-1 p-6 flex flex-col">
            <div className="flex justify-between items-center mb-4">
              <div className="flex gap-4 items-center">
                <h1 className="text-2xl font-bold text-white">Main Room</h1>
                <div className="flex gap-3 text-xs text-gray-400">
                  <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-[#57c98a]"></div> Available</div>
                  <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-[#e4a94d]"></div> Booked</div>
                  <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-[#a555d8]"></div> Seated</div>
                  <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-[#eb5b5b]"></div> Late</div>
                </div>
              </div>
              <button 
                onClick={() => setIsEditMode(!isEditMode)}
                className={`px-4 py-2 text-sm font-semibold rounded transition-colors ${
                  isEditMode ? "bg-[#eb5b5b] text-white" : "bg-[#222] text-gray-300 hover:text-white border border-[#333]"
                }`}
              >
                {isEditMode ? "Exit Edit Mode" : "Venue Twin Editor"}
              </button>
            </div>

            {/* Canvas Area */}
            <div className="flex-1 bg-[#151515] border border-[#333] rounded-lg relative overflow-hidden shadow-inner select-none">
              
              {/* Floor Background / Grid Mock */}
              <div className="absolute inset-0" style={{ 
                backgroundImage: 'radial-gradient(#333 1px, transparent 1px)', 
                backgroundSize: '20px 20px',
                opacity: isEditMode ? 0.5 : 0.1
              }}></div>
              
              {/* Stage/DJ Booth */}
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-24 bg-[#111] border-b border-l border-r border-[#333] rounded-b-3xl flex items-center justify-center text-[#555] font-bold tracking-widest uppercase">
                DJ Booth
              </div>
              
              {/* Bar Area */}
              <div className="absolute bottom-0 right-10 w-96 h-16 bg-[#111] border-t border-l border-r border-[#333] rounded-t-lg flex items-center justify-center text-[#555] font-bold tracking-widest uppercase">
                Main Bar
              </div>

              {/* Render Tables */}
              {MOCK_TABLES.map((table) => {
                const colors = STATUS_COLORS[table.status];
                const isSelected = selectedTable?.id === table.id;
                
                return (
                  <div
                    key={table.id}
                    onClick={() => !isEditMode && setSelectedTable(table)}
                    className={`absolute flex flex-col items-center justify-center cursor-pointer transition-all ${
                      isEditMode ? "hover:scale-105 cursor-move" : "hover:brightness-125"
                    }`}
                    style={{
                      left: `${table.x}%`,
                      top: `${table.y}%`,
                      width: `${table.w}px`,
                      height: `${table.h}px`,
                      backgroundColor: colors.bg,
                      border: `2px solid ${isSelected ? "#fff" : colors.border}`,
                      borderRadius: table.shape === "circle" ? "50%" : "8px",
                      boxShadow: isSelected ? `0 0 15px ${colors.border}80` : "none",
                      transform: 'translate(-50%, -50%)'
                    }}
                  >
                    <span className="font-bold text-white drop-shadow-md">{table.label}</span>
                    {!isEditMode && table.status !== "available" && (
                      <span className="text-[10px] font-mono mt-1 opacity-80" style={{ color: colors.border }}>
                        {table.party} PAX
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Slide-out Table Details Panel */}
        {selectedTable && !isEditMode && (
          <div className="w-80 bg-[#1a1a1a] border-l border-[#333] flex flex-col shadow-2xl h-full animate-in slide-in-from-right-8 duration-200">
            <div className="p-4 border-b border-[#333] flex justify-between items-center">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: STATUS_COLORS[selectedTable.status].border }}></div>
                {selectedTable.label}
              </h2>
              <button onClick={() => setSelectedTable(null)} className="text-gray-400 hover:text-white">✕</button>
            </div>
            
            <div className="p-6 space-y-6 flex-1 overflow-y-auto">
              {selectedTable.status === "available" ? (
                <div className="text-center text-gray-500 py-10">
                  Table is currently available.
                  <button className="mt-4 px-4 py-2 w-full bg-[#57c98a] text-black font-semibold rounded hover:bg-[#68d99b] transition-colors text-sm">
                    Seat Walk-in
                  </button>
                </div>
              ) : (
                <>
                  <div>
                    <div className="text-xs text-gray-500 uppercase tracking-wider mb-1">Reservation</div>
                    <div className="text-lg font-bold text-white">{selectedTable.guest}</div>
                    <div className="text-sm text-gray-400 mt-1">{selectedTable.party} Guests • Server: {selectedTable.server}</div>
                  </div>

                  {selectedTable.minSpend !== undefined && (
                    <div>
                      <div className="flex justify-between text-xs text-gray-500 uppercase tracking-wider mb-2">
                        <span>Spend Progress</span>
                        <span className="font-mono">${selectedTable.currentSpend || 0} / ${selectedTable.minSpend}</span>
                      </div>
                      <div className="w-full h-2 bg-[#222] rounded-full overflow-hidden">
                        <div 
                          className="h-full transition-all"
                          style={{ 
                            width: `${Math.min(100, ((selectedTable.currentSpend || 0) / selectedTable.minSpend) * 100)}%`,
                            backgroundColor: (selectedTable.currentSpend || 0) >= selectedTable.minSpend ? "#57c98a" : "#d8aa55"
                          }}
                        ></div>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2 pt-4 border-t border-[#333]">
                    <button className="w-full text-left px-3 py-2 text-sm bg-[#222] hover:bg-[#333] border border-[#333] rounded transition-colors text-white">View Guest Profile</button>
                    <button className="w-full text-left px-3 py-2 text-sm bg-[#222] hover:bg-[#333] border border-[#333] rounded transition-colors text-[#57c98a]">Add Order Items</button>
                    <button className="w-full text-left px-3 py-2 text-sm bg-[#222] hover:bg-[#333] border border-[#333] rounded transition-colors text-[#eb5b5b]">Close Table</button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
