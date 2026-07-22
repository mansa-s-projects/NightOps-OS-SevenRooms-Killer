"use client";

export function DigitalTwinSummary() {
  const metrics = [
    { label: "Expected Guests", value: "340", change: "+12%" },
    { label: "Guests Inside", value: "285", change: "84% Occupancy" },
    { label: "VIP Tables Active", value: "18 / 22", change: "82% Capacity" },
    { label: "Connected Displays", value: "5 / 5", change: "100% Online" },
    { label: "Queue Pressure", value: "Low", change: "3 Pending" },
    { label: "Live Stage Cues", value: "2 Active", change: "Champagne Parade Ready" },
  ];

  return (
    <div className="bg-[#121417] border border-[#d8aa55]/20 rounded-xl p-5 space-y-4 shadow-xl">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xs font-bold text-white uppercase tracking-wider">Live Venue Digital Twin Summary</h3>
          <p className="text-[10px] text-gray-400">Real-time operational metrics across stage, floor, door & displays</p>
        </div>
        <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold bg-[#d8aa55]/20 text-[#d8aa55] border border-[#d8aa55]/30">
          DIGITAL TWIN LIVE
        </span>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {metrics.map((m, idx) => (
          <div key={idx} className="bg-[#16181b] border border-[#ffffff0a] rounded-lg p-3 text-center">
            <div className="text-[10px] text-gray-500 uppercase tracking-wider">{m.label}</div>
            <div className="text-xl font-bold text-white mt-1">{m.value}</div>
            <div className="text-[9px] text-[#d8aa55] font-mono mt-0.5">{m.change}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
