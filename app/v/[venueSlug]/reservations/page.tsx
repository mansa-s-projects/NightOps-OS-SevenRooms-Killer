"use client";
import { useState, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import { CommandSidebar } from "@/components/layout/CommandSidebar";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { Table, type TableColumn, type TableRow } from "@/components/theatre/Table";

const STATUS_COLORS: Record<string, string> = {
  pending: "#e4a94d",
  confirmed: "#57c98a",
  seated: "#a555d8",
  cancelled: "#eb5b5b",
  no_show: "#788080",
};

// Mock Data
const MOCK_RESERVATIONS = [
  { id: "1", guest: "John Doe", party: 4, arrival: "10:30 PM", table: "VIP-1", spend: "$1,500", deposit: "$500", status: "confirmed", host: "Jane S." },
  { id: "2", guest: "Sarah Williams", party: 2, arrival: "11:00 PM", table: "BAR-3", spend: "$500", deposit: "$0", status: "pending", host: "Mike R." },
  { id: "3", guest: "Mike Johnson", party: 8, arrival: "11:30 PM", table: "VIP-5", spend: "$3,000", deposit: "$1,000", status: "seated", host: "Jane S." },
  { id: "4", guest: "Emma Davis", party: 6, arrival: "12:00 AM", table: "FLOOR-2", spend: "$1,000", deposit: "$250", status: "cancelled", host: "Sarah W." },
  { id: "5", guest: "Chris Evans", party: 4, arrival: "11:00 PM", table: "VIP-2", spend: "$2,000", deposit: "$500", status: "confirmed", host: "Mike R." },
  { id: "6", guest: "Jessica Alba", party: 2, arrival: "10:00 PM", table: "BAR-1", spend: "$300", deposit: "$0", status: "no_show", host: "Jane S." },
];

export default function ReservationsPage() {
  const params = useParams();
  const router = useRouter();
  const venueSlug = (params?.venueSlug as string) || "ora";
  const [active, setActive] = useState("reservations");
  const [query, setQuery] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const filteredReservations = useMemo(() => {
    return MOCK_RESERVATIONS.filter(r => {
      const matchesSearch = r.guest.toLowerCase().includes(query.toLowerCase()) || r.table.toLowerCase().includes(query.toLowerCase());
      const matchesTab = activeTab === "all" || r.status === activeTab;
      return matchesSearch && matchesTab;
    });
  }, [query, activeTab]);

  const columns: TableColumn[] = [
    { key: "guest", label: "GUEST", width: "200px" },
    { key: "party", label: "PARTY", width: "80px", align: "center" },
    { key: "arrival", label: "ARRIVAL", width: "120px" },
    { key: "table", label: "TABLE", width: "100px", align: "center" },
    { key: "spend", label: "MIN SPEND", width: "120px", align: "right" },
    { key: "deposit", label: "DEPOSIT", width: "100px", align: "right" },
    { key: "host", label: "HOST/PROMOTER", width: "150px" },
    { key: "status", label: "STATUS", width: "120px", align: "center" },
    { key: "actions", label: "", width: "80px", align: "center" },
  ];

  const renderCell = (row: TableRow, column: TableColumn) => {
    if (column.key === "status") {
      const color = STATUS_COLORS[row.status as string] || "#788080";
      return (
        <span 
          className="px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider border"
          style={{ backgroundColor: `${color}20`, borderColor: `${color}40`, color }}
        >
          {row.status}
        </span>
      );
    }
    if (column.key === "actions") {
      return (
        <button className="text-gray-400 hover:text-white transition-colors">
          •••
        </button>
      );
    }
    if (column.key === "table") {
      return <span className="font-mono text-[#d8aa55]">{row.table}</span>;
    }
    return row[column.key];
  };

  const TABS = [
    { id: "all", label: "All Reservations" },
    { id: "pending", label: "Pending" },
    { id: "confirmed", label: "Confirmed" },
    { id: "seated", label: "Seated" },
  ];

  return (
    <main className="app-shell" style={{ "--accent": "#57c98a" } as React.CSSProperties}>
      <CommandSidebar venue={venueSlug} onVenueChange={(v) => router.push("/v/" + v + "/reservations")} active={active} onNavChange={(n) => setActive(n)} />
      <section className="workspace">
        <CommandHeader title="Reservations" subtitle="TABLE MANAGEMENT" query={query} onQueryChange={setQuery} onAlertsClick={() => {}} onQuickActionClick={() => {}} />
        
        <div className="page" style={{ padding: "40px", display: "flex", flexDirection: "column", gap: "24px" }}>
          <div className="flex justify-between items-center">
            <div className="flex gap-2 bg-[#1a1a1a] p-1 rounded-lg border border-[#333]">
              {TABS.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
                    activeTab === tab.id ? "bg-[#333] text-white shadow-sm" : "text-gray-400 hover:text-gray-200"
                  }`}
                >
                  {tab.label}
                  <span className="ml-2 opacity-50 text-xs">
                    {tab.id === "all" ? MOCK_RESERVATIONS.length : MOCK_RESERVATIONS.filter(r => r.status === tab.id).length}
                  </span>
                </button>
              ))}
            </div>
            
            <div className="flex gap-3">
              <button className="px-4 py-2 bg-[#1a1a1a] border border-[#333] rounded text-white hover:bg-[#222] transition-colors text-sm font-medium">
                CSV Export
              </button>
              <button 
                onClick={() => setIsCreateOpen(true)}
                className="px-4 py-2 bg-[#57c98a] text-black font-semibold rounded hover:bg-[#68d99b] transition-colors text-sm"
              >
                + New Reservation
              </button>
            </div>
          </div>

          <div className="bg-[#1a1a1a] border border-[#333] rounded-lg overflow-hidden shadow-2xl">
            <Table
              columns={columns}
              rows={filteredReservations}
              renderCell={renderCell}
              striped
              onRowClick={(row) => console.log("Row clicked", row)}
            />
          </div>
        </div>
      </section>

      {/* Basic Create Modal Stub */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg bg-[#1a1a1a] rounded-lg shadow-xl border border-[#333] p-6 space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-bold text-white">Create Reservation</h2>
              <button onClick={() => setIsCreateOpen(false)} className="text-gray-400 hover:text-white">✕</button>
            </div>
            <p className="text-sm text-gray-400">Fill in the details for the new booking. Double-booking conflicts will be automatically detected.</p>
            
            {/* Form Stub */}
            <div className="grid grid-cols-2 gap-4 mt-4">
              <input type="text" placeholder="Guest Name" className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white" />
              <input type="number" placeholder="Party Size" className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white" />
              <select className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white">
                <option>VIP-1</option>
                <option>VIP-2</option>
                <option>BAR-3</option>
              </select>
              <input type="time" className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white" />
            </div>

            <div className="flex gap-3 justify-end pt-4 mt-4 border-t border-[#333]">
              <button onClick={() => setIsCreateOpen(false)} className="px-4 py-2 text-sm text-gray-300 hover:text-white">Cancel</button>
              <button onClick={() => setIsCreateOpen(false)} className="px-4 py-2 text-sm rounded bg-[#57c98a] text-black font-medium">Save Reservation</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
