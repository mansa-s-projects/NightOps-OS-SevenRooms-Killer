"use client";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { CommandSidebar } from "@/components/layout/CommandSidebar";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { Table, type TableColumn, type TableRow } from "@/components/theatre/Table";

const INCIDENT_COLORS: Record<string, string> = {
  Medical: "#eb5b5b",
  Ejection: "#e4a94d",
  Theft: "#a555d8",
  Altercation: "#d85555",
  Other: "#788080",
};

const MOCK_INCIDENTS = [
  { id: "i1", date: "2026-07-12 11:30 PM", type: "Ejection", location: "Main Bar", reportedBy: "Mike Johnson", severity: "Medium" },
  { id: "i2", date: "2026-07-12 01:15 AM", type: "Medical", location: "Dance Floor", reportedBy: "Dave Security", severity: "High" },
  { id: "i3", date: "2026-07-10 10:45 PM", type: "Theft", location: "VIP-2", reportedBy: "Chris Evans", severity: "Low" },
];

export default function IncidentsPage() {
  const params = useParams();
  const router = useRouter();
  const venueSlug = (params?.venueSlug as string) || "ora";
  const [active, setActive] = useState("incidents");
  const [query, setQuery] = useState("");
  const [isReportOpen, setIsReportOpen] = useState(false);

  const columns: TableColumn[] = [
    { key: "date", label: "DATE & TIME", width: "160px" },
    { key: "type", label: "INCIDENT TYPE", width: "150px" },
    { key: "location", label: "LOCATION", width: "150px" },
    { key: "reportedBy", label: "REPORTED BY", width: "150px" },
    { key: "severity", label: "SEVERITY", width: "100px", align: "center" },
    { key: "actions", label: "", width: "80px", align: "center" },
  ];

  const renderCell = (row: TableRow, column: TableColumn) => {
    if (column.key === "type") {
      const color = INCIDENT_COLORS[row.type as string] || "#788080";
      return (
        <span 
          className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border"
          style={{ backgroundColor: `${color}20`, borderColor: `${color}40`, color }}
        >
          {row.type}
        </span>
      );
    }
    if (column.key === "severity") {
      const color = row.severity === "High" ? "#eb5b5b" : row.severity === "Medium" ? "#e4a94d" : "#57c98a";
      return <span style={{ color }} className="font-bold text-sm uppercase tracking-wider">{row.severity}</span>;
    }
    if (column.key === "actions") {
      return <button className="text-[#a555d8] hover:underline text-sm font-medium">View</button>;
    }
    return row[column.key];
  };

  return (
    <main className="app-shell" style={{ "--accent": "#eb5b5b" } as React.CSSProperties}>
      <CommandSidebar venue={venueSlug} onVenueChange={(v) => router.push("/v/" + v + "/incidents")} active={active} onNavChange={(n) => setActive(n)} />
      <section className="workspace">
        <CommandHeader title="Security Incidents" subtitle="COMPLIANCE & LIABILITY" query={query} onQueryChange={setQuery} onAlertsClick={() => {}} onQuickActionClick={() => {}} />
        
        <div className="page" style={{ padding: "40px", display: "flex", flexDirection: "column", gap: "24px" }}>
          
          <div className="flex justify-between items-center">
            <h1 className="text-2xl font-bold text-white">Incident Ledger</h1>
            <div className="flex gap-3">
              <button 
                onClick={() => setIsReportOpen(true)}
                className="px-4 py-2 bg-[#eb5b5b] text-white font-semibold rounded hover:bg-[#ff6b6b] transition-colors text-sm"
              >
                + Log Incident
              </button>
            </div>
          </div>

          <div className="bg-[#1a1a1a] border border-[#333] rounded-lg overflow-hidden shadow-2xl">
            <Table
              columns={columns}
              rows={MOCK_INCIDENTS}
              renderCell={renderCell}
              striped
            />
          </div>
          
          <p className="text-xs text-gray-500 text-center mt-4">
            🔒 Logged incidents are permanently sealed and cannot be deleted for legal compliance.
          </p>

        </div>
      </section>

      {/* Log Incident Modal */}
      {isReportOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-xl bg-[#1a1a1a] rounded-lg shadow-xl border border-[#333] p-6 space-y-4">
            <div className="flex justify-between items-center border-b border-[#333] pb-4">
              <div>
                <h2 className="text-xl font-bold text-white">Log Security Incident</h2>
                <p className="text-xs text-[#eb5b5b] mt-1">WARNING: This record becomes permanent upon submission.</p>
              </div>
              <button onClick={() => setIsReportOpen(false)} className="text-gray-400 hover:text-white">✕</button>
            </div>
            
            <div className="grid grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Incident Type</label>
                <select className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white focus:outline-none focus:border-[#eb5b5b]">
                  <option>Ejection</option>
                  <option>Medical</option>
                  <option>Altercation</option>
                  <option>Theft</option>
                  <option>Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Severity</label>
                <select className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white focus:outline-none focus:border-[#eb5b5b]">
                  <option>Low</option>
                  <option>Medium</option>
                  <option>High</option>
                  <option>Critical (Police/Ambulance)</option>
                </select>
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-medium text-gray-400 mb-1">Location / Table</label>
                <input type="text" placeholder="e.g. Main Bar, VIP-2" className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white focus:outline-none focus:border-[#eb5b5b]" />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-medium text-gray-400 mb-1">Description</label>
                <textarea rows={4} placeholder="Describe the incident in objective detail..." className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white focus:outline-none focus:border-[#eb5b5b] resize-none"></textarea>
              </div>
            </div>

            <div className="flex gap-3 justify-end pt-4 mt-4 border-t border-[#333]">
              <button onClick={() => setIsReportOpen(false)} className="px-4 py-2 text-sm text-gray-300 hover:text-white">Cancel</button>
              <button onClick={() => setIsReportOpen(false)} className="px-4 py-2 text-sm rounded bg-[#eb5b5b] text-white font-bold tracking-wider">SUBMIT LOG</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
