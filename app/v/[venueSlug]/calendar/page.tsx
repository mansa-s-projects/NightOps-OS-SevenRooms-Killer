"use client";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { CommandSidebar } from "@/components/layout/CommandSidebar";
import { CommandHeader } from "@/components/layout/CommandHeader";

const MOCK_EVENTS = [
  { id: 1, date: 5, title: "Industry Night", expected: 120, capacity: 300, color: "#d8aa55" },
  { id: 2, date: 12, title: "Techno Tuesdays", expected: 250, capacity: 400, color: "#a555d8" },
  { id: 3, date: 15, title: "Summer Kickoff", expected: 380, capacity: 400, color: "#55d8aa" },
  { id: 4, date: 24, title: "Private Corporate", expected: 150, capacity: 150, color: "#d85555" },
  { id: 5, date: 31, title: "NYE 2026 Promo", expected: 400, capacity: 400, color: "#5588d8" },
];

export default function CalendarPage() {
  const params = useParams();
  const router = useRouter();
  const venueSlug = (params?.venueSlug as string) || "ora";
  const [active, setActive] = useState("calendar");
  const [query, setQuery] = useState("");
  
  // Basic calendar logic (assuming July 2026)
  const daysInMonth = 31;
  const startDay = 3; // Wednesday
  const calendarDays = Array.from({ length: 42 }, (_, i) => {
    const day = i - startDay + 1;
    return day > 0 && day <= daysInMonth ? day : null;
  });

  return (
    <main className="app-shell" style={{ "--accent": "#a555d8" } as React.CSSProperties}>
      <CommandSidebar venue={venueSlug} onVenueChange={(v) => router.push("/v/" + v + "/calendar")} active={active} onNavChange={(n) => setActive(n)} />
      <section className="workspace">
        <CommandHeader title="Calendar" subtitle="NIGHT SESSIONS" query={query} onQueryChange={setQuery} onAlertsClick={() => {}} onQuickActionClick={() => {}} />
        
        <div className="page" style={{ padding: "40px", display: "flex", flexDirection: "column", gap: "20px" }}>
          
          <div className="flex justify-between items-center">
            <h1 className="text-3xl font-bold text-white">July 2026</h1>
            <div className="flex gap-2">
              <button className="px-4 py-2 bg-[#222] border border-[#333] rounded text-white hover:bg-[#333] transition-colors">Today</button>
              <button className="px-4 py-2 bg-[#222] border border-[#333] rounded text-white hover:bg-[#333] transition-colors">&lt;</button>
              <button className="px-4 py-2 bg-[#222] border border-[#333] rounded text-white hover:bg-[#333] transition-colors">&gt;</button>
              <button className="px-4 py-2 bg-[#a555d8] text-white font-medium rounded hover:bg-[#b566e8] transition-colors ml-4">+ Create Event</button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 bg-[#222] border border-[#333] rounded-lg overflow-hidden flex-1 min-h-[600px]">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(day => (
              <div key={day} className="bg-[#1a1a1a] p-3 text-center text-xs font-semibold text-gray-500 uppercase tracking-wider">
                {day}
              </div>
            ))}
            
            {calendarDays.map((day, i) => {
              const events = MOCK_EVENTS.filter(e => e.date === day);
              
              return (
                <div key={i} className={`bg-[#111] border-t border-r border-[#222] p-2 min-h-[120px] transition-colors hover:bg-[#151515] ${day === 15 ? "bg-[#1a1520]" : ""}`}>
                  {day && (
                    <div className="flex flex-col h-full">
                      <span className={`text-sm font-medium mb-1 ${day === 15 ? "text-[#a555d8]" : "text-gray-400"}`}>
                        {day}
                      </span>
                      <div className="flex-1 flex flex-col gap-1 overflow-y-auto">
                        {events.map(ev => (
                          <div 
                            key={ev.id} 
                            className="text-xs p-1.5 rounded truncate cursor-pointer hover:opacity-80 transition-opacity"
                            style={{ backgroundColor: `${ev.color}20`, borderLeft: `3px solid ${ev.color}`, color: ev.color }}
                          >
                            <div className="font-semibold">{ev.title}</div>
                            <div className="text-[10px] opacity-80">{ev.expected}/{ev.capacity} pax</div>
                          </div>
                        ))}
                      </div>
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
