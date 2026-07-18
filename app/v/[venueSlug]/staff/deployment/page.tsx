"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useParams } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { PageSkeleton, PageError, PageEmpty } from "@/components/layout/PageStates";

interface Deployment {
  id: string;
  staff_name: string;
  department: string;
  role: string;
  zone: string;
  started_at: string;
  status: string;
  shift_id?: string;
}

export default function LiveDeploymentPage() {
  const params = useParams();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";

  const [deployments, setDeployments] = useState<Deployment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [venueId, setVenueId] = useState<string | null>(null);
  const [orgId, setOrgId] = useState<string | null>(null);

  // Modal state
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [staffList, setStaffList] = useState<any[]>([]);
  const [zones, setZones] = useState<any[]>([]);
  const [form, setForm] = useState({ staff_id: "", zone_id: "", status: "active" });

  // Resolve venue
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        let row: any = null;
        try { const r = await (supabase as any).from("venues").select("id, organization_id").eq("slug", venueSlug).maybeSingle(); row = r.data; } catch {}
        if (!row) { try { const r = await fetch(`/api/venues?slug=${encodeURIComponent(venueSlug)}`); if (r.ok) { const j = await r.json(); row = j.venues?.[0]; } } catch {} }
        if (!cancelled && row) {
          setVenueId(row.id);
          setOrgId(row.organization_id);
        } else if (!cancelled) {
          setError("Venue not found");
          setLoading(false);
        }
      } catch { /* ignore */ }
    })();
    return () => { cancelled = true; };
  }, [venueSlug, supabase]);

  const loadDeployments = useCallback(async () => {
    if (!venueId) return;
    try {
      setLoading(true);
      setError("");
      const { data, error: dbError } = await (supabase as any)
        .from("staff_deployments")
        .select(`id, status, started_at, zone_id, shift_id, staff_id,
          venue_zones!inner(name),
          staff_profiles!inner(full_name, department, job_title)`)
        .eq("venue_id", venueId)
        .order("started_at", { ascending: false });

      if (dbError) throw dbError;
      setDeployments((data || []).map((d: any) => ({
        id: d.id,
        staff_name: d.staff_profiles?.full_name || "Unknown",
        department: d.staff_profiles?.department || "—",
        role: d.staff_profiles?.job_title || "—",
        zone: d.venue_zones?.name || "Unassigned",
        started_at: d.started_at || new Date().toISOString(),
        status: d.status || "active",
        shift_id: d.shift_id,
      })));
    } catch (err: any) {
      if (err?.code === "42P01" || err?.message?.includes("does not exist")) {
        setDeployments([]);
      } else {
        console.error("Failed to load deployments:", err);
        setError("Failed to load live deployments");
      }
    } finally {
      setLoading(false);
    }
  }, [venueId, supabase]);

  useEffect(() => { if (venueId) loadDeployments(); }, [venueId, loadDeployments]);

  // Timeout
  useEffect(() => {
    const timer = setTimeout(() => { if (loading) { setLoading(false); setError("Request timed out"); } }, 15000);
    return () => clearTimeout(timer);
  }, [loading]);

  const filtered = useMemo(() => {
    let items = deployments;
    if (query) {
      const q = query.toLowerCase();
      items = items.filter(d => d.staff_name.toLowerCase().includes(q) || d.department.toLowerCase().includes(q) || d.zone.toLowerCase().includes(q));
    }
    if (statusFilter !== "all") items = items.filter(d => d.status === statusFilter);
    return items;
  }, [deployments, query, statusFilter]);

  const stats = useMemo(() => ({
    active: deployments.filter(d => d.status === "active").length,
    break: deployments.filter(d => d.status === "on_break").length,
    completed: deployments.filter(d => d.status === "completed").length,
  }), [deployments]);

  // Open create modal - load staff & zones
  const openCreate = async () => {
    setShowCreate(true);
    setCreating(false);
    setForm({ staff_id: "", zone_id: "", status: "active" });
    if (!venueId || !orgId) return;
    const [staffRes, zonesRes] = await Promise.all([
      (supabase as any).from("staff_profiles").select("id, full_name, department, job_title").eq("org_id", orgId),
      (supabase as any).from("venue_zones").select("id, name").eq("venue_id", venueId),
    ]);
    setStaffList(staffRes.data || []);
    setZones(zonesRes.data || []);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.staff_id || !form.zone_id || !venueId) return;
    try {
      setCreating(true);
      const { error: insertError } = await (supabase as any).from("staff_deployments").insert({
        venue_id: venueId,
        staff_id: form.staff_id,
        zone_id: form.zone_id,
        status: form.status,
        started_at: new Date().toISOString(),
      });
      if (insertError) throw insertError;
      setShowCreate(false);
      loadDeployments();
    } catch (err: any) {
      setError(err?.message || "Failed to create deployment");
    } finally {
      setCreating(false);
    }
  };

  const handleEnd = async (id: string) => {
    try {
      await (supabase as any).from("staff_deployments").update({ status: "completed" }).eq("id", id);
      loadDeployments();
    } catch { setError("Failed to update deployment"); }
  };

  return (
    <section className="workspace">
      <CommandHeader
        title="Live Deployment"
        subtitle="STAFF · REAL-TIME ASSIGNMENTS"
        query={query}
        onQueryChange={setQuery}
        actions={
          <button onClick={openCreate}
            className="px-3 py-1.5 text-xs font-semibold rounded bg-emerald-500 text-black hover:bg-emerald-400">
            + Create Deployment
          </button>
        }
      />

      <div style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "20px" }}>
        {error && !loading && <div className="p-3 bg-red-500/20 border border-red-500/50 rounded text-red-300 text-sm">{error}</div>}

        {loading ? <PageSkeleton lines={5} /> : deployments.length === 0 ? (
          <PageEmpty message="No live deployments for ORA. Deploy staff to zones and floor areas." actionLabel="Create Deployment" action={openCreate} />
        ) : (
          <>
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: "Live Now", value: stats.active, color: "#57c98a" },
                { label: "On Break", value: stats.break, color: "#f59e0b" },
                { label: "Completed", value: stats.completed, color: "#6b7280" },
              ].map(s => (
                <div key={s.label} className="bg-[#1a1a1a] border border-[#333] rounded-lg p-4">
                  <p className="text-[11px] uppercase tracking-wider text-zinc-500">{s.label}</p>
                  <p className="text-2xl font-bold mt-1" style={{ color: s.color }}>{s.value}</p>
                </div>
              ))}
            </div>

            <div className="flex gap-2 flex-wrap">
              {["all", "active", "on_break", "completed"].map(s => (
                <button key={s} onClick={() => setStatusFilter(s)}
                  className={`px-3 py-1.5 rounded text-xs font-medium ${statusFilter === s ? "bg-zinc-700 text-white" : "bg-[#222] text-zinc-400 hover:bg-[#2a2a2a]"}`}>
                  {s === "all" ? "All" : s.replace("_", " ").replace(/\b\w/g, c => c.toUpperCase())} ({s === "all" ? deployments.length : deployments.filter(d => d.status === s).length})
                </button>
              ))}
            </div>

            <div className="bg-[#1a1a1a] border border-[#333] rounded-lg overflow-hidden">
              <div className="grid grid-cols-[1.5fr_1fr_1fr_1fr_0.8fr_0.5fr] gap-2 px-4 py-3 text-[10px] uppercase tracking-wider text-zinc-500 border-b border-[#333]">
                <span>Staff Member</span><span>Department</span><span>Zone</span><span>Status</span><span>Started</span><span></span>
              </div>
              <div className="divide-y divide-[#333]">
                {filtered.map(d => (
                  <div key={d.id} className="grid grid-cols-[1.5fr_1fr_1fr_1fr_0.8fr_0.5fr] gap-2 px-4 py-3 text-sm hover:bg-white/[.02] items-center">
                    <div>
                      <p className="text-zinc-200 font-medium">{d.staff_name}</p>
                      <p className="text-zinc-500 text-xs">{d.role}</p>
                    </div>
                    <span className="text-zinc-400 text-xs">{d.department}</span>
                    <span className="text-zinc-400 text-xs">{d.zone}</span>
                    <span>
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        d.status === "active" ? "bg-emerald-500/20 text-emerald-400" :
                        d.status === "on_break" ? "bg-amber-500/20 text-amber-400" :
                        "bg-zinc-500/20 text-zinc-400"}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${
                          d.status === "active" ? "bg-emerald-400" :
                          d.status === "on_break" ? "bg-amber-400" : "bg-zinc-400"}`} />
                        {d.status.replace("_", " ")}
                      </span>
                    </span>
                    <span className="text-zinc-600 text-xs">
                      {new Date(d.started_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    {d.status === "active" && (
                      <button onClick={() => handleEnd(d.id)} className="text-zinc-600 hover:text-red-400 text-xs">End</button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <p className="text-xs text-zinc-600">
              Showing {filtered.length} of {deployments.length} deployment{deployments.length !== 1 ? "s" : ""}
              {query ? ` matching "${query}"` : ""}
            </p>
          </>
        )}
      </div>

      {/* Create Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-[#1a1a1a] rounded-lg shadow-xl border border-[#333] p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold text-white">New Deployment</h2>
              <button onClick={() => setShowCreate(false)} className="text-zinc-400 hover:text-white">✕</button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Staff Member *</label>
                <select value={form.staff_id} onChange={e => setForm({...form, staff_id: e.target.value})}
                  className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm" required>
                  <option value="">Select staff...</option>
                  {staffList.map((s: any) => (
                    <option key={s.id} value={s.id}>{s.full_name} — {s.department || s.job_title}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Zone *</label>
                <select value={form.zone_id} onChange={e => setForm({...form, zone_id: e.target.value})}
                  className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm" required>
                  <option value="">Select zone...</option>
                  {zones.map((z: any) => <option key={z.id} value={z.id}>{z.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Status</label>
                <select value={form.status} onChange={e => setForm({...form, status: e.target.value})}
                  className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm">
                  <option value="active">Active</option>
                  <option value="on_break">On Break</option>
                </select>
              </div>
              <div className="flex gap-3 justify-end pt-4 border-t border-[#333]">
                <button type="button" onClick={() => setShowCreate(false)}
                  className="px-4 py-2 text-sm text-zinc-300 hover:text-white">Cancel</button>
                <button type="submit" disabled={creating}
                  className="px-4 py-2 text-sm rounded bg-emerald-500 text-black font-medium hover:bg-emerald-400 disabled:opacity-50">
                  {creating ? "Creating..." : "Deploy"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}