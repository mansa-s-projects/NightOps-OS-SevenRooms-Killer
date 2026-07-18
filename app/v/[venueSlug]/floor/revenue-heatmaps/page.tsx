"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useParams } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { PageSkeleton, PageError, PageEmpty } from "@/components/layout/PageStates";

interface ReservationRecord {
  id: string;
  reservation_date: string;
  guest_count: number;
  contact_phone: string | null;
  status: string;
  created_at: string;
}

interface DailyStats {
  date: string;
  totalReservations: number;
  totalGuests: number;
  confirmed: number;
  cancelled: number;
  noShow: number;
  completed: number;
}

function getDateString(d: Date): string {
  return d.toISOString().split("T")[0];
}

function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

export default function RevenueHeatmapsPage() {
  const params = useParams();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";

  const [reservations, setReservations] = useState<ReservationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [venueName, setVenueName] = useState("");

  // Resolve venue
  useEffect(() => {
    let cancelled = false;
    (async () => {
      let row: any = null;
      try { const r = await (supabase as any).from("venues").select("name").eq("slug", venueSlug).maybeSingle(); row = r.data; } catch {}
      if (!row) { try { const r = await fetch(`/api/venues?slug=${venueSlug}`); if (r.ok) { const j = await r.json(); row = j.venues?.[0]; } } catch {} }
      if (!cancelled && row) setVenueName(row.name || venueSlug);
    })();
    return () => { cancelled = true; };
  }, [venueSlug]);

  const [dateFrom, setDateFrom] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() - 1);
    return getDateString(d);
  });
  const [dateTo, setDateTo] = useState(() => getDateString(new Date()));
  const [toast, setToast] = useState("");

  const loadReservations = useCallback(async () => {
    const controller = new AbortController();
    const timeout = setTimeout(() => {
      controller.abort();
      setError("Request timed out");
      setLoading(false);
    }, 15000);

    try {
      setLoading(true);
      setError("");

      const { data, error: queryError } = await (supabase as any)
        .from("reservations")
        .select("id, reservation_date, guest_count, contact_phone, status, created_at")
        .gte("reservation_date", `${dateFrom}T00:00:00`)
        .lte("reservation_date", `${dateTo}T23:59:59`)
        .order("reservation_date", { ascending: true });

      if (queryError) throw queryError;

      if (!controller.signal.aborted) {
        setReservations(data || []);
      }
    } catch (err: any) {
      if (!controller.signal.aborted) {
        if (err?.code === "PGRST116" || err?.message?.includes("does not exist") || err?.message?.includes("relation")) {
          setReservations([]);
        } else {
          setError(err?.message || "Failed to load reservation data");
        }
      }
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
        clearTimeout(timeout);
      }
    }
  }, [supabase, dateFrom, dateTo]);

  useEffect(() => {
    loadReservations();
  }, [loadReservations]);

  // Aggregate daily stats
  const dailyStats = useMemo(() => {
    const map = new Map<string, DailyStats>();

    for (const r of reservations) {
      const day = r.reservation_date ? r.reservation_date.split("T")[0] : "unknown";
      if (!map.has(day)) {
        map.set(day, {
          date: day,
          totalReservations: 0,
          totalGuests: 0,
          confirmed: 0,
          cancelled: 0,
          noShow: 0,
          completed: 0,
        });
      }
      const stat = map.get(day)!;
      stat.totalReservations += 1;
      stat.totalGuests += r.guest_count || 0;
      if (r.status === "confirmed" || r.status === "active") stat.confirmed += 1;
      else if (r.status === "cancelled") stat.cancelled += 1;
      else if (r.status === "no_show") stat.noShow += 1;
      else if (r.status === "completed") stat.completed += 1;
    }

    return Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date));
  }, [reservations]);

  // Generate calendar grid from date range
  const calendarDays = useMemo(() => {
    const start = new Date(dateFrom);
    const end = new Date(dateTo);
    const days: { date: string; day: number; isToday: boolean }[] = [];
    const today = getDateString(new Date());
    let cursor = new Date(start);
    while (cursor <= end) {
      const dateStr = getDateString(cursor);
      days.push({
        date: dateStr,
        day: cursor.getDate(),
        isToday: dateStr === today,
      });
      cursor = addDays(cursor, 1);
    }
    return days;
  }, [dateFrom, dateTo]);

  // Week grouping
  const weeks = useMemo(() => {
    const groups: { weekStart: string; days: (typeof calendarDays)[0][] }[] = [];
    let currentWeek: (typeof calendarDays)[0][] = [];

    for (const day of calendarDays) {
      const dow = new Date(day.date).getDay();
      if (dow === 0 && currentWeek.length > 0) {
        groups.push({ weekStart: currentWeek[0].date, days: currentWeek });
        currentWeek = [];
      }
      currentWeek.push(day);
    }
    if (currentWeek.length > 0) {
      groups.push({ weekStart: currentWeek[0].date, days: currentWeek });
    }
    return groups;
  }, [calendarDays]);

  const MAX_GUESTS = useMemo(
    () => Math.max(...dailyStats.map((d) => d.totalGuests), 1),
    [dailyStats]
  );

  function getHeatColor(guests: number): string {
    if (guests === 0) return "#1a1a1a";
    const intensity = Math.min(guests / MAX_GUESTS, 1);
    // Green-to-red gradient
    const r = Math.round(87 + (239 - 87) * intensity);
    const g = Math.round(201 * (1 - intensity) + 68 * intensity);
    const b = Math.round(138 * (1 - intensity) + 68 * intensity);
    return `rgb(${r}, ${g}, ${b})`;
  }

  const totalReservations = dailyStats.reduce((s, d) => s + d.totalReservations, 0);
  const totalGuests = dailyStats.reduce((s, d) => s + d.totalGuests, 0);

  if (loading) {
    return (
      <section className="workspace">
        <CommandHeader title="Revenue Heatmaps" subtitle="TABLE PERFORMANCE ANALYSIS" query="" onQueryChange={() => {}} onAlertsClick={() => {}} onQuickActionClick={() => {}} />
        <PageSkeleton />
      </section>
    );
  }

  if (error) {
    return (
      <section className="workspace">
        <CommandHeader title="Revenue Heatmaps" subtitle="TABLE PERFORMANCE ANALYSIS" query="" onQueryChange={() => {}} onAlertsClick={() => {}} onQuickActionClick={() => {}} />
        <PageError message={error} onRetry={() => { setError(""); setLoading(true); loadReservations(); }} />
      </section>
    );
  }

  return (
    <section className="workspace">
      <CommandHeader
        title="Revenue Heatmaps"
        subtitle={`${venueName || venueSlug.toUpperCase()} · TABLE PERFORMANCE`}
        query=""
        onQueryChange={() => {}}
        onAlertsClick={() => {}}
        onQuickActionClick={() => {}}
      />

      <div style={{ padding: "24px 40px", display: "flex", flexDirection: "column", gap: "24px" }}>
        {toast && (
          <div
            style={{
              padding: "12px 16px",
              background: "#57c98a20",
              border: "1px solid #57c98a",
              borderRadius: "4px",
              color: "#57c98a",
              fontSize: "12px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <span>{toast}</span>
            <button onClick={() => setToast("")} style={{ background: "none", border: "none", color: "inherit", cursor: "pointer", fontSize: "14px", padding: "0 4px" }}>✕</button>
          </div>
        )}

        {/* Date Range Picker */}
        <div
          style={{
            display: "flex",
            gap: "16px",
            alignItems: "flex-end",
            padding: "16px",
            background: "#1a1a1a",
            border: "1px solid #333",
            borderRadius: "6px",
          }}
        >
          <div>
            <label style={{ display: "block", fontSize: "10px", fontWeight: 600, color: "#6b7280", marginBottom: "4px", textTransform: "uppercase" }}>
              From
            </label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              style={{
                padding: "6px 10px",
                background: "#222",
                border: "1px solid #444",
                borderRadius: "4px",
                color: "white",
                fontSize: "12px",
              }}
            />
          </div>
          <div>
            <label style={{ display: "block", fontSize: "10px", fontWeight: 600, color: "#6b7280", marginBottom: "4px", textTransform: "uppercase" }}>
              To
            </label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              style={{
                padding: "6px 10px",
                background: "#222",
                border: "1px solid #444",
                borderRadius: "4px",
                color: "white",
                fontSize: "12px",
              }}
            />
          </div>
          <button
            onClick={() => { setLoading(true); loadReservations(); }}
            style={{
              padding: "6px 16px",
              background: "#eb5b5b",
              border: "none",
              borderRadius: "4px",
              color: "white",
              fontSize: "12px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Apply
          </button>
          <div style={{ marginLeft: "auto", display: "flex", gap: "24px", fontSize: "12px" }}>
            <div>
              <span style={{ color: "#6b7280" }}>Total Reservations: </span>
              <span style={{ color: "white", fontWeight: 700 }}>{totalReservations}</span>
            </div>
            <div>
              <span style={{ color: "#6b7280" }}>Total Guests: </span>
              <span style={{ color: "white", fontWeight: 700 }}>{totalGuests}</span>
            </div>
          </div>
        </div>

        {dailyStats.length === 0 ? (
          <PageEmpty message="No reservation data found for the selected date range. Connect your POS system or adjust the date range." />
        ) : (
          <>
            {/* Heatmap Calendar */}
            <div style={{ border: "1px solid #333", borderRadius: "6px", overflow: "hidden", background: "#0f0f0f" }}>
              <div
                style={{
                  padding: "12px 16px",
                  background: "#1a1a1a",
                  borderBottom: "1px solid #333",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <h3 style={{ fontSize: "13px", fontWeight: 600, color: "#eb5b5b", textTransform: "uppercase", letterSpacing: "0.5px", margin: 0 }}>
                  Reservation Density Heatmap
                </h3>
                <div style={{ display: "flex", gap: "8px", alignItems: "center", fontSize: "10px", color: "#6b7280" }}>
                  <span>Low</span>
                  <div style={{ display: "flex", gap: "2px" }}>
                    {[0, 0.25, 0.5, 0.75, 1].map((t) => (
                      <div
                        key={t}
                        style={{
                          width: "16px",
                          height: "16px",
                          borderRadius: "2px",
                          background: getHeatColor(t * MAX_GUESTS),
                        }}
                      />
                    ))}
                  </div>
                  <span>High</span>
                </div>
              </div>

              <div style={{ padding: "16px", overflowX: "auto" }}>
                {/* Day-of-week header */}
                <div style={{ display: "grid", gridTemplateColumns: "60px repeat(7, 1fr)", gap: "4px", marginBottom: "8px" }}>
                  <div />
                  {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                    <div key={d} style={{ textAlign: "center", fontSize: "10px", fontWeight: 600, color: "#6b7280", textTransform: "uppercase" }}>
                      {d}
                    </div>
                  ))}
                </div>

                {/* Week rows */}
                {weeks.map((week) => (
                  <div key={week.weekStart} style={{ display: "grid", gridTemplateColumns: "60px repeat(7, 1fr)", gap: "4px", marginBottom: "4px" }}>
                    <div style={{ fontSize: "9px", color: "#6b7280", display: "flex", alignItems: "center", justifyContent: "center" }}>
                      {new Date(week.weekStart).toLocaleDateString("default", { month: "short", day: "numeric" })}
                    </div>
                    {week.days.map((day) => {
                      const stats = dailyStats.find((d) => d.date === day.date);
                      const guests = stats?.totalGuests || 0;
                      const reservations = stats?.totalReservations || 0;

                      return (
                        <div
                          key={day.date}
                          title={`${day.date}: ${reservations} reservations, ${guests} guests`}
                          style={{
                            aspectRatio: "1",
                            borderRadius: "4px",
                            background: getHeatColor(guests),
                            border: day.isToday ? "1px solid #d4a94d" : "1px solid transparent",
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            justifyContent: "center",
                            cursor: "pointer",
                            minHeight: "48px",
                            transition: "opacity 0.15s",
                          }}
                          onMouseEnter={(e) => { (e.currentTarget as HTMLDivElement).style.opacity = "0.8"; }}
                          onMouseLeave={(e) => { (e.currentTarget as HTMLDivElement).style.opacity = "1"; }}
                        >
                          <span style={{ fontSize: "11px", fontWeight: 700, color: guests > MAX_GUESTS * 0.4 ? "white" : "#6b7280" }}>
                            {day.day}
                          </span>
                          {reservations > 0 && (
                            <span style={{ fontSize: "9px", color: guests > MAX_GUESTS * 0.4 ? "rgba(255,255,255,0.7)" : "#5d6463" }}>
                              {reservations}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>

            {/* Daily Breakdown Table */}
            <div style={{ border: "1px solid #333", borderRadius: "6px", overflow: "hidden", background: "#0f0f0f" }}>
              <div
                style={{
                  padding: "12px 16px",
                  background: "#1a1a1a",
                  borderBottom: "1px solid #333",
                }}
              >
                <h3 style={{ fontSize: "13px", fontWeight: 600, color: "#eb5b5b", textTransform: "uppercase", letterSpacing: "0.5px", margin: 0 }}>
                  Daily Revenue Breakdown
                </h3>
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "120px 80px 80px 80px 80px 80px auto",
                  gap: "0",
                  padding: "12px 16px",
                  background: "#1a1a1a",
                  borderBottom: "1px solid #333",
                  fontSize: "10px",
                  fontWeight: "600",
                  color: "#6b7280",
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                }}
              >
                <div>Date</div>
                <div style={{ textAlign: "center" }}>Reservations</div>
                <div style={{ textAlign: "center" }}>Guests</div>
                <div style={{ textAlign: "center" }}>Confirmed</div>
                <div style={{ textAlign: "center" }}>Cancelled</div>
                <div style={{ textAlign: "center" }}>No-Show</div>
                <div />
              </div>
              {dailyStats.slice(-30).map((stat) => (
                <div
                  key={stat.date}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "120px 80px 80px 80px 80px 80px auto",
                    gap: "0",
                    padding: "10px 16px",
                    borderBottom: "1px solid #1a1a1a",
                    alignItems: "center",
                    fontSize: "11px",
                    color: "#ddd",
                  }}
                >
                  <div style={{ fontWeight: 500 }}>{new Date(stat.date).toLocaleDateString("default", { weekday: "short", month: "short", day: "numeric" })}</div>
                  <div style={{ textAlign: "center", fontWeight: 600 }}>{stat.totalReservations}</div>
                  <div style={{ textAlign: "center", color: "#57c98a", fontWeight: 600 }}>{stat.totalGuests}</div>
                  <div style={{ textAlign: "center", color: "#3b82f6" }}>{stat.confirmed}</div>
                  <div style={{ textAlign: "center", color: "#ef4444" }}>{stat.cancelled}</div>
                  <div style={{ textAlign: "center", color: "#f59e0b" }}>{stat.noShow}</div>
                  <div>
                    {/* Mini bar for guests */}
                    <div
                      style={{
                        height: "6px",
                        background: "#57c98a",
                        borderRadius: "3px",
                        width: `${(stat.totalGuests / MAX_GUESTS) * 100}%`,
                        maxWidth: "100%",
                        opacity: 0.6,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}