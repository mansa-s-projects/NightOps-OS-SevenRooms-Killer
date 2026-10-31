"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { PageWrapper } from "@/components/layout/PageWrapper";
import {
  BookingCalendarsRepository,
  BookingServicesRepository,
  BookableRoomsRepository,
  BookableEquipmentRepository,
  CalendarConnectionsRepository,
} from "@/lib/repositories/calendar-repository";
import {
  listCalendarEventsAction,
  listCalendarBookingsAction,
  createCalendarBookingAction,
  updateCalendarBookingAction,
  createCalendarEventAction,
  listAvailabilitySchedulesAction,
  listAvailabilityRulesAction,
  updateAvailabilityScheduleAction,
  createAvailabilityScheduleAction,
  deleteAvailabilityScheduleAction,
  updateAvailabilityRuleAction,
  createAvailabilityRuleAction,
  deleteAvailabilityRuleAction,
} from "@/lib/actions/db";

// ─── Types ───────────────────────────────────────────────────
type TabKey =
  | "calendar"
  | "calendars"
  | "services"
  | "availability"
  | "rooms"
  | "equipment"
  | "booking-pages"
  | "connections"
  | "settings";

interface TabDef {
  key: TabKey;
  label: string;
}

const TABS: TabDef[] = [
  { key: "calendar", label: "Calendar" },
  { key: "calendars", label: "Calendars" },
  { key: "services", label: "Services" },
  { key: "availability", label: "Availability" },
  { key: "rooms", label: "Rooms" },
  { key: "equipment", label: "Equipment" },
  { key: "booking-pages", label: "Booking Pages" },
  { key: "connections", label: "Connections" },
  { key: "settings", label: "Settings" },
];

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DAY_NAMES_FULL = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// ─── Utility ─────────────────────────────────────────────────
function formatTime(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false });
}

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function toLocalDatetime(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function slugify(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

// ─── Loading / Error / Empty Components ──────────────────────
function LoadingState({ text = "Loading..." }: { text?: string }) {
  return (
    <div className="flex items-center justify-center py-20">
      <div className="flex items-center gap-3 text-gray-400">
        <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
        <span className="text-sm">{text}</span>
      </div>
    </div>
  );
}

function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-4">
      <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-lg">
        <p className="text-red-400 text-sm">{message}</p>
      </div>
      {onRetry && (
        <button
          onClick={onRetry}
          className="px-4 py-2 bg-[#222] border border-[#333] rounded text-gray-300 hover:text-white text-sm transition-colors"
        >
          Retry
        </button>
      )}
    </div>
  );
}

function EmptyState({ icon, title, description, action }: { icon?: string; title: string; description: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3">
      {icon && <span className="text-3xl opacity-30">{icon}</span>}
      <h3 className="text-gray-400 text-sm font-semibold">{title}</h3>
      <p className="text-gray-600 text-xs max-w-xs text-center">{description}</p>
      {action}
    </div>
  );
}

function StatusBadge({ status, colors: customColors }: { status: string; colors?: Record<string, string> }) {
  const defaultColors: Record<string, string> = {
    active: "#57c98a",
    available: "#57c98a",
    published: "#57c98a",
    draft: "#6b7280",
    archived: "#6b7280",
    disabled: "#ef4444",
    inactive: "#ef4444",
    maintenance: "#f59e0b",
    pending: "#3b82f6",
    confirmed: "#57c98a",
    completed: "#57c98a",
    cancelled: "#ef4444",
    checked_in: "#a855f7",
    tentative: "#f59e0b",
    night: "#a555d8",
    no_show: "#ef4444",
    blocked: "#6b7280",
  };
  const colors = customColors || defaultColors;
  const color = colors[status] || "#6b7280";
  return (
    <span
      className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider"
      style={{ backgroundColor: `${color}20`, color }}
    >
      {status}
    </span>
  );
}

// ─── CRUD Modal ──────────────────────────────────────────────
function CrudModal({
  open,
  onClose,
  title,
  onSubmit,
  children,
  submitLabel = "Save",
  loading = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  onSubmit: (e: React.FormEvent) => void;
  children: React.ReactNode;
  submitLabel?: string;
  loading?: boolean;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4" onClick={onClose}>
      <div
        className="w-full max-w-md bg-[#1a1a1a] rounded-lg shadow-xl border border-[#ffffff0d] p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-white">{title}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-lg">
            ✕
          </button>
        </div>
        <form onSubmit={onSubmit} className="space-y-4">
          {children}
          <div className="flex gap-3 justify-end pt-4 border-t border-[#ffffff0d]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm text-gray-300 hover:text-white transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 text-sm rounded bg-[#d8aa55] text-black font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              {loading ? "Saving..." : submitLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Form Field Helper ───────────────────────────────────────
function FormField({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-medium text-gray-400 mb-1">
        {label} {required && <span className="text-red-400">*</span>}
      </label>
      {children}
    </div>
  );
}

function Input({ value, onChange, placeholder, type = "text", required, min, max, step, className = "" }: {
  value: string | number;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  required?: boolean;
  min?: number;
  max?: number;
  step?: number;
  className?: string;
}) {
  return (
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      required={required}
      min={min}
      max={max}
      step={step}
      className={`w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm focus:border-[#d8aa55] focus:outline-none transition-colors ${className}`}
    />
  );
}

function Select({ value, onChange, options, className = "" }: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  className?: string;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm focus:border-[#d8aa55] focus:outline-none transition-colors ${className}`}
    >
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>{opt.label}</option>
      ))}
    </select>
  );
}

