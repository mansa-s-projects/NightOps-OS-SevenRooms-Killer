"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { CommandSidebar } from "@/components/layout/CommandSidebar";

const MOCK_LOGS = [
  { id: "req_992", time: "10:42:01.324 AM", method: "POST", endpoint: "/webhooks/stripe/payment", status: 200, latency: "42ms" },
  { id: "req_991", time: "10:41:15.112 AM", method: "POST", endpoint: "/api/sevenrooms/sync", status: 200, latency: "125ms" },
  { id: "req_990", time: "10:40:05.999 AM", method: "POST", endpoint: "/webhooks/whatsapp/delivery", status: 400, latency: "18ms", error: "Missing required template_id" },
  { id: "req_989", time: "10:38:22.451 AM", method: "POST", endpoint: "/api/sevenrooms/sync", status: 500, latency: "3004ms", error: "Connection timeout to upstream server" },
  { id: "req_988", time: "10:35:10.001 AM", method: "GET", endpoint: "/api/health", status: 200, latency: "1ms" },
];

export default function ActivityLogsPage() {
  const router = useRouter();
  const [activeNav, setActiveNav] = useState("marketplace");

  return (
    <main className="app-shell" style={{ "--accent": "#57c98a" } as React.CSSProperties}>
      <CommandSidebar venue="group" collapsed={false} mobileOpen={false} onToggleCollapse={() => {}} onMobileClose={() => {}} />
      
      <section className="workspace flex flex-col">
        <header className="h-16 bg-[#151515] border-b border-[#333] flex items-center justify-between px-6 shrink-0">
          <div>
            <h1 className="text-white font-bold tracking-wider uppercase text-sm">Integrations Hub</h1>
            <p className="text-xs text-gray-500">ACTIVITY LOGS</p>
          </div>
          <div className="flex gap-4">
            <button onClick={() => router.push("/owner/integrations/marketplace")} className="text-sm text-gray-400 hover:text-white transition-colors">Marketplace</button>
            <button onClick={() => router.push("/owner/integrations/webhooks")} className="text-sm text-gray-400 hover:text-white transition-colors">Webhooks</button>
          </div>
        </header>

        <div className="flex-1 flex flex-col p-6 bg-[#0a0a0a]">
          
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-[#57c98a] animate-pulse"></div>
              Live Traffic Console
            </h2>
            <div className="flex gap-2">
              <button className="px-3 py-1 bg-[#222] text-xs font-mono text-gray-400 rounded hover:text-white">Pause Flow</button>
              <button className="px-3 py-1 bg-[#222] text-xs font-mono text-gray-400 rounded hover:text-white">Clear</button>
            </div>
          </div>

          <div className="flex-1 bg-[#111] border border-[#333] rounded-lg overflow-y-auto font-mono text-sm shadow-inner p-4 space-y-1">
            {MOCK_LOGS.map(log => {
              const isError = log.status >= 400;
              const isCritical = log.status >= 500;
              
              return (
                <div 
                  key={log.id} 
                  className={`flex flex-col border-l-2 p-2 rounded transition-colors hover:bg-[#222] cursor-pointer ${
                    isCritical ? "border-[#eb5b5b] bg-[#eb5b5b10]" : 
                    isError ? "border-[#e4a94d] bg-[#e4a94d10]" : 
                    "border-[#333]"
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <span className="text-gray-500 w-28 shrink-0">{log.time}</span>
                    <span className={`w-10 font-bold ${log.method === "POST" ? "text-[#5588d8]" : "text-[#57c98a]"}`}>
                      {log.method}
                    </span>
                    <span className={`px-2 py-0.5 rounded text-xs font-bold w-12 text-center ${
                      isCritical ? "bg-[#eb5b5b20] text-[#eb5b5b]" :
                      isError ? "bg-[#e4a94d20] text-[#e4a94d]" :
                      "bg-[#57c98a20] text-[#57c98a]"
                    }`}>
                      {log.status}
                    </span>
                    <span className="flex-1 text-gray-300">{log.endpoint}</span>
                    <span className="text-gray-600 text-xs">{log.latency}</span>
                  </div>
                  
                  {isError && (
                    <div className="mt-2 ml-44 text-xs text-[#eb5b5b] flex items-center gap-2">
                      ↳ <span className="bg-[#eb5b5b10] px-2 py-1 rounded border border-[#eb5b5b40]">{log.error}</span>
                      <button className="px-2 py-1 bg-[#222] border border-[#444] text-gray-400 rounded hover:text-white hover:border-[#666] ml-2">
                        Retry Request
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

        </div>
      </section>
    </main>
  );
}
