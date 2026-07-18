"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { CommandSidebar } from "@/components/layout/CommandSidebar";

const INTEGRATIONS = [
  { id: "stripe", name: "Stripe", category: "Payments", description: "Process minimum spends and pre-payments securely.", status: "connected" },
  { id: "whatsapp", name: "WhatsApp Business API", category: "Messaging", description: "Automated booking confirmations and guest chat.", status: "disconnected" },
  { id: "sevenrooms", name: "SevenRooms Sync", category: "Legacy Operations", description: "Bi-directional sync for gradual migration.", status: "pending" },
  { id: "sendgrid", name: "Twilio SendGrid", category: "Messaging", description: "Email delivery for receipts and marketing.", status: "disconnected" },
  { id: "xero", name: "Xero", category: "Accounting", description: "Sync daily revenue and nightly ledgers.", status: "disconnected" },
];

export default function MarketplacePage() {
  const router = useRouter();
  const [activeNav, setActiveNav] = useState("marketplace");

  return (
    <main className="app-shell" style={{ "--accent": "#5588d8" } as React.CSSProperties}>
      <CommandSidebar venue="group" collapsed={false} mobileOpen={false} onToggleCollapse={() => {}} onMobileClose={() => {}} />
      
      <section className="workspace flex flex-col">
        {/* Simple Header */}
        <header className="h-16 bg-[#151515] border-b border-[#333] flex items-center justify-between px-6 shrink-0">
          <div>
            <h1 className="text-white font-bold tracking-wider uppercase text-sm">Integrations Hub</h1>
            <p className="text-xs text-gray-500">MARKETPLACE</p>
          </div>
          <div className="flex gap-4">
            <button onClick={() => router.push("/owner/integrations/webhooks")} className="text-sm text-gray-400 hover:text-white transition-colors">Webhooks</button>
            <button onClick={() => router.push("/owner/integrations/activity")} className="text-sm text-gray-400 hover:text-white transition-colors">Activity Logs</button>
          </div>
        </header>

        <div className="page" style={{ padding: "40px" }}>
          <div className="max-w-5xl mx-auto space-y-8">
            
            <div>
              <h2 className="text-2xl font-bold text-white mb-2">Connect Your Ecosystem</h2>
              <p className="text-gray-400">Install and manage third-party applications to extend NightOps OS functionality.</p>
            </div>

            <div className="grid grid-cols-3 gap-6">
              {INTEGRATIONS.map((app) => (
                <div key={app.id} className="bg-[#1a1a1a] border border-[#333] rounded-xl p-6 flex flex-col hover:border-[#5588d8] transition-colors group">
                  <div className="flex justify-between items-start mb-4">
                    <div className="w-12 h-12 bg-[#222] rounded-lg border border-[#333] flex items-center justify-center text-xl shadow-inner group-hover:scale-105 transition-transform">
                      {app.category === "Payments" ? "💳" : app.category === "Messaging" ? "💬" : "🔄"}
                    </div>
                    {app.status === "connected" && (
                      <span className="px-2 py-1 bg-[#57c98a20] text-[#57c98a] text-[10px] font-bold uppercase tracking-wider rounded border border-[#57c98a40]">Active</span>
                    )}
                    {app.status === "pending" && (
                      <span className="px-2 py-1 bg-[#e4a94d20] text-[#e4a94d] text-[10px] font-bold uppercase tracking-wider rounded border border-[#e4a94d40]">Pending</span>
                    )}
                  </div>
                  
                  <h3 className="text-lg font-bold text-white mb-1">{app.name}</h3>
                  <p className="text-sm text-gray-400 leading-relaxed flex-1">{app.description}</p>

                  <div className="mt-6 pt-4 border-t border-[#333]">
                    {app.status === "connected" ? (
                      <button className="w-full py-2 text-sm text-gray-300 bg-[#222] rounded hover:bg-[#333] transition-colors">Configure</button>
                    ) : (
                      <button className="w-full py-2 text-sm text-black bg-white rounded font-medium hover:bg-gray-200 transition-colors">Connect</button>
                    )}
                  </div>
                </div>
              ))}
            </div>

          </div>
        </div>
      </section>
    </main>
  );
}
