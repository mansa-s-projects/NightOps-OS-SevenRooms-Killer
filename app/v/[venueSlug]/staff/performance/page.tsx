"use client";

import { useState, useEffect, useMemo } from "react";
import { useParams } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { PageSkeleton, PageError, PageEmpty } from "@/components/layout/PageStates";

export default function PerformancePage() {
  const params = useParams();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [staff, setStaff] = useState<any[]>([]);
  const [records, setRecords] = useState<any[]>([]);
  const [venueId, setVenueId] = useState<string | null>(null);
  const [orgId, setOrgId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => { if (!cancelled) { setLoading(false); setError("Request timed out"); } }, 10000);
    (async () => {
      try {
        const { data: venue } = await (supabase as any).from("venues").select("id, organization_id").eq("slug", venueSlug).single();
        if (!cancelled && venue) {
          setVenueId(venue.id); setOrgId(venue.organization_id);
          const [staffRes, recRes] = await Promise.all([
            (supabase as any).from("staff_profiles").select("id, full_name, department, job_title, performance_score").eq("org_id", venue.organization_id),
            (supabase as any).from("performance_records").select("*, performance_metrics!inner(name, metric_key)").eq("org_id", venue.organization_id),
          ]);
          if (!cancelled) { setStaff(staffRes.data || []); setRecords(recRes.data || []); }
        }
      } catch (e) { if (!cancelled) setError("Failed to load performance data"); }
      finally { if (!cancelled) setLoading(false); }
    })();
    return () => { cancelled = true; clearTimeout(timer); };
  }, [venueSlug, supabase]);

  const hasAnyData = staff.length > 0 || records.length > 0;

  return (
    <section className="workspace">
      <CommandHeader title="Staff Performance" subtitle="STAFF · METRICS & EVALUATIONS" />
      <div style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "20px" }}>
        {loading ? <PageSkeleton lines={6} /> : error ? <PageError message={error} onRetry={() => window.location.reload()} /> : !hasAnyData ? (
          <PageEmpty message="No performance records for ORA. Metrics and evaluations appear once staff have active shifts and attendance data." />
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: "Total Staff", value: staff.length, color: "#d4a94d" },
                { label: "Avg Score", value: staff.filter((s: any) => s.performance_score).length > 0
                  ? Math.round(staff.reduce((a: number, s: any) => a + (s.performance_score || 0), 0) / staff.filter((s: any) => s.performance_score).length) + "%"
                  : "—", color: "#57c98a" },
                { label: "Records Tracked", value: records.length, color: "#3b82f6" },
                { label: "Departments", value: [...new Set(staff.map((s: any) => s.department).filter(Boolean))].length, color: "#8b5cf6" },
              ].map(s => (
                <div key={s.label} className="bg-[#1a1a1a] border border-[#333] rounded-lg p-4">
                  <p className="text-[11px] uppercase tracking-wider text-zinc-500">{s.label}</p>
                  <p className="text-2xl font-bold mt-1" style={{ color: s.color }}>{s.value}</p>
                </div>
              ))}
            </div>
            <div className="bg-[#1a1a1a] border border-[#333] rounded-lg overflow-hidden">
              <div className="grid grid-cols-[2fr_1fr_1fr_0.8fr] gap-2 px-4 py-3 text-[10px] uppercase text-zinc-500 border-b border-[#333]">
                <span>Staff Member</span><span>Department</span><span>Score</span><span>Records</span>
              </div>
              <div className="divide-y divide-[#333]">
                {staff.slice(0, 20).map((s: any) => {
                  const staffRecords = records.filter((r: any) => r.staff_id === s.id);
                  return (
                    <div key={s.id} className="grid grid-cols-[2fr_1fr_1fr_0.8fr] gap-2 px-4 py-3 text-sm hover:bg-white/[.02] items-center">
                      <div>
                        <p className="text-zinc-200 font-medium">{s.full_name}</p>
                        <p className="text-zinc-500 text-xs">{s.job_title || "—"}</p>
                      </div>
                      <span className="text-zinc-400 text-xs">{s.department || "—"}</span>
                      <span className={`text-xs font-semibold ${s.performance_score >= 80 ? "text-emerald-400" : s.performance_score >= 60 ? "text-amber-400" : "text-zinc-500"}`}>
                        {s.performance_score ? `${s.performance_score}%` : "—"}
                      </span>
                      <span className="text-zinc-500 text-xs">{staffRecords.length}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}