"use client";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { CommandSidebar } from "@/components/layout/CommandSidebar";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { Table, type TableColumn, type TableRow } from "@/components/theatre/Table";

const TAG_COLORS: Record<string, string> = {
  VIP: "#d8aa55",
  Whale: "#a555d8",
  Local: "#57c98a",
  Banned: "#eb5b5b",
  Industry: "#5588d8",
};

export default function GuestProfilePage() {
  const params = useParams();
  const router = useRouter();
  const venueSlug = (params?.venueSlug as string) || "ora";
  const guestId = params?.guestId as string;
  const [active, setActive] = useState("guests");
  const [query, setQuery] = useState("");

  // Mock guest data
  const guest = {
    id: guestId,
    name: "John Doe",
    phone: "+1 555-0192",
    email: "john@example.com",
    instagram: "@johndoe",
    lifetimeSpend: "$45,000",
    avgSpend: "$3,750",
    visits: 12,
    noShows: 0,
    tags: ["VIP", "Whale"],
    notes: "Prefers Belvedere over Grey Goose. Extremely allergic to shellfish.",
  };

  const HISTORY_MOCK = [
    { id: "r_1", date: "2026-07-12", event: "Techno Tuesdays", party: 4, spend: "$4,500", table: "VIP-1", status: "Seated" },
    { id: "r_2", date: "2026-06-25", event: "Industry Night", party: 6, spend: "$5,200", table: "VIP-3", status: "Seated" },
    { id: "r_3", date: "2026-05-10", event: "Regular Night", party: 2, spend: "$1,800", table: "FLOOR-5", status: "Seated" },
  ];

  const columns: TableColumn[] = [
    { key: "date", label: "DATE", width: "120px" },
    { key: "event", label: "EVENT", width: "180px" },
    { key: "party", label: "PARTY", width: "80px", align: "center" },
    { key: "table", label: "TABLE", width: "100px", align: "center" },
    { key: "spend", label: "SPEND", width: "120px", align: "right" },
    { key: "status", label: "STATUS", width: "100px", align: "center" },
  ];

  const renderCell = (row: TableRow, column: TableColumn) => {
    if (column.key === "spend") return <span className="font-mono text-[#57c98a]">{row.spend}</span>;
    if (column.key === "table") return <span className="font-mono text-[#d8aa55]">{row.table}</span>;
    return row[column.key];
  };

  return (
    <main className="app-shell" style={{ "--accent": "#d8aa55" } as React.CSSProperties}>
      <CommandSidebar venue={venueSlug} onVenueChange={(v) => router.push("/v/" + v + "/guests")} active={active} onNavChange={(n) => setActive(n)} />
      <section className="workspace">
        <CommandHeader title="Guest Profile" subtitle={guest.name.toUpperCase()} query={query} onQueryChange={setQuery} onAlertsClick={() => {}} onQuickActionClick={() => {}} />
        
        <div className="page" style={{ padding: "40px", display: "flex", flexDirection: "column", gap: "24px" }}>
          
          {/* Back button & Title */}
          <div className="flex items-center gap-4">
            <button onClick={() => router.back()} className="w-10 h-10 rounded-full bg-[#1a1a1a] border border-[#333] flex items-center justify-center text-gray-400 hover:text-white transition-colors">
              ←
            </button>
            <div>
              <h1 className="text-3xl font-bold text-white flex items-center gap-3">
                {guest.name}
                <div className="flex gap-1 mt-1">
                  {guest.tags.map(tag => {
                    const color = TAG_COLORS[tag] || "#788080";
                    return (
                      <span key={tag} className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border" style={{ backgroundColor: `${color}20`, borderColor: `${color}40`, color }}>
                        {tag}
                      </span>
                    );
                  })}
                </div>
              </h1>
              <div className="text-gray-400 text-sm mt-1 flex gap-4">
                <span>{guest.phone}</span>
                <span>{guest.email}</span>
                <span className="text-[#a555d8]">{guest.instagram}</span>
              </div>
            </div>
          </div>

          {/* Top Metrics Strip */}
          <div className="grid grid-cols-4 gap-4">
            {[
              { label: "Lifetime Spend", value: guest.lifetimeSpend, color: "#57c98a" },
              { label: "Avg Spend/Visit", value: guest.avgSpend, color: "#d8aa55" },
              { label: "Total Visits", value: guest.visits, color: "#fff" },
              { label: "No Shows", value: guest.noShows, color: "#eb5b5b" },
            ].map(metric => (
              <div key={metric.label} className="bg-[#1a1a1a] border border-[#333] p-5 rounded-lg flex flex-col justify-center">
                <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">{metric.label}</div>
                <div className="text-2xl font-mono" style={{ color: metric.color }}>{metric.value}</div>
              </div>
            ))}
          </div>

          {/* Body Columns */}
          <div className="grid grid-cols-3 gap-6">
            
            {/* Left Col: Notes & Preferences */}
            <div className="col-span-1 space-y-6">
              <div className="bg-[#1a1a1a] border border-[#333] rounded-lg p-5">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-bold text-white">Internal Notes</h3>
                  <button className="text-xs text-[#d8aa55] hover:underline">Edit</button>
                </div>
                <p className="text-sm text-gray-300 leading-relaxed bg-[#111] p-3 rounded border border-[#222]">
                  {guest.notes}
                </p>
              </div>

              <div className="bg-[#1a1a1a] border border-[#333] rounded-lg p-5">
                <h3 className="font-bold text-white mb-4">Quick Actions</h3>
                <div className="space-y-2">
                  <button className="w-full text-left px-3 py-2 text-sm bg-[#111] hover:bg-[#222] border border-[#222] rounded transition-colors text-white">Create Reservation</button>
                  <button className="w-full text-left px-3 py-2 text-sm bg-[#111] hover:bg-[#222] border border-[#222] rounded transition-colors text-white">Send Message</button>
                  <button className="w-full text-left px-3 py-2 text-sm bg-[#111] hover:bg-[#222] border border-[#222] rounded transition-colors text-red-400">Ban Guest</button>
                </div>
              </div>
            </div>

            {/* Right Col: Historical Visits */}
            <div className="col-span-2">
              <div className="bg-[#1a1a1a] border border-[#333] rounded-lg overflow-hidden h-full">
                <div className="p-4 border-b border-[#333] flex justify-between items-center">
                  <h3 className="font-bold text-white">Visit History</h3>
                </div>
                <Table
                  columns={columns}
                  rows={HISTORY_MOCK}
                  renderCell={renderCell}
                  striped
                />
              </div>
            </div>

          </div>

        </div>
      </section>
    </main>
  );
}
