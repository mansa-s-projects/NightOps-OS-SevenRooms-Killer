"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { PageSkeleton, PageError } from "@/components/layout/PageStates";

export default function ReportsPage() {
  const params = useParams();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
      let cancelled = false;
      const timer = setTimeout(() => { if (!cancelled) { setLoading(false); setError("Venue lookup timed out"); } }, 15000);
      (async () => {
        try {
          let venueRow: any = null;
          try { const r = await (supabase as any).from("venues").select("id, organization_id").eq("slug", venueSlug).maybeSingle(); venueRow = r.data; } catch {}
          if (!venueRow) { try { const r = await fetch(`/api/venues?slug=${encodeURIComponent(venueSlug)}`); if (r.ok) { const j = await r.json(); venueRow = j.venues?.[0]; } } catch {} }
          if (!cancelled && !venueRow) { setError("Venue not found"); setLoading(false); }
          else if (!cancelled) { setLoading(false); }
        } catch { if (!cancelled) { setError("Failed to load venue"); setLoading(false); } }
        finally { clearTimeout(timer); }
      })();
      return () => { cancelled = true; clearTimeout(timer); };
    }, [venueSlug, supabase]);

  const reportCards = [
    { title: "Labour Cost Report", desc: "Wages, tips, and labour percentages by shift and department", icon: "💰" },
    { title: "Attendance Summary", desc: "Check-in/out rates, late arrivals, and no-shows", icon: "📋" },
    { title: "Schedule Compliance", desc: "Shift fill rates, last-minute changes, and coverage gaps", icon: "📅" },
    { title: "Overtime Report", desc: "Hours worked beyond threshold, cost impact", icon: "⏰" },
    { title: "Staff Turnover", desc: "Hires, departures, and retention metrics", icon: "🔄" },
    { title: "Performance Summary", desc: "Aggregated performance ratings and trends", icon: "⭐" },
  ];

  return (
    <section className="workspace">
      <CommandHeader title="Workforce Reports" subtitle="STAFF · ANALYTICS & INSIGHTS" />
      <div style={{ padding: "40px", display: "flex", flexDirection: "column", gap: "24px" }}>
        {loading ? <PageSkeleton lines={6} /> : error ? <PageError message={error} onRetry={() => window.location.reload()} /> : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {reportCards.map((r) => (
                <button
                  key={r.title}
                  className="bg-[#1a1a1a] border border-[#333] rounded-lg p-5 text-left hover:bg-[#222] hover:border-[#555] transition-colors"
                  onClick={() => {}}
                >
                  <span className="text-2xl mb-2 block">{r.icon}</span>
                  <h3 className="text-white font-semibold text-sm">{r.title}</h3>
                  <p className="text-zinc-500 text-xs mt-1">{r.desc}</p>
                </button>
              ))}
            </div>
            <p className="text-xs text-zinc-600">Reports are generated from live venue data. Select a report to view detailed analytics for ORA.</p>
          </>
        )}
      </div>
    </section>
  );
}