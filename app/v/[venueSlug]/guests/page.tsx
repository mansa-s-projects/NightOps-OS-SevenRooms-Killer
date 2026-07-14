"use client";
import { useState, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import { CommandSidebar } from "@/components/layout/CommandSidebar";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Table, type TableColumn, type TableRow } from "@/components/theatre/Table";

const TAG_COLORS: Record<string, string> = {
  VIP: "#d8aa55",
  Whale: "#a555d8",
  Local: "#57c98a",
  Banned: "#eb5b5b",
  Industry: "#5588d8",
};

// Mock Data for CRM
const MOCK_GUESTS = [
  { id: "g_1", name: "John Doe", phone: "+1 555-0192", email: "john@example.com", lifetimeSpend: "$45,000", visits: 12, lastVisit: "2 days ago", tags: ["VIP", "Whale"] },
  { id: "g_2", name: "Sarah Williams", phone: "+1 555-8832", email: "sarah.w@example.com", lifetimeSpend: "$2,500", visits: 3, lastVisit: "1 week ago", tags: ["Local"] },
  { id: "g_3", name: "Mike Johnson", phone: "+1 555-7741", email: "mike.j@example.com", lifetimeSpend: "$120,000", visits: 45, lastVisit: "Yesterday", tags: ["Whale", "Industry"] },
  { id: "g_4", name: "Emma Davis", phone: "+1 555-9921", email: "emma.d@example.com", lifetimeSpend: "$800", visits: 1, lastVisit: "3 months ago", tags: [] },
  { id: "g_5", name: "Chris Evans", phone: "+1 555-4422", email: "chris.e@example.com", lifetimeSpend: "$0", visits: 2, lastVisit: "6 months ago", tags: ["Banned"] },
];

export default function GuestDirectoryPage() {
  const params = useParams();
  const router = useRouter();
  const venueSlug = (params?.venueSlug as string) || "ora";
  const [active, setActive] = useState("guests");
  const [query, setQuery] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const filteredGuests = useMemo(() => {
    return MOCK_GUESTS.filter(g => {
      const searchStr = `${g.name} ${g.phone} ${g.email}`.toLowerCase();
      return searchStr.includes(query.toLowerCase());
    });
  }, [query]);

  const columns: TableColumn[] = [
    { key: "name", label: "GUEST NAME", width: "220px" },
    { key: "contact", label: "CONTACT", width: "200px" },
    { key: "lifetimeSpend", label: "LTV SPEND", width: "120px", align: "right" },
    { key: "visits", label: "VISITS", width: "80px", align: "center" },
    { key: "lastVisit", label: "LAST VISIT", width: "120px", align: "center" },
    { key: "tags", label: "TAGS", width: "200px" },
  ];

  const renderCell = (row: TableRow, column: TableColumn) => {
    if (column.key === "contact") {
      return (
        <div className="flex flex-col">
          <span className="text-gray-300">{row.phone}</span>
          <span className="text-xs text-gray-500">{row.email}</span>
        </div>
      );
    }
    if (column.key === "tags") {
      return (
        <div className="flex gap-1 flex-wrap">
          {(row.tags as string[]).map(tag => {
            const color = TAG_COLORS[tag] || "#788080";
            return (
              <span 
                key={tag}
                className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border"
                style={{ backgroundColor: `${color}20`, borderColor: `${color}40`, color }}
              >
                {tag}
              </span>
            );
          })}
        </div>
      );
    }
    if (column.key === "lifetimeSpend") {
      return <span className="font-mono text-[#57c98a]">{row.lifetimeSpend}</span>;
    }
    if (column.key === "name") {
      return <span className="font-semibold text-white">{row.name}</span>;
    }
    return row[column.key];
  };

  const handleRowClick = (row: TableRow) => {
    router.push(`/v/${venueSlug}/guests/${row.id}`);
  };

  return (
    <main className="app-shell" style={{ "--accent": "#d8aa55" } as React.CSSProperties}>
      <CommandSidebar venue={venueSlug} onVenueChange={(v) => router.push("/v/" + v + "/guests")} active={active} onNavChange={(n) => setActive(n)} />
      <section className="workspace">
        <CommandHeader title="Guest Directory" subtitle="CRM & VIP MANAGEMENT" query={query} onQueryChange={setQuery} onAlertsClick={() => {}} onQuickActionClick={() => {}} />

        <PageWrapper style={{ padding: "40px", display: "flex", flexDirection: "column", gap: "24px" }}>
          
          <div className="flex justify-between items-center">
            <div className="flex gap-4 items-center">
              <h1 className="text-2xl font-bold text-white">Database</h1>
              <span className="px-3 py-1 bg-[#222] rounded-full text-xs text-gray-400 font-mono">
                {MOCK_GUESTS.length} Profiles
              </span>
            </div>
            <div className="flex gap-3">
              <button 
                onClick={() => setIsCreateOpen(true)}
                className="px-4 py-2 bg-[#d8aa55] text-black font-semibold rounded hover:bg-[#e8ba65] transition-colors text-sm"
              >
                + Add Guest
              </button>
            </div>
          </div>

          <div className="bg-[#1a1a1a] border border-[#333] rounded-lg overflow-hidden shadow-2xl">
            <Table
              columns={columns}
              rows={filteredGuests}
              renderCell={renderCell}
              striped
              onRowClick={handleRowClick}
            />
          </div>
        </PageWrapper>
      </section>

      {/* Basic Create Guest Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-[#1a1a1a] rounded-lg shadow-xl border border-[#333] p-6 space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-bold text-white">New Guest Profile</h2>
              <button onClick={() => setIsCreateOpen(false)} className="text-gray-400 hover:text-white">✕</button>
            </div>
            
            <div className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Full Name</label>
                <input type="text" className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white focus:outline-none focus:border-[#d8aa55]" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Phone Number</label>
                  <input type="tel" className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white focus:outline-none focus:border-[#d8aa55]" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Email</label>
                  <input type="email" className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white focus:outline-none focus:border-[#d8aa55]" />
                </div>
              </div>
            </div>

            <div className="flex gap-3 justify-end pt-4 mt-4 border-t border-[#333]">
              <button onClick={() => setIsCreateOpen(false)} className="px-4 py-2 text-sm text-gray-300 hover:text-white">Cancel</button>
              <button onClick={() => setIsCreateOpen(false)} className="px-4 py-2 text-sm rounded bg-[#d8aa55] text-black font-medium">Create Profile</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