// ─── MAIN PAGE ───────────────────────────────────────────────
export default function CalendarPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";

  // ── Tab state from URL ──
  const activeTab = (searchParams?.get("tab") as TabKey) || "calendar";
  const setActiveTab = useCallback(
    (tab: TabKey) => {
      const sp = new URLSearchParams(searchParams?.toString() || "");
      sp.set("tab", tab);
      router.push(`/v/${venueSlug}/calendar?${sp.toString()}`);
    },
    [router, venueSlug, searchParams]
  );

  // ── Venue resolution ──
  const [venueId, setVenueId] = useState("");
  const [organizationId, setOrganizationId] = useState("");
  const [venueLoading, setVenueLoading] = useState(true);
  const [venueError, setVenueError] = useState("");

  useEffect(() => {
    let cancelled = false;
    const timeout = setTimeout(() => {
      if (!cancelled) { setVenueError("Venue lookup timed out"); setVenueLoading(false); }
    }, 10000);

    (async () => {
      try {
        let venueRow: any = null;
        try {
          const result = await (supabase as any)
            .from("venues")
            .select("id, organization_id")
            .eq("slug", venueSlug)
            .maybeSingle();
          venueRow = result.data;
        } catch { /* fallthrough */ }

        if (!venueRow) {
          try {
            const res = await fetch(`/api/venues?slug=${encodeURIComponent(venueSlug)}`);
            if (res.ok) {
              const json = await res.json();
              venueRow = json.venues?.[0] || json.venue || json.data;
            }
          } catch { /* fallthrough */ }
        }

        if (!cancelled) {
          if (venueRow) {
            setVenueId(venueRow.id);
            setOrganizationId(venueRow.organization_id);
          } else {
            setVenueError("Venue not found");
          }
          setVenueLoading(false);
          clearTimeout(timeout);
        }
      } catch {
        if (!cancelled) { setVenueError("Failed to load venue"); setVenueLoading(false); clearTimeout(timeout); }
      }
    })();

    return () => { cancelled = true; clearTimeout(timeout); };
  }, [venueSlug, supabase]);

  // ── Shared state ──
  const [query, setQuery] = useState("");

  // ── Render helpers ──
  const venueReady = !!venueId && !!organizationId;

  if (venueLoading) {
    return (
      <section className="workspace">
        <CommandHeader title="Calendar" subtitle="BOOKING & EVENTS" query={query} onQueryChange={setQuery} onAlertsClick={() => {}} />
        <PageWrapper style={{ padding: "40px" }}>
          <LoadingState text="Loading venue..." />
        </PageWrapper>
      </section>
    );
  }

  if (venueError) {
    return (
      <section className="workspace">
        <CommandHeader title="Calendar" subtitle="BOOKING & EVENTS" query={query} onQueryChange={setQuery} onAlertsClick={() => {}} />
        <PageWrapper style={{ padding: "40px" }}>
          <ErrorState message={venueError} onRetry={() => window.location.reload()} />
        </PageWrapper>
      </section>
    );
  }

  return (
    <section className="workspace">
      <CommandHeader
        title="Calendar"
        subtitle="BOOKING & EVENTS"
        query={query}
        onQueryChange={setQuery}
        onAlertsClick={() => {}}
      />

      <PageWrapper style={{ padding: "0", display: "flex", flexDirection: "column", height: "100%" }}>
        {/* ── Tab Navigation ── */}
        <div
          className="flex gap-0 border-b border-[#ffffff0d] overflow-x-auto px-6 shrink-0"
          style={{ backgroundColor: "#0b0d0e" }}
        >
          {TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              style={{ flexShrink: 0 }}
              className={`px-4 py-3 text-xs font-semibold uppercase tracking-wider whitespace-nowrap transition-colors border-b-2 shrink-0 ${
                activeTab === tab.key
                  ? "text-[#d8aa55] border-[#d8aa55]"
                  : "text-gray-500 border-transparent hover:text-gray-300 hover:border-gray-500"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* ── Tab Content ── */}
        <div className="flex-1 p-6" style={{ backgroundColor: "#0b0d0e" }}>
          {activeTab === "calendar" && <CalendarTab venueId={venueId} organizationId={organizationId} supabase={supabase} venueSlug={venueSlug} />}
          {activeTab === "calendars" && <CalendarsTab venueId={venueId} organizationId={organizationId} supabase={supabase} />}
          {activeTab === "services" && <ServicesTab venueId={venueId} organizationId={organizationId} supabase={supabase} />}
          {activeTab === "availability" && <AvailabilityTab venueId={venueId} organizationId={organizationId} supabase={supabase} venueSlug={venueSlug} />}
          {activeTab === "rooms" && <RoomsTab venueId={venueId} organizationId={organizationId} supabase={supabase} />}
          {activeTab === "equipment" && <EquipmentTab venueId={venueId} organizationId={organizationId} supabase={supabase} />}
          {activeTab === "booking-pages" && <BookingPagesTab venueId={venueId} organizationId={organizationId} supabase={supabase} />}
          {activeTab === "connections" && <ConnectionsTab venueId={venueId} organizationId={organizationId} supabase={supabase} />}
          {activeTab === "settings" && <SettingsTab venueId={venueId} organizationId={organizationId} supabase={supabase} />}
        </div>
      </PageWrapper>
    </section>
  );
}

// ═══════════════════════════════════════════════════════════════
// ║  TAB 1: CALENDAR — Monthly grid from events + bookings    ║
// ═══════════════════════════════════════════════════════════════
function CalendarTab({
  venueId,
  organizationId,
  supabase,
  venueSlug,
}: {
  venueId: string;
  organizationId: string;
  supabase: any;
  venueSlug: string;
}) {
  const [currentMonth, setCurrentMonth] = useState(new Date(2026, 6));
  const [events, setEvents] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBooking, setEditingBooking] = useState<any>(null);
  const [formData, setFormData] = useState({
    title: "",
    starts_at: "",
    ends_at: "",
    status: "confirmed",
    attendee_count: 1,
    guest_first_name: "",
    guest_last_name: "",
    guest_email: "",
    guest_phone: "",
  });
  const [mode, setMode] = useState<"event" | "booking">("event");

  const loadData = useCallback(async () => {
    if (!venueId || !organizationId) return;
    setLoading(true);
    setError("");
    try {
      const monthStart = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1)
        .toISOString().split("T")[0];
      const monthEnd = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0)
        .toISOString().split("T")[0];

      const [eventsData, bookingsData] = await Promise.all([
        listCalendarEventsAction(venueSlug, monthStart, monthEnd),
        listCalendarBookingsAction(venueSlug, monthStart, monthEnd),
      ]);
      setEvents(eventsData || []);
      setBookings(bookingsData || []);
    } catch (err) {
      console.error("Calendar load error:", err);
      setError("Failed to load calendar data");
    } finally {
      setLoading(false);
    }
  }, [supabase, organizationId, venueId, currentMonth]);

  useEffect(() => { if (venueId && organizationId) loadData(); }, [venueId, organizationId, loadData]);

  const handleSave = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!formData.title || !formData.starts_at) { setError("Title and start time required"); return; }
      try {
        if (editingBooking) {
          await updateCalendarBookingAction(venueSlug, editingBooking.id, formData);
        } else if (mode === "booking") {
          await createCalendarBookingAction(venueSlug, {
            organization_id: organizationId,
            venue_id: venueId,
            title: formData.title,
            status: formData.status,
            starts_at: new Date(formData.starts_at).toISOString(),
            ends_at: formData.ends_at ? new Date(formData.ends_at).toISOString() : new Date(formData.starts_at).toISOString(),
            attendee_count: formData.attendee_count,
            guest_first_name: formData.guest_first_name,
            guest_last_name: formData.guest_last_name,
            guest_email: formData.guest_email || null,
            guest_phone: formData.guest_phone || null,
            booking_reference: `BK-${Date.now().toString(36).toUpperCase()}`,
          });
        } else {
          await createCalendarEventAction(venueSlug, {
            organization_id: organizationId,
            venue_id: venueId,
            title: formData.title,
            starts_at: new Date(formData.starts_at).toISOString(),
            ends_at: formData.ends_at ? new Date(formData.ends_at).toISOString() : new Date(formData.starts_at).toISOString(),
          });
        }
        setIsModalOpen(false);
        setEditingBooking(null);
        setFormData({ title: "", starts_at: "", ends_at: "", status: "confirmed", attendee_count: 1, guest_first_name: "", guest_last_name: "", guest_email: "", guest_phone: "" });
        loadData();
      } catch (err) {
        setError("Failed to save");
      }
    },
    [formData, supabase, organizationId, venueId, loadData, mode, editingBooking]
  );

  const openNew = useCallback((m: "event" | "booking") => {
    setMode(m);
    setEditingBooking(null);
    setFormData({ title: "", starts_at: "", ends_at: "", status: "confirmed", attendee_count: 1, guest_first_name: "", guest_last_name: "", guest_email: "", guest_phone: "" });
    setIsModalOpen(true);
  }, []);

  const daysInMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0).getDate();
  const startDay = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1).getDay();
  const calendarDays = Array.from({ length: 42 }, (_, i) => {
    const day = i - startDay + 1;
    return day > 0 && day <= daysInMonth ? day : null;
  });
  const monthName = currentMonth.toLocaleString("default", { month: "long", year: "numeric" });
  const isToday = (day: number) =>
    day === new Date().getDate() && currentMonth.getMonth() === new Date().getMonth() && currentMonth.getFullYear() === new Date().getFullYear();

  const getItemsForDay = (day: number | null) => {
    if (!day) return { events: [] as any[], bookings: [] as any[] };
    const dayStr = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day).toISOString().split("T")[0];
    return {
      events: events.filter((e) => e.starts_at?.startsWith(dayStr)),
      bookings: bookings.filter((b) => b.starts_at?.startsWith(dayStr)),
    };
  };

  const categoryColors: Record<string, string> = {
    event: "#a555d8", promotion: "#d8aa55", performance: "#55d8aa",
    private: "#d85555", other: "#5588d8",
  };

  const bookingStatusColors: Record<string, string> = {
    pending: "#3b82f6", confirmed: "#57c98a", tentative: "#f59e0b",
    checked_in: "#a855f7", completed: "#57c98a", cancelled: "#ef4444",
    no_show: "#ef4444", blocked: "#6b7280",
  };

  return (
    <>
      {error && (
        <div className="mb-4 p-3 bg-red-500/20 border border-red-500/50 rounded text-red-300 text-sm flex justify-between items-center">
          <span>{error}</span>
          <button onClick={() => setError("")} className="text-red-400 hover:text-red-300 ml-4">✕</button>
        </div>
      )}

      <div className="flex justify-between items-center mb-4">
        <h2 className="text-2xl font-bold text-white">{monthName}</h2>
        <div className="flex gap-2 items-center">
          <button
            onClick={() => setCurrentMonth(new Date())}
            className="px-3 py-1.5 bg-[#222] border border-[#333] rounded text-white hover:bg-[#333] text-xs transition-colors"
          >
            Today
          </button>
          <button
            onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1))}
            className="px-3 py-1.5 bg-[#222] border border-[#333] rounded text-white hover:bg-[#333] text-xs transition-colors"
          >
            ‹
          </button>
          <button
            onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1))}
            className="px-3 py-1.5 bg-[#222] border border-[#333] rounded text-white hover:bg-[#333] text-xs transition-colors"
          >
            ›
          </button>
          <div className="flex gap-1 ml-4">
            <button onClick={() => openNew("event")} className="px-3 py-1.5 rounded text-xs font-medium bg-[#a555d8]/20 border border-[#a555d8]/30 text-[#a555d8] hover:bg-[#a555d8]/30 transition-colors">
              + Event
            </button>
            <button onClick={() => openNew("booking")} className="px-3 py-1.5 rounded text-xs font-medium bg-[#d8aa55]/20 border border-[#d8aa55]/30 text-[#d8aa55] hover:bg-[#d8aa55]/30 transition-colors">
              + Booking
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <LoadingState text="Loading calendar..." />
      ) : (
        <div className="grid grid-cols-7 gap-[1px] bg-[#ffffff0d] rounded-lg overflow-hidden border border-[#ffffff0d] min-h-[600px]">
          {DAY_NAMES.map((day) => (
            <div key={day} className="bg-[#111] p-2.5 text-center text-[10px] font-semibold text-gray-500 uppercase tracking-wider">
              {day}
            </div>
          ))}
          {calendarDays.map((day, i) => {
            const { events: dayEvents, bookings: dayBookings } = getItemsForDay(day);
            const items = [
              ...dayEvents.map((e: any) => ({ ...e, _type: "event" as const, _color: categoryColors[e.category] || categoryColors.other })),
              ...dayBookings.map((b: any) => ({ ...b, _type: "booking" as const, _color: bookingStatusColors[b.status] || "#6b7280" })),
            ];

            return (
              <div
                key={i}
                className={`bg-[#0b0d0e] p-2 min-h-[120px] transition-colors hover:bg-[#111] ${isToday(day!) ? "ring-1 ring-inset ring-[#d8aa55]/30" : ""}`}
              >
                {day && (
                  <div className="flex flex-col h-full">
                    <span className={`text-xs font-medium mb-1 ${isToday(day) ? "text-[#d8aa55]" : "text-gray-500"}`}>
                      {day}
                    </span>
                    <div className="flex-1 flex flex-col gap-1 overflow-y-auto max-h-[90px]">
                      {items.slice(0, 4).map((item: any) => (
                        <div
                          key={`${item._type}-${item.id}`}
                          className="text-[10px] p-1 rounded truncate cursor-pointer hover:opacity-80 transition-opacity"
                          style={{
                            backgroundColor: `${item._color}20`,
                            borderLeft: `2px solid ${item._color}`,
                            color: item._color,
                          }}
                          title={`${item._type === "event" ? "📅" : "📋"} ${item.title}`}
                        >
                          <div className="font-semibold truncate leading-tight">{item.title}</div>
                          <div className="opacity-70 truncate leading-tight">{formatTime(item.starts_at)}</div>
                        </div>
                      ))}
                      {items.length > 4 && (
                        <div className="text-[10px] text-gray-500 pl-1">+{items.length - 4} more</div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <CrudModal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingBooking ? "Edit Booking" : mode === "booking" ? "New Booking" : "New Event"}
        onSubmit={handleSave}
        submitLabel={editingBooking ? "Update" : "Create"}
      >
        <FormField label="Title" required>
          <Input value={formData.title} onChange={(v) => setFormData({ ...formData, title: v })} placeholder="Event or booking title" required />
        </FormField>
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Start" required>
            <Input type="datetime-local" value={formData.starts_at} onChange={(v) => setFormData({ ...formData, starts_at: v })} required />
          </FormField>
          <FormField label="End">
            <Input type="datetime-local" value={formData.ends_at} onChange={(v) => setFormData({ ...formData, ends_at: v })} />
          </FormField>
        </div>
        {(mode === "booking" || editingBooking) && (
          <>
            <FormField label="Status">
              <Select
                value={formData.status}
                onChange={(v) => setFormData({ ...formData, status: v })}
                options={[
                  { value: "pending", label: "Pending" },
                  { value: "confirmed", label: "Confirmed" },
                  { value: "tentative", label: "Tentative" },
                  { value: "checked_in", label: "Checked In" },
                  { value: "completed", label: "Completed" },
                  { value: "cancelled", label: "Cancelled" },
                ]}
              />
            </FormField>
            <FormField label="Attendees">
              <Input type="number" value={formData.attendee_count} onChange={(v) => setFormData({ ...formData, attendee_count: parseInt(v) || 1 })} min={1} />
            </FormField>
            <div className="grid grid-cols-2 gap-4">
              <FormField label="First Name">
                <Input value={formData.guest_first_name} onChange={(v) => setFormData({ ...formData, guest_first_name: v })} placeholder="Guest first name" />
              </FormField>
              <FormField label="Last Name">
                <Input value={formData.guest_last_name} onChange={(v) => setFormData({ ...formData, guest_last_name: v })} placeholder="Guest last name" />
              </FormField>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <FormField label="Email">
                <Input type="email" value={formData.guest_email} onChange={(v) => setFormData({ ...formData, guest_email: v })} placeholder="guest@example.com" />
              </FormField>
              <FormField label="Phone">
                <Input type="tel" value={formData.guest_phone} onChange={(v) => setFormData({ ...formData, guest_phone: v })} placeholder="+971..." />
              </FormField>
            </div>
          </>
        )}
      </CrudModal>
    </>
  );
}

// ═══════════════════════════════════════════════════════════════
// ║  TAB 2: CALENDARS — booking_calendars CRUD                ║
// ═══════════════════════════════════════════════════════════════
function CalendarsTab({ venueId, organizationId, supabase }: { venueId: string; organizationId: string; supabase: any }) {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [formData, setFormData] = useState({
    name: "", slug: "", calendar_type: "service_booking", timezone: "Asia/Dubai",
    default_duration_minutes: 60, slot_interval_minutes: 30, status: "draft",
    capacity_per_slot: 1, color: "#d8aa55", minimum_notice_minutes: 120, maximum_advance_days: 90,
    auto_confirm: false, require_approval: false, public_enabled: false,
  });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!venueId || !organizationId) return;
    setLoading(true); setError("");
    try {
      const data = await BookingCalendarsRepository.list(supabase, { organizationId, venueId });
      setItems(data || []);
    } catch (err) { setError("Failed to load calendars"); }
    finally { setLoading(false); }
  }, [supabase, organizationId, venueId]);

  useEffect(() => { load(); }, [load]);

  const handleSave = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) { setError("Name is required"); return; }
    setSaving(true);
    try {
      const payload = {
        ...formData,
        organization_id: organizationId,
        venue_id: venueId,
        slug: formData.slug || slugify(formData.name),
      };
      if (editing) {
        await BookingCalendarsRepository.update(supabase, editing.id, organizationId, payload);
      } else {
        await BookingCalendarsRepository.create(supabase, payload);
      }
      setIsModalOpen(false); setEditing(null); load();
    } catch (err) { setError("Failed to save calendar"); }
    finally { setSaving(false); }
  }, [formData, supabase, organizationId, venueId, editing, load]);

  const handleDelete = useCallback(async (id: string) => {
    if (!confirm("Delete this calendar?")) return;
    try {
      await BookingCalendarsRepository.delete(supabase, id, organizationId);
      load();
    } catch (err) { setError("Failed to delete"); }
  }, [supabase, organizationId, load]);

  const openEdit = useCallback((item: any) => {
    setEditing(item);
    setFormData({
      name: item.name || "",
      slug: item.slug || "",
      calendar_type: item.calendar_type || "service_booking",
      timezone: item.timezone || "Asia/Dubai",
      default_duration_minutes: item.default_duration_minutes || 60,
      slot_interval_minutes: item.slot_interval_minutes || 30,
      status: item.status || "draft",
      capacity_per_slot: item.capacity_per_slot || 1,
      color: item.color || "#d8aa55",
      minimum_notice_minutes: item.minimum_notice_minutes || 120,
      maximum_advance_days: item.maximum_advance_days || 90,
      auto_confirm: item.auto_confirm || false,
      require_approval: item.require_approval || false,
      public_enabled: item.public_enabled || false,
    });
    setIsModalOpen(true);
  }, []);

  return (
    <CrudList
      title="Booking Calendars"
      items={items}
      loading={loading}
      error={error}
      onDismissError={() => setError("")}
      onRetry={load}
      onNew={() => { setEditing(null); setFormData({ name: "", slug: "", calendar_type: "service_booking", timezone: "Asia/Dubai", default_duration_minutes: 60, slot_interval_minutes: 30, status: "draft", capacity_per_slot: 1, color: "#d8aa55", minimum_notice_minutes: 120, maximum_advance_days: 90, auto_confirm: false, require_approval: false, public_enabled: false }); setIsModalOpen(true); }}
      columns={[
        { key: "name", label: "NAME" },
        { key: "calendar_type", label: "TYPE" },
        { key: "status", label: "STATUS", render: (v: string) => <StatusBadge status={v} /> },
        { key: "color", label: "COLOR", render: (v: string) => <span className="inline-block w-4 h-4 rounded-full" style={{ backgroundColor: v || "#d8aa55" }} /> },
      ]}
      rowKey="id"
      onEdit={openEdit}
      onDelete={handleDelete}
      emptyTitle="No calendars yet"
      emptyDescription="Create your first booking calendar to start managing appointments."
    >
      <CrudModal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editing ? "Edit Calendar" : "New Calendar"}
        onSubmit={handleSave}
        submitLabel={editing ? "Update" : "Create"}
        loading={saving}
      >
        <FormField label="Name" required>
          <Input value={formData.name} onChange={(v) => setFormData({ ...formData, name: v })} placeholder="e.g., VIP Table Bookings" required />
        </FormField>
        <FormField label="Slug">
          <Input value={formData.slug} onChange={(v) => setFormData({ ...formData, slug: v })} placeholder="auto-generated from name" />
        </FormField>
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Type">
            <Select value={formData.calendar_type} onChange={(v) => setFormData({ ...formData, calendar_type: v })} options={[
              { value: "service_booking", label: "Service Booking" },
              { value: "guest_appointment", label: "Guest Appointment" },
              { value: "venue_tour", label: "Venue Tour" },
              { value: "private_event", label: "Private Event" },
              { value: "table_consultation", label: "Table Consultation" },
              { value: "room_booking", label: "Room Booking" },
              { value: "equipment_booking", label: "Equipment Booking" },
            ]} />
          </FormField>
          <FormField label="Status">
            <Select value={formData.status} onChange={(v) => setFormData({ ...formData, status: v })} options={[
              { value: "draft", label: "Draft" },
              { value: "published", label: "Published" },
              { value: "archived", label: "Archived" },
              { value: "disabled", label: "Disabled" },
            ]} />
          </FormField>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Duration (min)">
            <Input type="number" value={formData.default_duration_minutes} onChange={(v) => setFormData({ ...formData, default_duration_minutes: parseInt(v) || 60 })} min={15} step={15} />
          </FormField>
          <FormField label="Slot Interval (min)">
            <Input type="number" value={formData.slot_interval_minutes} onChange={(v) => setFormData({ ...formData, slot_interval_minutes: parseInt(v) || 30 })} min={5} step={5} />
          </FormField>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Capacity / Slot">
            <Input type="number" value={formData.capacity_per_slot} onChange={(v) => setFormData({ ...formData, capacity_per_slot: parseInt(v) || 1 })} min={1} />
          </FormField>
          <FormField label="Color">
            <input type="color" value={formData.color} onChange={(e) => setFormData({ ...formData, color: e.target.value })} className="w-full h-9 bg-[#222] border border-[#444] rounded cursor-pointer" />
          </FormField>
        </div>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <label className="flex items-center gap-2 text-gray-300 cursor-pointer">
            <input type="checkbox" checked={formData.auto_confirm} onChange={(e) => setFormData({ ...formData, auto_confirm: e.target.checked })} className="accent-[#d8aa55]" /> Auto-Confirm
          </label>
          <label className="flex items-center gap-2 text-gray-300 cursor-pointer">
            <input type="checkbox" checked={formData.require_approval} onChange={(e) => setFormData({ ...formData, require_approval: e.target.checked })} className="accent-[#d8aa55]" /> Require Approval
          </label>
          <label className="flex items-center gap-2 text-gray-300 cursor-pointer">
            <input type="checkbox" checked={formData.public_enabled} onChange={(e) => setFormData({ ...formData, public_enabled: e.target.checked })} className="accent-[#d8aa55]" /> Public Enabled
          </label>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Min Notice (min)">
            <Input type="number" value={formData.minimum_notice_minutes} onChange={(v) => setFormData({ ...formData, minimum_notice_minutes: parseInt(v) || 120 })} min={0} />
          </FormField>
          <FormField label="Max Advance (days)">
            <Input type="number" value={formData.maximum_advance_days} onChange={(v) => setFormData({ ...formData, maximum_advance_days: parseInt(v) || 90 })} min={1} />
          </FormField>
        </div>
        <FormField label="Timezone">
          <Input value={formData.timezone} onChange={(v) => setFormData({ ...formData, timezone: v })} placeholder="Asia/Dubai" />
        </FormField>
      </CrudModal>
    </CrudList>
  );
}

