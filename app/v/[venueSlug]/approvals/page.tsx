"use client";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { CommandSidebar } from "@/components/layout/CommandSidebar";
import { CommandHeader } from "@/components/layout/CommandHeader";

const MOCK_APPROVALS = [
  { id: "a1", type: "Comp Drinks", requestedBy: "Chris Evans (Waiter)", amount: "$120", reason: "Guest birthday, VIP-1", time: "2 mins ago", status: "pending" },
  { id: "a2", type: "VIP Door Override", requestedBy: "Sarah W. (Hostess)", amount: "N/A", reason: "Friends of DJ, not on list", time: "5 mins ago", status: "pending" },
  { id: "a3", type: "Min Spend Waiver", requestedBy: "Jessica A. (Waiter)", amount: "-$500", reason: "Guests leaving early, dispute", time: "15 mins ago", status: "pending" },
];

export default function ApprovalsPage() {
  const params = useParams();
  const router = useRouter();
  const venueSlug = (params?.venueSlug as string) || "ora";
  const [active, setActive] = useState("approvals");
  const [query, setQuery] = useState("");
  const [approvals, setApprovals] = useState(MOCK_APPROVALS);

  const handleAction = (id: string, action: "approved" | "denied") => {
    setApprovals(prev => prev.filter(a => a.id !== id));
    // In reality, this triggers a server action
  };

  return (
    <main className="app-shell" style={{ "--accent": "#e4a94d" } as React.CSSProperties}>
      <CommandSidebar venue={venueSlug} onVenueChange={(v) => router.push("/v/" + v + "/approvals")} active={active} onNavChange={(n) => setActive(n)} />
      <section className="workspace">
        <CommandHeader title="Approvals" subtitle="MANAGERIAL INBOX" query={query} onQueryChange={setQuery} onAlertsClick={() => {}} onQuickActionClick={() => {}} />
        
        <div className="page" style={{ padding: "40px", display: "flex", flexDirection: "column", gap: "24px" }}>
          
          <div className="flex justify-between items-center">
            <h1 className="text-2xl font-bold text-white">Pending Requests</h1>
            <span className="px-3 py-1 bg-[#e4a94d20] border border-[#e4a94d] text-[#e4a94d] rounded-full text-xs font-bold uppercase tracking-wider">
              {approvals.length} Actions Required
            </span>
          </div>

          <div className="grid gap-4">
            {approvals.length === 0 ? (
              <div className="bg-[#1a1a1a] border border-[#333] rounded-lg p-10 text-center text-gray-500">
                Inbox is clear. No pending approvals.
              </div>
            ) : (
              approvals.map(req => (
                <div key={req.id} className="bg-[#1a1a1a] border border-[#333] rounded-lg p-5 flex items-center justify-between shadow-xl">
                  <div className="flex gap-6 items-center">
                    <div className="w-12 h-12 rounded bg-[#222] border border-[#333] flex items-center justify-center text-xl">
                      🔔
                    </div>
                    <div>
                      <div className="flex items-center gap-3 mb-1">
                        <h3 className="font-bold text-lg text-white">{req.type}</h3>
                        <span className="text-xs text-gray-500">{req.time}</span>
                      </div>
                      <p className="text-sm text-gray-400">
                        <strong className="text-gray-300">{req.requestedBy}</strong> requests approval.
                      </p>
                      <p className="text-sm text-gray-400 mt-1">
                        Reason: <span className="italic text-[#e4a94d]">"{req.reason}"</span> {req.amount !== "N/A" && `• Amount: ${req.amount}`}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex gap-3">
                    <button 
                      onClick={() => handleAction(req.id, "denied")}
                      className="px-5 py-2 bg-[#222] border border-[#eb5b5b] text-[#eb5b5b] font-medium rounded hover:bg-[#eb5b5b20] transition-colors text-sm"
                    >
                      Deny
                    </button>
                    <button 
                      onClick={() => handleAction(req.id, "approved")}
                      className="px-5 py-2 bg-[#57c98a] text-black font-semibold rounded hover:bg-[#68d99b] transition-colors text-sm"
                    >
                      Approve
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

        </div>
      </section>
    </main>
  );
}
