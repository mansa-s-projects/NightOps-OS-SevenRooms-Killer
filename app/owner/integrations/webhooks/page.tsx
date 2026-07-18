"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { CommandSidebar } from "@/components/layout/CommandSidebar";

export default function WebhooksPage() {
  const router = useRouter();
  const [activeNav, setActiveNav] = useState("marketplace");

  return (
    <main className="app-shell" style={{ "--accent": "#a555d8" } as React.CSSProperties}>
      <CommandSidebar venue="group" collapsed={false} mobileOpen={false} onToggleCollapse={() => {}} onMobileClose={() => {}} />
      
      <section className="workspace flex flex-col">
        <header className="h-16 bg-[#151515] border-b border-[#333] flex items-center justify-between px-6 shrink-0">
          <div>
            <h1 className="text-white font-bold tracking-wider uppercase text-sm">Integrations Hub</h1>
            <p className="text-xs text-gray-500">WEBHOOKS</p>
          </div>
          <div className="flex gap-4">
            <button onClick={() => router.push("/owner/integrations/marketplace")} className="text-sm text-gray-400 hover:text-white transition-colors">Marketplace</button>
            <button onClick={() => router.push("/owner/integrations/activity")} className="text-sm text-gray-400 hover:text-white transition-colors">Activity Logs</button>
          </div>
        </header>

        <div className="page" style={{ padding: "40px" }}>
          <div className="max-w-4xl mx-auto space-y-8">
            
            <div className="flex justify-between items-end">
              <div>
                <h2 className="text-2xl font-bold text-white mb-2">Webhook Configuration</h2>
                <p className="text-gray-400">Push real-time NightOps events to your external servers.</p>
              </div>
              <button className="px-4 py-2 bg-[#a555d8] text-white font-medium rounded hover:bg-[#b869ea] transition-colors text-sm">
                + Add Endpoint
              </button>
            </div>

            {/* Active Endpoints */}
            <div className="bg-[#1a1a1a] border border-[#333] rounded-lg p-6 shadow-xl space-y-6">
              
              <div className="flex justify-between items-start border-b border-[#333] pb-6">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-1">
                    <div className="w-2 h-2 rounded-full bg-[#57c98a]"></div>
                    <h3 className="font-bold text-white text-lg">Production Analytics Sink</h3>
                  </div>
                  <p className="text-sm font-mono text-[#5588d8]">https://api.mirak-digital.com/webhooks/nightops/ingest</p>
                </div>
                <button className="text-gray-500 hover:text-white">Edit</button>
              </div>

              {/* Event Subscriptions */}
              <div>
                <h4 className="text-sm font-bold text-gray-300 mb-4 uppercase tracking-wider">Subscribed Events</h4>
                <div className="grid grid-cols-2 gap-3">
                  {["reservation.created", "reservation.updated", "guest.arrived", "payment.captured"].map(evt => (
                    <label key={evt} className="flex items-center gap-3 p-3 bg-[#222] border border-[#333] rounded cursor-pointer hover:border-[#555] transition-colors">
                      <input type="checkbox" defaultChecked className="accent-[#a555d8] w-4 h-4" />
                      <span className="font-mono text-sm text-gray-300">{evt}</span>
                    </label>
                  ))}
                  <label className="flex items-center gap-3 p-3 bg-[#222] border border-[#333] rounded cursor-pointer hover:border-[#555] transition-colors">
                    <input type="checkbox" className="accent-[#a555d8] w-4 h-4" />
                    <span className="font-mono text-sm text-gray-500">incident.logged</span>
                  </label>
                </div>
              </div>

              {/* Signing Secret */}
              <div className="pt-6 border-t border-[#333]">
                <h4 className="text-sm font-bold text-gray-300 mb-2 uppercase tracking-wider">Signing Secret</h4>
                <div className="flex gap-2">
                  <input 
                    type="password" 
                    value="whsec_1234567890abcdefghijklmnopqrstuvwxyz" 
                    readOnly 
                    className="flex-1 bg-[#111] border border-[#333] rounded px-3 py-2 text-gray-400 font-mono text-sm focus:outline-none"
                  />
                  <button className="px-4 py-2 bg-[#222] border border-[#333] text-gray-300 rounded hover:text-white transition-colors text-sm">
                    Reveal
                  </button>
                  <button className="px-4 py-2 bg-[#222] border border-[#333] text-[#eb5b5b] rounded hover:bg-[#eb5b5b20] transition-colors text-sm">
                    Rotate
                  </button>
                </div>
                <p className="text-xs text-gray-500 mt-2">Use this secret to verify the webhook payload signature.</p>
              </div>

            </div>

          </div>
        </div>
      </section>
    </main>
  );
}