// ═══════════════════════════════════════════════════════════════
// ║  TAB 3: SERVICES — booking_services CRUD                  ║
// ═══════════════════════════════════════════════════════════════
function ServicesTab({ venueId, organizationId, supabase }: { venueId: string; organizationId: string; supabase: any }) {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [formData, setFormData] = useState({
    name: "", description: "", category: "", duration_minutes: 60, price: 0,
    currency: "AED", deposit_amount: 0, capacity: 1, status: "active", public_enabled: false,
  });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { const data = await BookingServicesRepository.list(supabase, { organizationId, venueId }); setItems(data || []); }
    catch { setError("Failed to load services"); } finally { setLoading(false); }
  }, [supabase, organizationId, venueId]);
  useEffect(() => { load(); }, [load]);

  const handleSave = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) { setError("Name is required"); return; }
    setSaving(true);
    try {
      const payload = { ...formData, organization_id: organizationId, venue_id: venueId };
      if (editing) { await BookingServicesRepository.update(supabase, editing.id, organizationId, payload); }
      else { await BookingServicesRepository.create(supabase, payload); }
      setIsModalOpen(false); setEditing(null); load();
    } catch { setError("Failed to save"); } finally { setSaving(false); }
  }, [formData, supabase, organizationId, venueId, editing, load]);

  const handleDelete = useCallback(async (id: string) => {
    if (!confirm("Delete this service?")) return;
    try { await BookingServicesRepository.delete(supabase, id, organizationId); load(); }
    catch { setError("Failed to delete"); }
  }, [supabase, organizationId, load]);

  return (
    <CrudList
      title="Booking Services"
      items={items}
      loading={loading}
      error={error}
      onDismissError={() => setError("")}
      onRetry={load}
      onNew={() => { setEditing(null); setFormData({ name: "", description: "", category: "", duration_minutes: 60, price: 0, currency: "AED", deposit_amount: 0, capacity: 1, status: "active", public_enabled: false }); setIsModalOpen(true); }}
      columns={[
        { key: "name", label: "NAME" },
        { key: "category", label: "CATEGORY", render: (v: string) => v || "—" },
        { key: "duration_minutes", label: "DURATION", render: (v: number) => `${v} min` },
        { key: "price", label: "PRICE", render: (v: number, row: any) => `${row?.currency || "AED"} ${(v || 0).toLocaleString()}` },
        { key: "status", label: "STATUS", render: (v: string) => <StatusBadge status={v} /> },
      ]}
      rowKey="id"
      onEdit={(item) => { setEditing(item); setFormData({ name: item.name, description: item.description || "", category: item.category || "", duration_minutes: item.duration_minutes || 60, price: item.price || 0, currency: item.currency || "AED", deposit_amount: item.deposit_amount || 0, capacity: item.capacity || 1, status: item.status || "active", public_enabled: item.public_enabled || false }); setIsModalOpen(true); }}
      onDelete={handleDelete}
      emptyTitle="No services yet"
      emptyDescription="Create services to offer to your guests for booking."
    >
      <CrudModal open={isModalOpen} onClose={() => setIsModalOpen(false)} title={editing ? "Edit Service" : "New Service"} onSubmit={handleSave} loading={saving}>
        <FormField label="Name" required>
          <Input value={formData.name} onChange={(v) => setFormData({ ...formData, name: v })} placeholder="e.g., Bottle Service" required />
        </FormField>
        <FormField label="Description">
          <textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm focus:border-[#d8aa55] focus:outline-none h-20 resize-none" placeholder="Describe the service..." />
        </FormField>
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Category">
            <Input value={formData.category} onChange={(v) => setFormData({ ...formData, category: v })} placeholder="e.g., VIP, Table" />
          </FormField>
          <FormField label="Duration (min)">
            <Input type="number" value={formData.duration_minutes} onChange={(v) => setFormData({ ...formData, duration_minutes: parseInt(v) || 60 })} min={15} step={15} />
          </FormField>
        </div>
        <div className="grid grid-cols-3 gap-4">
          <FormField label="Price">
            <Input type="number" value={formData.price} onChange={(v) => setFormData({ ...formData, price: parseFloat(v) || 0 })} min={0} step={0.01} />
          </FormField>
          <FormField label="Currency">
            <Input value={formData.currency} onChange={(v) => setFormData({ ...formData, currency: v })} placeholder="AED" />
          </FormField>
          <FormField label="Deposit">
            <Input type="number" value={formData.deposit_amount} onChange={(v) => setFormData({ ...formData, deposit_amount: parseFloat(v) || 0 })} min={0} step={0.01} />
          </FormField>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Capacity">
            <Input type="number" value={formData.capacity} onChange={(v) => setFormData({ ...formData, capacity: parseInt(v) || 1 })} min={1} />
          </FormField>
          <FormField label="Status">
            <Select value={formData.status} onChange={(v) => setFormData({ ...formData, status: v })} options={[
              { value: "active", label: "Active" },
              { value: "inactive", label: "Inactive" },
              { value: "archived", label: "Archived" },
            ]} />
          </FormField>
        </div>
        <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
          <input type="checkbox" checked={formData.public_enabled} onChange={(e) => setFormData({ ...formData, public_enabled: e.target.checked })} className="accent-[#d8aa55]" /> Public (visible on booking page)
        </label>
      </CrudModal>
    </CrudList>
  );
}

