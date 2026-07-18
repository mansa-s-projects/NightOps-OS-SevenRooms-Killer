"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useParams } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { PageSkeleton, PageError, PageEmpty } from "@/components/layout/PageStates";

export default function TimeOffPage() {
  const params = useParams();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [requests, setRequests] = useState<any[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [orgId, setOrgId] = useState<string | null>(null);
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => { if (!cancelled) { setLoading(false); setError("Request timed out"); } }, 10000);
    (async () => {
      try {
        const { data: venue } = await (supabase as any).from("venues").select("id, organization_id").eq("slug", venueSlug).single();
        if (!cancelled && venue) {
          setOrgId(venue.organization_id);
          const [reqRes, staffRes] = await Promise.all([
            (supabase as any).from("staff_time_off").select("*").eq("org_id", venue.organization_id).order("created_at", { ascending: false }),
            (supabase as any).from("staff_profiles").select("id, full_name, department").eq("org_id", venue.organization_id),
          ]);
          if (!cancelled) { setRequests(reqRes.data || []); setStaff(staffRes.data || []); }
        }
      } catch (e) { if (!cancelled) setError("Failed to load time-off data"); }
      finally { if (!cancelled) setLoading(false); }
    })();
    return () => { cancelled = true; clearTimeout(timer); };
  }, [venueSlug, supabase]);

  const handleAction = useCallback(async (id: string, status: string) => {
    try {
      await (supabase as any).from("staff_time_off").update({ status }).eq("id", id);
      setRequests((prev: any[]) => prev.map(r => r.id === id ? { ...r, status } : r));
    } catch { setError("Failed to update request"); }
  }, [supabase]);

  const filtered = useMemo(() => {
    if (filter === "all") return requests;
    return requests.filter(r => r.status === filter);
  }, [requests, filter]);

  return (
    <section className="workspace">
      <CommandHeader title="Time Off" subtitle="STAFF · LEAVE & ABSENCE" />
      <div style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "20px" }}>
        {loading ? <PageSkeleton lines={6} /> : error ? <PageError message={error} onRetry={() => window.location.reload()} /> : requests.length === 0 ? (
          <PageEmpty message="No time-off requests for ORA. Staff can submit requests from their profile or schedule." />
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: "Total Requests", value: requests.length, color: "#d4a94d" },
                { label: "Pending", value: requests.filter(r => r.status === "pending").length, color: "#f59e0b" },
                { label: "Approved", value: requests.filter(r => r.status === "approved").length, color: "#57c98a" },
                { label: "Rejected", value: requests.filter(r => r.status === "rejected").length, color: "#ef4444" },
              ].map(s => (
                <div key={s.label} className="bg-[#1a1a1a] border border-[#333] rounded-lg p-4">
                  <p className="text-[11px] uppercase tracking-wider text-zinc-500">{s.label}</p>
                  <p className="text-2xl font-bold mt-1" style={{ color: s.color }}>{s.value}</p>
                </div>
              ))}
            </div>
            <div className="flex gap-2 flex-wrap">
              {["all", "pending", "approved", "rejected"].map(s => (
                <button key={s} onClick={() => setFilter(s)}
                  className={`px-3 py-1.5 rounded text-xs font-medium ${filter === s ? "bg-zinc-700 text-white" : "bg-[#222] text-zinc-400 hover:bg-[#2a2a2a]"}`}>
                  {s.charAt(0).toUpperCase() + s.slice(1)} ({s === "all" ? requests.length : requests.filter(r => r.status === s).length})
                </button>
              ))}
            </div>
            <div className="bg-[#1a1a1a] border border-[#333] rounded-lg overflow-hidden">
              <div className="grid grid-cols-[1.5fr_1fr_0.8fr_0.8fr_0.5fr] gap-2 px-4 py-3 text-[10px] uppercase text-zinc-500 border-b border-[#333]">
                <span>Staff</span><span>Type</span><span>Dates</span><span>Status</span><span></span>
              </div>
              <div className="divide-y divide-[#333]">
                {filtered.map((r: any) => {
                  const s = staff.find((st: any) => st.id === r.staff_id);
                  return (
                    <div key={r.id} className="grid grid-cols-[1.5fr_1fr_0.8fr_0.8fr_0.5fr] gap-2 px-4 py-3 text-sm hover:bg-white/[.02] items-center">
                      <div>
                        <p className="text-zinc-200 font-medium">{s?.full_name || "Unknown"}</p>
                        <p className="text-zinc-500 text-xs">{s?.department || "—"}</p>
                      </div>
                      <span className="text-zinc-400 text-xs">{r.reason || "—"}</span>
                      <span className="text-zinc-400 text-xs">
                        {r.starts_at ? new Date(r.starts_at).toLocaleDateString() : "—"}
                        {r.ends_at ? ` — ${new Date(r.ends_at).toLocaleDateString()}` : ""}
                      </span>
                      <span className={`text-xs font-medium ${
                        r.status === "approved" ? "text-emerald-400" :
                        r.status === "rejected" ? "text-red-400" : "text-amber-400"}`}>{r.status}</span>
                      {r.status === "pending" && (
                        <div className="flex gap-1">
                          <button onClick={() => handleAction(r.id, "approved")} className="text-emerald-400 hover:text-emerald-300 text-xs">✓</button>
                          <button onClick={() => handleAction(r.id, "rejected")} className="text-red-400 hover:text-red-300 text-xs">✕</button>
                        </div>
                      )}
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