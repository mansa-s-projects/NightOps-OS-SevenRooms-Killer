"use client";
import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { EventsRepository } from "@/lib/repositories/events";
import { CommandSidebar } from "@/components/layout/CommandSidebar";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { PageWrapper } from "@/components/layout/PageWrapper";

export default function CalendarPage() {
  const params = useParams();
  const router = useRouter();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";

  const [active, setActive] = useState("calendar");
  const [query, setQuery] = useState("");
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [venueId, setVenueId] = useState("");
  const [organizationId, setOrganizationId] = useState("");
  const [currentMonth, setCurrentMonth] = useState(new Date(2026, 6)); // July 2026
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    category: "event",
    starts_at: "",
    ends_at: "",
    capacity: 300,
  });

  useEffect(() => {
    (async () => {
      try {
        const { data: venues } = await (supabase as any)
          .from("venues")
          .select("id, organization_id")
          .eq("slug", venueSlug)
          .single();
        if (venues) {
          setVenueId((venues as any).id);
          setOrganizationId((venues as any).organization_id);
        }
      } catch (err) {
        setError("Failed to load venue");
      }
    })();
  }, [venueSlug]);

  const loadEvents = useCallback(async () => {
    if (!venueId || !organizationId) return;
    try {
      setLoading(true);
      const monthStart = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1)
        .toISOString()
        .split("T")[0];
      const monthEnd = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0)
        .toISOString()
        .split("T")[0];

      const data = await EventsRepository.list(supabase, {
        organizationId,
        venueId,
        dateFrom: monthStart,
        dateTo: monthEnd,
      });
      setEvents(data || []);
      setError("");
    } catch (err) {
      console.error("Failed to load events:", err);
      setError("Failed to load events");
    } finally {
      setLoading(false);
    }
  }, [supabase, organizationId, venueId, currentMonth]);

  useEffect(() => {
    if (venueId && organizationId) {
      loadEvents();
    }
  }, [venueId, organizationId, loadEvents]);

  const handleSaveEvent = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!formData.title || !formData.starts_at) {
        setError("Please fill required fields");
        return;
      }
      try {
        await EventsRepository.create(supabase, {
          organization_id: organizationId,
          venue_id: venueId,
          title: formData.title,
          category: formData.category,
          starts_at: formData.starts_at,
          ends_at: formData.ends_at || formData.starts_at,
          capacity: formData.capacity,
        });
        setIsModalOpen(false);
        setFormData({ title: "", category: "event", starts_at: "", ends_at: "", capacity: 300 });
        loadEvents();
      } catch (err) {
        setError("Failed to create event");
      }
    },
    [formData, supabase, organizationId, venueId, loadEvents]
  );

  const daysInMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0).getDate();
  const startDay = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1).getDay();
  const calendarDays = Array.from({ length: 42 }, (_, i) => {
    const day = i - startDay + 1;
    return day > 0 && day <= daysInMonth ? day : null;
  });

  const monthName = currentMonth.toLocaleString("default", { month: "long", year: "numeric" });
  const categoryColors: Record<string, string> = {
    event: "#a555d8",
    promotion: "#d8aa55",
    performance: "#55d8aa",
    private: "#d85555",
    other: "#5588d8",
  };

  const getEventsForDay = (day: number | null) => {
    if (!day) return [];
    const dayDate = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day);
    const dayStr = dayDate.toISOString().split("T")[0];
    return events.filter((e) => e.starts_at?.startsWith(dayStr));
  };

  return (
    <main className="app-shell" style={{ "--accent": "#a555d8" } as React.CSSProperties}>
      <CommandSidebar
        venue={venueSlug}
        onVenueChange={(v) => router.push(`/v/${v}/calendar`)}
        active={active}
        onNavChange={(n) => setActive(n)}
      />
      <section className="workspace">
        <CommandHeader
          title="Calendar"
          subtitle="NIGHT SESSIONS & EVENTS"
          query={query}
          onQueryChange={setQuery}
          onAlertsClick={() => {}}
          onQuickActionClick={() => {
            setFormData({ title: "", category: "event", starts_at: "", ends_at: "", capacity: 300 });
            setIsModalOpen(true);
          }}
        />

        <PageWrapper style={{ padding: "40px", display: "flex", flexDirection: "column", gap: "20px" }}>
          {error && (
            <div className="p-4 bg-red-500/20 border border-red-500/50 rounded text-red-300 text-sm">
              {error}
              <button onClick={() => setError("")} className="ml-4">Dismiss</button>
            </div>
          )}

          <div className="flex justify-between items-center">
            <h1 className="text-3xl font-bold text-white">{monthName}</h1>
            <div className="flex gap-2">
              <button
                onClick={() => setCurrentMonth(new Date())}
                className="px-4 py-2 bg-[#222] border border-[#333] rounded text-white hover:bg-[#333] transition-colors text-sm"
              >
                Today
              </button>
              <button
                onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1))}
                className="px-4 py-2 bg-[#222] border border-[#333] rounded text-white hover:bg-[#333] transition-colors text-sm"
              >
                &lt;
              </button>
              <button
                onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1))}
                className="px-4 py-2 bg-[#222] border border-[#333] rounded text-white hover:bg-[#333] transition-colors text-sm"
              >
                &gt;
              </button>
              <button
                onClick={() => {
                  setFormData({ title: "", category: "event", starts_at: "", ends_at: "", capacity: 300 });
                  setIsModalOpen(true);
                }}
                className="px-4 py-2 bg-[#a555d8] text-white font-medium rounded hover:bg-[#b566e8] transition-colors text-sm ml-4"
              >
                + Create Event
              </button>
            </div>
          </div>

          {loading ? (
            <div className="text-center py-12 text-gray-400">Loading calendar...</div>
          ) : (
            <div className="grid grid-cols-7 gap-1 bg-[#222] border border-[#333] rounded-lg overflow-hidden flex-1 min-h-[600px]">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                <div
                  key={day}
                  className="bg-[#1a1a1a] p-3 text-center text-xs font-semibold text-gray-500 uppercase tracking-wider"
                >
                  {day}
                </div>
              ))}

              {calendarDays.map((day, i) => {
                const dayEvents = getEventsForDay(day);
                const isToday = day === new Date().getDate() && currentMonth.getMonth() === new Date().getMonth();

                return (
                  <div
                    key={i}
                    className={`bg-[#111] border-t border-r border-[#222] p-2 min-h-[120px] transition-colors hover:bg-[#151515] ${
                      isToday ? "bg-[#1a1520]" : ""
                    }`}
                  >
                    {day && (
                      <div className="flex flex-col h-full">
                        <span className={`text-sm font-medium mb-1 ${isToday ? "text-[#a555d8]" : "text-gray-400"}`}>
                          {day}
                        </span>
                        <div className="flex-1 flex flex-col gap-1 overflow-y-auto">
                          {dayEvents.map((ev) => {
                            const color = categoryColors[ev.category] || categoryColors.other;
                            return (
                              <div
                                key={ev.id}
                                className="text-xs p-1.5 rounded truncate cursor-pointer hover:opacity-80 transition-opacity"
                                style={{
                                  backgroundColor: `${color}20`,
                                  borderLeft: `3px solid ${color}`,
                                  color,
                                }}
                                title={ev.title}
                              >
                                <div className="font-semibold">{ev.title}</div>
                                <div className="text-[10px] opacity-80">{ev.capacity ?? 0} capacity</div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </PageWrapper>
      </section>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-[#1a1a1a] rounded-lg shadow-xl border border-[#333] p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-white">Create Event</h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-gray-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveEvent} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Event Title *</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                  >
                    <option value="event">Event</option>
                    <option value="promotion">Promotion</option>
                    <option value="performance">Performance</option>
                    <option value="private">Private</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Capacity</label>
                  <input
                    type="number"
                    value={formData.capacity}
                    onChange={(e) => setFormData({ ...formData, capacity: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                    min="1"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Start Date *</label>
                  <input
                    type="datetime-local"
                    value={formData.starts_at}
                    onChange={(e) => setFormData({ ...formData, starts_at: e.target.value })}
                    className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">End Date</label>
                  <input
                    type="datetime-local"
                    value={formData.ends_at}
                    onChange={(e) => setFormData({ ...formData, ends_at: e.target.value })}
                    className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                  />
                </div>
              </div>

              <div className="flex gap-3 justify-end pt-4 border-t border-[#333]">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-sm text-gray-300 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm rounded bg-[#a555d8] text-white font-medium hover:bg-[#b566e8]"
                >
                  Create Event
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
