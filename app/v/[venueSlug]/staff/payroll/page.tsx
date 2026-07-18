"use client";

import { useState, useEffect, useMemo } from "react";
import { useParams } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { PageSkeleton, PageError, PageEmpty } from "@/components/layout/PageStates";

export default function PayrollPage() {
  const params = useParams();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [inputs, setInputs] = useState<any[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [periods, setPeriods] = useState<any[]>([]);
  const [orgId, setOrgId] = useState<string | null>(null);
  const [venueId, setVenueId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => { if (!cancelled) { setLoading(false); setError("Request timed out"); } }, 10000);
    (async () => {
      try {
        const { data: venue } = await (supabase as any).from("venues").select("id, organization_id").eq("slug", venueSlug).single();
        if (!cancelled && venue) {
          setVenueId(venue.id); setOrgId(venue.organization_id);
          const [inputRes, staffRes, periodRes] = await Promise.all([
            (supabase as any).from("payroll_inputs").select("*").eq("org_id", venue.organization_id),
            (supabase as any).from("staff_profiles").select("id, full_name, department").eq("org_id", venue.organization_id),
            (supabase as any).from("payroll_periods").select("*").eq("org_id", venue.organization_id).eq("venue_id", venue.id).order("period_start", { ascending: false }),
          ]);
          if (!cancelled) { setInputs(inputRes.data || []); setStaff(staffRes.data || []); setPeriods(periodRes.data || []); }
        }
      } catch (e) { if (!cancelled) setError("Failed to load payroll data"); }
      finally { if (!cancelled) setLoading(false); }
    })();
    return () => { cancelled = true; clearTimeout(timer); };
  }, [venueSlug, supabase]);

  const totalHours = useMemo(() => inputs.reduce((a: number, i: any) => a + (i.actual_hours || 0), 0), [inputs]);
  const totalOvertime = useMemo(() => inputs.reduce((a: number, i: any) => a + (i.overtime_hours || 0), 0), [inputs]);

  const hasData = inputs.length > 0 || periods.length > 0;

  return (
    <section className="workspace">
      <CommandHeader title="Payroll Inputs" subtitle="STAFF · HOURS & WAGES" />
      <div style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "20px" }}>
        {loading ? <PageSkeleton lines={6} /> : error ? <PageError message={error} onRetry={() => window.location.reload()} /> : !hasData ? (
          <PageEmpty message="No payroll inputs for ORA. Payroll data is generated from completed shifts and attendance records." />
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: "Pay Entries", value: inputs.length, color: "#d4a94d" },
                { label: "Total Hours", value: totalHours.toFixed(1), color: "#57c98a" },
                { label: "Overtime", value: totalOvertime.toFixed(1), color: "#f59e0b" },
                { label: "Periods", value: periods.length, color: "#3b82f6" },
              ].map(s => (
                <div key={s.label} className="bg-[#1a1a1a] border border-[#333] rounded-lg p-4">
                  <p className="text-[11px] uppercase tracking-wider text-zinc-500">{s.label}</p>
                  <p className="text-2xl font-bold mt-1" style={{ color: s.color }}>{s.value}</p>
                </div>
              ))}
            </div>
            {periods.length > 0 && (
              <div className="bg-[#1a1a1a] border border-[#333] rounded-lg p-4">
                <p className="text-xs text-zinc-400 mb-2">Active Pay Periods</p>
                {periods.slice(0, 3).map((p: any) => (
                  <div key={p.id} className="flex justify-between py-1.5 text-sm">
                    <span className="text-zinc-300">
                      {new Date(p.period_start).toLocaleDateString()} — {new Date(p.period_end).toLocaleDateString()}
                    </span>
                    <span className={`text-xs font-medium ${p.status === "open" ? "text-emerald-400" : p.status === "processing" ? "text-amber-400" : "text-zinc-500"}`}>
                      {p.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
            <div className="bg-[#1a1a1a] border border-[#333] rounded-lg p-6">
              <p className="text-zinc-400 text-sm">Payroll inputs are prepared for processing.</p>
              <p className="text-zinc-600 text-xs mt-2">These values are inputs for payroll processing — not final payments. Export for your payroll provider.</p>
            </div>
          </>
        )}
      </div>
    </section>
  );
}