// ═══════════════════════════════════════════════════════════════
// ║  TAB 4: AVAILABILITY — schedules + weekly hour rules      ║
// ═══════════════════════════════════════════════════════════════
function AvailabilityTab({ venueId, organizationId, supabase, venueSlug }: { venueId: string; organizationId: string; supabase: any; venueSlug: string }) {
  const [schedules, setSchedules] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [formData, setFormData] = useState({ name: "", timezone: "Asia/Dubai", is_default: false });
  const [saving, setSaving] = useState(false);
  const [expandedSchedule, setExpandedSchedule] = useState<string | null>(null);
  const [rules, setRules] = useState<any[]>([]);
  const [rulesLoading, setRulesLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const data = await listAvailabilitySchedulesAction(venueSlug);
      setSchedules(data || []);
    } catch { setError("Failed to load schedules"); } finally { setLoading(false); }
  }, [supabase, organizationId, venueId]);
  useEffect(() => { load(); }, [load]);

  const loadRules = useCallback(async (scheduleId: string) => {
    setRulesLoading(true);
    try {
      const data = await listAvailabilityRulesAction(scheduleId);
      setRules(data || []);
    } catch { setError("Failed to load rules"); } finally { setRulesLoading(false); }
  }, [supabase]);

  const toggleExpand = useCallback((id: string) => {
    if (expandedSchedule === id) { setExpandedSchedule(null); setRules([]); }
    else { setExpandedSchedule(id); loadRules(id); }
  }, [expandedSchedule, loadRules]);

  const handleSave = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) { setError("Name is required"); return; }
    setSaving(true);
    try {
      const payload = { ...formData, organization_id: organizationId, venue_id: venueId };
      if (editing) { await updateAvailabilityScheduleAction(venueSlug, editing.id, payload); }
      else { await createAvailabilityScheduleAction(venueSlug, payload); }
      setIsModalOpen(false); setEditing(null); load();
    } catch { setError("Failed to save"); } finally { setSaving(false); }
  }, [formData, supabase, organizationId, venueId, editing, load]);

  const handleDelete = useCallback(async (id: string) => {
    if (!confirm("Delete this schedule? This will remove all associated rules.")) return;
    try { await deleteAvailabilityScheduleAction(venueSlug, id); load(); }
    catch { setError("Failed to delete"); }
  }, [supabase, organizationId, load]);

  const dayNamesShort = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  // Rules sub-modal
  const [ruleModalOpen, setRuleModalOpen] = useState(false);
  const [ruleForm, setRuleForm] = useState({ day_of_week: 0, start_time: "09:00", end_time: "18:00", is_available: true });
  const [editingRule, setEditingRule] = useState<any>(null);

  const handleSaveRule = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expandedSchedule) return;
    try {
      const payload = { schedule_id: expandedSchedule, ...ruleForm };
      if (editingRule) { await updateAvailabilityRuleAction(editingRule.id, payload); }
      else { await createAvailabilityRuleAction(payload); }
      setRuleModalOpen(false); setEditingRule(null); loadRules(expandedSchedule);
    } catch { setError("Failed to save rule"); }
  }, [ruleForm, supabase, expandedSchedule, editingRule, loadRules]);

  const handleDeleteRule = useCallback(async (id: string) => {
    if (!confirm("Delete this rule?")) return;
    try { await deleteAvailabilityRuleAction(id); if (expandedSchedule) loadRules(expandedSchedule); }
    catch { setError("Failed to delete rule"); }
  }, [supabase, expandedSchedule, loadRules]);

  return (
    <>
      {error && <div className="mb-4 p-3 bg-red-500/20 border border-red-500/50 rounded text-red-300 text-sm flex justify-between"><span>{error}</span><button onClick={() => setError("")} className="text-red-400">✕</button></div>}

      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-bold text-white">Availability Schedules</h3>
        <button onClick={() => { setEditing(null); setFormData({ name: "", timezone: "Asia/Dubai", is_default: false }); setIsModalOpen(true); }} className="px-3 py-1.5 rounded text-xs font-medium bg-[#d8aa55]/20 border border-[#d8aa55]/30 text-[#d8aa55] hover:bg-[#d8aa55]/30 transition-colors">
          + New Schedule
        </button>
      </div>

      {loading ? <LoadingState text="Loading schedules..." /> : schedules.length === 0 ? (
        <EmptyState icon="🗓" title="No schedules yet" description="Create availability schedules to define when your venue can accept bookings." />
      ) : (
        <div className="space-y-2">
          {schedules.map((s: any) => (
            <div key={s.id} className="bg-[#111] border border-[#ffffff0d] rounded-lg overflow-hidden">
              <button onClick={() => toggleExpand(s.id)} className="w-full flex items-center justify-between p-4 hover:bg-[#1a1a1a] transition-colors text-left">
                <div className="flex items-center gap-3">
                  <span className={`text-xs transition-transform ${expandedSchedule === s.id ? "rotate-90" : ""}`}>▶</span>
                  <div>
                    <span className="text-white text-sm font-medium">{s.name}</span>
                    {s.is_default && <span className="ml-2 px-1.5 py-0.5 rounded text-[9px] font-bold bg-[#d8aa55]/20 text-[#d8aa55] uppercase">Default</span>}
                    <span className="ml-2 text-[10px] text-gray-500">{s.timezone}</span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={(e) => { e.stopPropagation(); setEditing(s); setFormData({ name: s.name, timezone: s.timezone || "Asia/Dubai", is_default: s.is_default || false }); setIsModalOpen(true); }} className="text-gray-400 hover:text-blue-400 text-xs">✎</button>
                  <button onClick={(e) => { e.stopPropagation(); handleDelete(s.id); }} className="text-gray-400 hover:text-red-400 text-xs">✕</button>
                </div>
              </button>

              {expandedSchedule === s.id && (
                <div className="border-t border-[#ffffff0d] p-4">
                  <div className="flex justify-between items-center mb-3">
                    <h4 className="text-xs font-semibold text-gray-400 uppercase">Weekly Hours</h4>
                    <button
                      onClick={() => { setEditingRule(null); setRuleForm({ day_of_week: 0, start_time: "09:00", end_time: "18:00", is_available: true }); setRuleModalOpen(true); }}
                      className="px-2 py-1 rounded text-[10px] font-medium bg-[#d8aa55]/20 border border-[#d8aa55]/30 text-[#d8aa55] hover:bg-[#d8aa55]/30"
                    >
                      + Rule
                    </button>
                  </div>
                  {rulesLoading ? <LoadingState text="Loading rules..." /> : rules.length === 0 ? (
                    <p className="text-gray-500 text-xs py-4 text-center">No rules defined. Add weekly hours.</p>
                  ) : (
                    <div className="space-y-1">
                      {rules.map((r: any) => (
                        <div key={r.id} className="flex items-center justify-between py-1.5 px-3 bg-[#0b0d0e] rounded">
                          <div className="flex items-center gap-3">
                            <span className="text-white text-xs font-medium w-8">{dayNamesShort[r.day_of_week]}</span>
                            <span className="text-gray-300 text-xs">{r.start_time?.slice(0, 5)} – {r.end_time?.slice(0, 5)}</span>
                            {!r.is_available && <span className="text-[10px] text-red-400">(unavailable)</span>}
                          </div>
                          <div className="flex gap-2">
                            <button onClick={() => { setEditingRule(r); setRuleForm({ day_of_week: r.day_of_week, start_time: r.start_time?.slice(0, 5), end_time: r.end_time?.slice(0, 5), is_available: r.is_available }); setRuleModalOpen(true); }} className="text-gray-400 hover:text-blue-400 text-[10px]">✎</button>
                            <button onClick={() => handleDeleteRule(r.id)} className="text-gray-400 hover:text-red-400 text-[10px]">✕</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Schedule CRUD Modal */}
      <CrudModal open={isModalOpen} onClose={() => setIsModalOpen(false)} title={editing ? "Edit Schedule" : "New Schedule"} onSubmit={handleSave} loading={saving}>
        <FormField label="Name" required>
          <Input value={formData.name} onChange={(v) => setFormData({ ...formData, name: v })} placeholder="e.g., Weekend Hours" required />
        </FormField>
        <FormField label="Timezone">
          <Input value={formData.timezone} onChange={(v) => setFormData({ ...formData, timezone: v })} placeholder="Asia/Dubai" />
        </FormField>
        <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
          <input type="checkbox" checked={formData.is_default} onChange={(e) => setFormData({ ...formData, is_default: e.target.checked })} className="accent-[#d8aa55]" /> Default Schedule
        </label>
      </CrudModal>

      {/* Rule CRUD Modal */}
      <CrudModal open={ruleModalOpen} onClose={() => setRuleModalOpen(false)} title={editingRule ? "Edit Rule" : "New Weekly Rule"} onSubmit={handleSaveRule}>
        <FormField label="Day of Week">
          <Select value={String(ruleForm.day_of_week)} onChange={(v) => setRuleForm({ ...ruleForm, day_of_week: parseInt(v) })} options={DAY_NAMES_FULL.map((name, i) => ({ value: String(i), label: name }))} />
        </FormField>
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Start Time">
            <Input type="time" value={ruleForm.start_time} onChange={(v) => setRuleForm({ ...ruleForm, start_time: v })} />
          </FormField>
          <FormField label="End Time">
            <Input type="time" value={ruleForm.end_time} onChange={(v) => setRuleForm({ ...ruleForm, end_time: v })} />
          </FormField>
        </div>
        <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
          <input type="checkbox" checked={ruleForm.is_available} onChange={(e) => setRuleForm({ ...ruleForm, is_available: e.target.checked })} className="accent-[#d8aa55]" /> Available (uncheck to block this time)
        </label>
      </CrudModal>
    </>
  );
}

// ═══════════════════════════════════════════════════════════════
// ║  TAB 5: ROOMS — bookable_rooms CRUD                       ║
// ═══════════════════════════════════════════════════════════════
function RoomsTab({ venueId, organizationId, supabase }: { venueId: string; organizationId: string; supabase: any }) {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [formData, setFormData] = useState({ name: "", description: "", capacity: 0, location: "", status: "active", setup_minutes: 15, cleanup_minutes: 15, public_enabled: false });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { const data = await BookableRoomsRepository.list(supabase, { organizationId, venueId }); setItems(data || []); }
    catch { setError("Failed to load rooms"); } finally { setLoading(false); }
  }, [supabase, organizationId, venueId]);
  useEffect(() => { load(); }, [load]);

  const handleSave = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) { setError("Name is required"); return; }
    setSaving(true);
    try {
      const payload = { ...formData, organization_id: organizationId, venue_id: venueId };
      if (editing) { await BookableRoomsRepository.update(supabase, editing.id, organizationId, payload); }
      else { await BookableRoomsRepository.create(supabase, payload); }
      setIsModalOpen(false); setEditing(null); load();
    } catch { setError("Failed to save"); } finally { setSaving(false); }
  }, [formData, supabase, organizationId, venueId, editing, load]);

  const handleDelete = useCallback(async (id: string) => {
    if (!confirm("Delete this room?")) return;
    try { await BookableRoomsRepository.delete(supabase, id, organizationId); load(); }
    catch { setError("Failed to delete"); }
  }, [supabase, organizationId, load]);

  return (
    <CrudList
      title="Bookable Rooms"
      items={items}
      loading={loading}
      error={error}
      onDismissError={() => setError("")}
      onRetry={load}
      onNew={() => { setEditing(null); setFormData({ name: "", description: "", capacity: 0, location: "", status: "active", setup_minutes: 15, cleanup_minutes: 15, public_enabled: false }); setIsModalOpen(true); }}
      columns={[
        { key: "name", label: "NAME" },
        { key: "capacity", label: "CAPACITY", render: (v: number) => v || "—" },
        { key: "location", label: "LOCATION", render: (v: string) => v || "—" },
        { key: "status", label: "STATUS", render: (v: string) => <StatusBadge status={v} /> },
      ]}
      rowKey="id"
      onEdit={(item) => { setEditing(item); setFormData({ name: item.name, description: item.description || "", capacity: item.capacity || 0, location: item.location || "", status: item.status || "active", setup_minutes: item.setup_minutes || 15, cleanup_minutes: item.cleanup_minutes || 15, public_enabled: item.public_enabled || false }); setIsModalOpen(true); }}
      onDelete={handleDelete}
      emptyTitle="No rooms yet"
      emptyDescription="Add bookable rooms for events, meetings, or private parties."
    >
      <CrudModal open={isModalOpen} onClose={() => setIsModalOpen(false)} title={editing ? "Edit Room" : "New Room"} onSubmit={handleSave} loading={saving}>
        <FormField label="Name" required>
          <Input value={formData.name} onChange={(v) => setFormData({ ...formData, name: v })} placeholder="e.g., VIP Lounge" required />
        </FormField>
        <FormField label="Description">
          <textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm focus:border-[#d8aa55] focus:outline-none h-16 resize-none" placeholder="Room description..." />
        </FormField>
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Capacity">
            <Input type="number" value={formData.capacity} onChange={(v) => setFormData({ ...formData, capacity: parseInt(v) || 0 })} min={0} />
          </FormField>
          <FormField label="Location">
            <Input value={formData.location} onChange={(v) => setFormData({ ...formData, location: v })} placeholder="e.g., 2nd Floor" />
          </FormField>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Setup (min)">
            <Input type="number" value={formData.setup_minutes} onChange={(v) => setFormData({ ...formData, setup_minutes: parseInt(v) || 15 })} min={0} />
          </FormField>
          <FormField label="Cleanup (min)">
            <Input type="number" value={formData.cleanup_minutes} onChange={(v) => setFormData({ ...formData, cleanup_minutes: parseInt(v) || 15 })} min={0} />
          </FormField>
        </div>
        <FormField label="Status">
          <Select value={formData.status} onChange={(v) => setFormData({ ...formData, status: v })} options={[
            { value: "active", label: "Active" },
            { value: "maintenance", label: "Maintenance" },
            { value: "inactive", label: "Inactive" },
          ]} />
        </FormField>
        <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
          <input type="checkbox" checked={formData.public_enabled} onChange={(e) => setFormData({ ...formData, public_enabled: e.target.checked })} className="accent-[#d8aa55]" /> Public (visible on booking page)
        </label>
      </CrudModal>
    </CrudList>
  );
}

// ═══════════════════════════════════════════════════════════════
// ║  TAB 6: EQUIPMENT — bookable_equipment CRUD               ║
// ═══════════════════════════════════════════════════════════════
function EquipmentTab({ venueId, organizationId, supabase }: { venueId: string; organizationId: string; supabase: any }) {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [formData, setFormData] = useState({ name: "", category: "", total_quantity: 1, status: "available", setup_minutes: 10, cleanup_minutes: 5, notes: "" });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { const data = await BookableEquipmentRepository.list(supabase, { organizationId, venueId }); setItems(data || []); }
    catch { setError("Failed to load equipment"); } finally { setLoading(false); }
  }, [supabase, organizationId, venueId]);
  useEffect(() => { load(); }, [load]);

  const handleSave = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) { setError("Name is required"); return; }
    setSaving(true);
    try {
      const payload = { ...formData, organization_id: organizationId, venue_id: venueId };
      if (editing) { await BookableEquipmentRepository.update(supabase, editing.id, organizationId, payload); }
      else { await BookableEquipmentRepository.create(supabase, payload); }
      setIsModalOpen(false); setEditing(null); load();
    } catch { setError("Failed to save"); } finally { setSaving(false); }
  }, [formData, supabase, organizationId, venueId, editing, load]);

  const handleDelete = useCallback(async (id: string) => {
    if (!confirm("Delete this equipment?")) return;
    try { await BookableEquipmentRepository.delete(supabase, id, organizationId); load(); }
    catch { setError("Failed to delete"); }
  }, [supabase, organizationId, load]);

  return (
    <CrudList
      title="Bookable Equipment"
      items={items}
      loading={loading}
      error={error}
      onDismissError={() => setError("")}
      onRetry={load}
      onNew={() => { setEditing(null); setFormData({ name: "", category: "", total_quantity: 1, status: "available", setup_minutes: 10, cleanup_minutes: 5, notes: "" }); setIsModalOpen(true); }}
      columns={[
        { key: "name", label: "NAME" },
        { key: "category", label: "CATEGORY", render: (v: string) => v || "—" },
        { key: "total_quantity", label: "QTY", render: (v: number) => v || 1 },
        { key: "status", label: "STATUS", render: (v: string) => <StatusBadge status={v} colors={{ available: "#57c98a", maintenance: "#f59e0b", retired: "#6b7280" }} /> },
      ]}
      rowKey="id"
      onEdit={(item) => { setEditing(item); setFormData({ name: item.name, category: item.category || "", total_quantity: item.total_quantity || 1, status: item.status || "available", setup_minutes: item.setup_minutes || 10, cleanup_minutes: item.cleanup_minutes || 5, notes: item.notes || "" }); setIsModalOpen(true); }}
      onDelete={handleDelete}
      emptyTitle="No equipment yet"
      emptyDescription="Add bookable equipment like AV gear, lighting, or furniture."
    >
      <CrudModal open={isModalOpen} onClose={() => setIsModalOpen(false)} title={editing ? "Edit Equipment" : "New Equipment"} onSubmit={handleSave} loading={saving}>
        <FormField label="Name" required>
          <Input value={formData.name} onChange={(v) => setFormData({ ...formData, name: v })} placeholder="e.g., Wireless Microphone" required />
        </FormField>
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Category">
            <Input value={formData.category} onChange={(v) => setFormData({ ...formData, category: v })} placeholder="e.g., Audio, Lighting" />
          </FormField>
          <FormField label="Quantity">
            <Input type="number" value={formData.total_quantity} onChange={(v) => setFormData({ ...formData, total_quantity: parseInt(v) || 1 })} min={1} />
          </FormField>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Status">
            <Select value={formData.status} onChange={(v) => setFormData({ ...formData, status: v })} options={[
              { value: "available", label: "Available" },
              { value: "maintenance", label: "Maintenance" },
              { value: "retired", label: "Retired" },
            ]} />
          </FormField>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Setup (min)">
            <Input type="number" value={formData.setup_minutes} onChange={(v) => setFormData({ ...formData, setup_minutes: parseInt(v) || 10 })} min={0} />
          </FormField>
          <FormField label="Cleanup (min)">
            <Input type="number" value={formData.cleanup_minutes} onChange={(v) => setFormData({ ...formData, cleanup_minutes: parseInt(v) || 5 })} min={0} />
          </FormField>
        </div>
        <FormField label="Notes">
          <textarea value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm focus:border-[#d8aa55] focus:outline-none h-16 resize-none" placeholder="Any special instructions..." />
        </FormField>
      </CrudModal>
    </CrudList>
  );
}

// ═══════════════════════════════════════════════════════════════
// ║  TAB 7: BOOKING PAGES — Manage public booking pages       ║
// ═══════════════════════════════════════════════════════════════
function BookingPagesTab({ venueId, organizationId, supabase, venueSlug }: { venueId: string; organizationId: string; supabase: any; venueSlug?: string }) {
  const [calendars, setCalendars] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const data = await BookingCalendarsRepository.list(supabase, { organizationId, venueId, status: "published" });
      setCalendars(data || []);
    } catch { setError("Failed to load booking pages"); } finally { setLoading(false); }
  }, [supabase, organizationId, venueId]);

  useEffect(() => { load(); }, [load]);

  const handleTogglePublish = useCallback(async (cal: any) => {
    try {
      await BookingCalendarsRepository.update(supabase, cal.id, organizationId, {
        public_enabled: !cal.public_enabled,
      });
      load();
    } catch { setError("Failed to update"); }
  }, [supabase, organizationId, load]);

  const handleCopyLink = useCallback((slug: string) => {
    const url = `${window.location.origin}/book/${venueSlug || "ora"}/${slug}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopiedId(slug);
      setTimeout(() => setCopiedId(null), 2000);
    }).catch(() => { /* fallback */ });
  }, [venueSlug]);

  const baseUrl = typeof window !== "undefined" ? window.location.origin : "";

  return (
    <>
      {error && <div className="mb-4 p-3 bg-red-500/20 border border-red-500/50 rounded text-red-300 text-sm flex justify-between"><span>{error}</span><button onClick={() => setError("")} className="text-red-400">✕</button></div>}

      <h3 className="text-lg font-bold text-white mb-4">Public Booking Pages</h3>

      {loading ? <LoadingState text="Loading booking pages..." /> : calendars.length === 0 ? (
        <EmptyState icon="🔗" title="No published calendars" description="Publish a calendar in the Calendars tab first to generate booking pages." />
      ) : (
        <div className="grid gap-3">
          {calendars.map((cal: any) => {
            const pageUrl = `${baseUrl}/book/${venueSlug || "ora"}/${cal.slug}`;
            return (
              <div key={cal.id} className="bg-[#111] border border-[#ffffff0d] rounded-lg p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="text-white text-sm font-medium">{cal.name}</h4>
                    <p className="text-gray-500 text-xs mt-0.5">
                      {cal.calendar_type?.replace(/_/g, " ")} · {cal.slug}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={cal.public_enabled}
                        onChange={() => handleTogglePublish(cal)}
                        className="sr-only peer"
                      />
                      <div className="w-9 h-5 bg-[#333] peer-checked:bg-[#d8aa55] rounded-full peer after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-full" />
                    </label>
                    <span className="text-[10px] font-medium uppercase tracking-wider text-gray-400">{cal.public_enabled ? "Live" : "Off"}</span>
                  </div>
                </div>
                {cal.public_enabled && (
                  <div className="mt-3 flex items-center gap-2 bg-[#0b0d0e] rounded p-2 border border-[#ffffff0d]">
                    <code className="text-xs text-gray-400 flex-1 truncate">{pageUrl}</code>
                    <button
                      onClick={() => handleCopyLink(cal.slug)}
                      className="px-2.5 py-1 rounded text-[10px] font-medium bg-[#d8aa55]/20 border border-[#d8aa55]/30 text-[#d8aa55] hover:bg-[#d8aa55]/30 transition-colors whitespace-nowrap"
                    >
                      {copiedId === cal.slug ? "Copied!" : "Copy Link"}
                    </button>
                    <button className="px-2.5 py-1 rounded text-[10px] font-medium bg-[#222] border border-[#333] text-gray-300 hover:text-white transition-colors">
                      QR
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

// ═══════════════════════════════════════════════════════════════
// ║  TAB 8: CONNECTIONS — External calendar sync              ║
// ═══════════════════════════════════════════════════════════════
function ConnectionsTab({ venueId, organizationId, supabase }: { venueId: string; organizationId: string; supabase: any }) {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { const data = await CalendarConnectionsRepository.list(supabase, { organizationId, venueId }); setItems(data || []); }
    catch { setError("Failed to load connections"); } finally { setLoading(false); }
  }, [supabase, organizationId, venueId]);
  useEffect(() => { load(); }, [load]);

  const handleToggle = useCallback(async (conn: any) => {
    try {
      await CalendarConnectionsRepository.update(supabase, conn.id, organizationId, { active: !conn.active });
      load();
    } catch { setError("Failed to update"); }
  }, [supabase, organizationId, load]);

  const handleDelete = useCallback(async (id: string) => {
    if (!confirm("Remove this connection?")) return;
    try { await CalendarConnectionsRepository.delete(supabase, id, organizationId); load(); }
    catch { setError("Failed to delete"); }
  }, [supabase, organizationId, load]);

  const providerIcons: Record<string, string> = { google: "🔴", outlook: "🔵", apple: "⚫", ics: "📄", caldav: "🔗" };

  return (
    <>
      {error && <div className="mb-4 p-3 bg-red-500/20 border border-red-500/50 rounded text-red-300 text-sm flex justify-between"><span>{error}</span><button onClick={() => setError("")} className="text-red-400">✕</button></div>}
      <h3 className="text-lg font-bold text-white mb-4">Calendar Connections</h3>

      {loading ? <LoadingState text="Loading connections..." /> : items.length === 0 ? (
        <EmptyState icon="🔌" title="No connections yet" description="Connect Google Calendar, Outlook, Apple Calendar, or other providers to sync events." action={
          <div className="flex gap-2 mt-3">
            {["google", "outlook", "apple"].map((p) => (
              <button key={p} className="px-3 py-1.5 bg-[#222] border border-[#333] rounded text-xs text-gray-300 hover:text-white transition-colors">
                {providerIcons[p]} Connect {p.charAt(0).toUpperCase() + p.slice(1)}
              </button>
            ))}
          </div>
        } />
      ) : (
        <div className="space-y-2">
          {items.map((conn: any) => (
            <div key={conn.id} className="bg-[#111] border border-[#ffffff0d] rounded-lg p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-lg">{providerIcons[conn.provider] || "🔗"}</span>
                <div>
                  <span className="text-white text-sm font-medium capitalize">{conn.provider} Calendar</span>
                  <div className="flex gap-2 mt-0.5">
                    <span className="text-[10px] text-gray-500 capitalize">{conn.sync_direction}</span>
                    {conn.external_calendar_id && <span className="text-[10px] text-gray-500">· {conn.external_calendar_id}</span>}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" checked={conn.active} onChange={() => handleToggle(conn)} className="sr-only peer" />
                  <div className="w-9 h-5 bg-[#333] peer-checked:bg-[#57c98a] rounded-full peer after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-full" />
                </label>
                <button onClick={() => handleDelete(conn.id)} className="text-gray-400 hover:text-red-400 text-xs">✕</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

// ═══════════════════════════════════════════════════════════════
// ║  TAB 9: SETTINGS — Calendar preferences                   ║
// ═══════════════════════════════════════════════════════════════
function SettingsTab({ venueId, organizationId, supabase }: { venueId: string; organizationId: string; supabase: any }) {
  const [timezone, setTimezone] = useState("Asia/Dubai");
  const [weekStart, setWeekStart] = useState("0"); // 0=Sun, 1=Mon
  const [defaultView, setDefaultView] = useState("month");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Load first calendar's settings as defaults
  useEffect(() => {
    (async () => {
      if (!venueId || !organizationId) return;
      setLoading(true);
      try {
        const data = await BookingCalendarsRepository.list(supabase, { organizationId, venueId });
        if (data && data.length > 0) {
          setTimezone(data[0].timezone || "Asia/Dubai");
        }
      } catch { /* use defaults */ }
      finally { setLoading(false); }
    })();
  }, [supabase, organizationId, venueId]);

  const handleSave = useCallback(async () => {
    setSaving(true); setError(""); setSuccess("");
    try {
      // Update all calendars with the new timezone
      const data = await BookingCalendarsRepository.list(supabase, { organizationId, venueId });
      for (const cal of data) {
        await BookingCalendarsRepository.update(supabase, cal.id, organizationId, { timezone });
      }
      setSuccess("Settings saved successfully");
      setTimeout(() => setSuccess(""), 3000);
    } catch { setError("Failed to save settings"); }
    finally { setSaving(false); }
  }, [supabase, organizationId, venueId, timezone]);

  if (loading) return <LoadingState text="Loading settings..." />;

  return (
    <>
      {error && <div className="mb-4 p-3 bg-red-500/20 border border-red-500/50 rounded text-red-300 text-sm">{error}</div>}
      {success && <div className="mb-4 p-3 bg-green-500/20 border border-green-500/50 rounded text-green-300 text-sm">{success}</div>}

      <h3 className="text-lg font-bold text-white mb-6">Calendar Settings</h3>

      <div className="max-w-lg space-y-6">
        <div className="bg-[#111] border border-[#ffffff0d] rounded-lg p-5 space-y-5">
          <h4 className="text-sm font-semibold text-gray-300 uppercase tracking-wider">General</h4>

          <FormField label="Timezone">
            <select
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm focus:border-[#d8aa55] focus:outline-none"
            >
              <option value="Asia/Dubai">Asia/Dubai (UTC+4)</option>
              <option value="Asia/Riyadh">Asia/Riyadh (UTC+3)</option>
              <option value="Asia/Kolkata">Asia/Kolkata (UTC+5:30)</option>
              <option value="Europe/London">Europe/London (UTC+0/+1)</option>
              <option value="America/New_York">America/New_York (UTC-5/-4)</option>
              <option value="America/Los_Angeles">America/Los_Angeles (UTC-8/-7)</option>
              <option value="UTC">UTC</option>
            </select>
          </FormField>

          <FormField label="Week Starts On">
            <select
              value={weekStart}
              onChange={(e) => setWeekStart(e.target.value)}
              className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm focus:border-[#d8aa55] focus:outline-none"
            >
              <option value="0">Sunday</option>
              <option value="1">Monday</option>
            </select>
          </FormField>

          <FormField label="Default Calendar View">
            <select
              value={defaultView}
              onChange={(e) => setDefaultView(e.target.value)}
              className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm focus:border-[#d8aa55] focus:outline-none"
            >
              <option value="month">Month</option>
              <option value="week">Week</option>
              <option value="day">Day</option>
              <option value="agenda">Agenda</option>
            </select>
          </FormField>
        </div>

        <div className="bg-[#111] border border-[#ffffff0d] rounded-lg p-5 space-y-4">
          <h4 className="text-sm font-semibold text-gray-300 uppercase tracking-wider">Booking Rules</h4>
          <p className="text-gray-500 text-xs">Configure per-calendar settings in the <strong>Calendars</strong> tab, including minimum notice, advance booking, auto-confirm, and cancellation policies.</p>
        </div>

        <div className="flex justify-end">
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-5 py-2 rounded text-sm font-medium bg-[#d8aa55] text-black hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Preferences"}
          </button>
        </div>
      </div>
    </>
  );
}

// ═══════════════════════════════════════════════════════════════
// ║  CRUD LIST — Reusable table/list with CRUD pattern        ║
// ═══════════════════════════════════════════════════════════════
interface CrudColumn {
  key: string;
  label: string;
  render?: (value: any, row?: any) => React.ReactNode;
}

function CrudList({
  title,
  items,
  loading,
  error,
  onDismissError,
  onRetry,
  onNew,
  columns,
  rowKey = "id",
  onEdit,
  onDelete,
  emptyTitle,
  emptyDescription,
  children,
}: {
  title: string;
  items: any[];
  loading: boolean;
  error: string;
  onDismissError: () => void;
  onRetry: () => void;
  onNew: () => void;
  columns: CrudColumn[];
  rowKey?: string;
  onEdit: (item: any) => void;
  onDelete: (id: string) => void;
  emptyTitle: string;
  emptyDescription: string;
  children?: React.ReactNode;
}) {
  return (
    <>
      {error && (
        <div className="mb-4 p-3 bg-red-500/20 border border-red-500/50 rounded text-red-300 text-sm flex justify-between items-center">
          <span>{error}</span>
          <div className="flex gap-2">
            <button onClick={onRetry} className="text-red-400 hover:text-red-300 text-xs">Retry</button>
            <button onClick={onDismissError} className="text-red-400 hover:text-red-300">✕</button>
          </div>
        </div>
      )}

      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-bold text-white">{title}</h3>
        <button
          onClick={onNew}
          className="px-3 py-1.5 rounded text-xs font-medium bg-[#d8aa55]/20 border border-[#d8aa55]/30 text-[#d8aa55] hover:bg-[#d8aa55]/30 transition-colors"
        >
          + New
        </button>
      </div>

      {loading ? (
        <LoadingState text={`Loading ${title.toLowerCase()}...`} />
      ) : items.length === 0 ? (
        <EmptyState title={emptyTitle} description={emptyDescription} />
      ) : (
        <div className="bg-[#111] border border-[#ffffff0d] rounded-lg overflow-hidden shadow-2xl">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#ffffff0d]">
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className="px-4 py-3 text-left text-[10px] font-semibold text-gray-500 uppercase tracking-wider"
                  >
                    {col.label}
                  </th>
                ))}
                <th className="px-4 py-3 text-right text-[10px] font-semibold text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((item: any) => (
                <tr key={item[rowKey]} className="border-b border-[#ffffff08] hover:bg-[#1a1a1a] transition-colors">
                  {columns.map((col) => (
                    <td key={col.key} className="px-4 py-3 text-sm text-gray-300">
                      {col.render ? col.render(item[col.key], item) : (item[col.key] ?? "—")}
                    </td>
                  ))}
                  <td className="px-4 py-3 text-right">
                    <div className="flex gap-2 justify-end">
                      <button onClick={() => onEdit(item)} className="text-gray-400 hover:text-blue-400 text-xs" title="Edit">✎</button>
                      <button onClick={() => onDelete(item[rowKey])} className="text-gray-400 hover:text-red-400 text-xs" title="Delete">✕</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {children}
    </>
  );
}