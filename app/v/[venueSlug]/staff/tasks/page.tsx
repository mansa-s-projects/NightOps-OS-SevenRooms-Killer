"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useParams } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { PageSkeleton, PageError, PageEmpty } from "@/components/layout/PageStates";

interface StaffTask {
  id: string;
  title: string;
  description: string;
  assigned_to: string;
  staff_name?: string;
  priority: string;
  status: string;
  due_at: string;
  completed_at: string | null;
}

export default function TasksPage() {
  const params = useParams();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";
  const [tasks, setTasks] = useState<StaffTask[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [venueId, setVenueId] = useState<string | null>(null);
  const [orgId, setOrgId] = useState<string | null>(null);

  // Modal state
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", assigned_to: "", priority: "medium", due_at: "" });

  useEffect(() => {
      let cancelled = false;
      const timer = setTimeout(() => { if (!cancelled) { setError("Venue lookup timed out"); setLoading(false); } }, 15000);
      (async () => {
        try {
          let venueRow: any = null;
          try { const r = await (supabase as any).from("venues").select("id, organization_id").eq("slug", venueSlug).maybeSingle(); venueRow = r.data; } catch {}
          if (!venueRow) { try { const r = await fetch(`/api/venues?slug=${encodeURIComponent(venueSlug)}`); if (r.ok) { const j = await r.json(); venueRow = j.venues?.[0]; } } catch {} }
          if (!cancelled && venueRow) { setVenueId(venueRow.id); setOrgId(venueRow.organization_id); }
          else if (!cancelled) { setError("Venue not found"); setLoading(false); }
        } catch { if (!cancelled) { setError("Failed to load venue"); setLoading(false); } }
        finally { clearTimeout(timer); }
      })();
      return () => { cancelled = true; clearTimeout(timer); };
    }, [venueSlug, supabase]);

  useEffect(() => { if (orgId) {
    (async () => {
      const { data } = await (supabase as any).from("staff_profiles").select("id, full_name, department").eq("organization_id", orgId);
      setStaff(data || []);
    })();
  }}, [orgId, supabase]);

  const loadTasks = useCallback(async () => {
    if (!venueId || !orgId) return;
    try {
      setLoading(true); setError("");
      const { data, error: dbError } = await (supabase as any)
        .from("staff_tasks").select("*").eq("organization_id", orgId).eq("venue_id", venueId).order("created_at", { ascending: false });
      if (dbError) throw dbError;
      // Enrich with staff names
      const enriched = (data || []).map((t: any) => ({
        ...t,
        staff_name: staff.find((s: any) => s.id === t.assigned_to)?.full_name || "Unassigned",
      }));
      setTasks(enriched);
    } catch (err: any) {
      if (err?.code === "42P01") { setTasks([]); }
      else { console.error(err); setError("Failed to load tasks"); }
    } finally { setLoading(false); }
  }, [venueId, orgId, supabase, staff]);

  useEffect(() => { if (venueId && orgId && staff.length > 0) loadTasks(); }, [venueId, orgId, loadTasks, staff.length]);

  useEffect(() => {
    const timer = setTimeout(() => { if (loading) { setLoading(false); setError("Request timed out"); } }, 10000);
    return () => clearTimeout(timer);
  }, [loading]);

  const filtered = useMemo(() => {
    let items = tasks;
    if (query) { const q = query.toLowerCase(); items = items.filter(t => t.title.toLowerCase().includes(q) || (t.staff_name || "").toLowerCase().includes(q)); }
    if (statusFilter !== "all") items = items.filter(t => t.status === statusFilter);
    return items;
  }, [tasks, query, statusFilter]);

  const openCreate = () => { setShowCreate(true); setForm({ title: "", description: "", assigned_to: "", priority: "medium", due_at: "" }); };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title || !venueId || !orgId) return;
    try {
      setCreating(true);
      await (supabase as any).from("staff_tasks").insert({
        org_id: orgId, venue_id: venueId, title: form.title,
        description: form.description, assigned_to: form.assigned_to || null,
        priority: form.priority, status: "pending",
        due_at: form.due_at || null,
      });
      setShowCreate(false);
      loadTasks();
    } catch (err: any) { setError(err?.message || "Failed to create task"); }
    finally { setCreating(false); }
  };

  const handleStatus = async (id: string, status: string) => {
    await (supabase as any).from("staff_tasks").update({ status, completed_at: status === "completed" ? new Date().toISOString() : null }).eq("id", id);
    loadTasks();
  };

  return (
    <section className="workspace">
      <CommandHeader title="Tasks & Checklists" subtitle="STAFF · DAILY OPERATIONS" query={query} onQueryChange={setQuery}
        actions={<button onClick={openCreate} className="px-3 py-1.5 text-xs font-semibold rounded bg-[#d4a94d] text-black hover:bg-[#e0b85e]">+ New Task</button>} />
      <div style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "20px" }}>
        {error && !loading && <div className="p-3 bg-red-500/20 border border-red-500/50 rounded text-red-300 text-sm">{error}</div>}
        {loading ? <PageSkeleton lines={5} /> : tasks.length === 0 ? (
          <PageEmpty message="No tasks or checklists for ORA. Create opening, closing, and side-work checklists." actionLabel="Create Task" action={openCreate} />
        ) : (
          <>
            <div className="flex gap-2 flex-wrap">
              {["all", "pending", "in_progress", "completed", "escalated"].map(s => (
                <button key={s} onClick={() => setStatusFilter(s)}
                  className={`px-3 py-1.5 rounded text-xs font-medium ${statusFilter === s ? "bg-zinc-700 text-white" : "bg-[#222] text-zinc-400 hover:bg-[#2a2a2a]"}`}>
                  {s === "all" ? "All" : s.replace("_", " ").replace(/\b\w/g, c => c.toUpperCase())} ({s === "all" ? tasks.length : tasks.filter(t => t.status === s).length})
                </button>
              ))}
            </div>
            <div className="flex flex-col gap-2">
              {filtered.map(t => (
                <div key={t.id} className="bg-[#1a1a1a] border border-[#333] rounded-lg p-4 flex items-center gap-4">
                  <input type="checkbox" checked={t.status === "completed"} onChange={() => handleStatus(t.id, t.status === "completed" ? "pending" : "completed")}
                    className="accent-[#d4a94d] w-4 h-4" />
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-medium ${t.status === "completed" ? "text-zinc-600 line-through" : "text-zinc-200"}`}>{t.title}</p>
                    {t.description && <p className="text-xs text-zinc-500 mt-0.5 truncate">{t.description}</p>}
                    <div className="flex gap-3 mt-1">
                      <span className="text-[10px] text-zinc-600">{t.staff_name || "Unassigned"}</span>
                      {t.due_at && <span className="text-[10px] text-zinc-600">Due: {new Date(t.due_at).toLocaleDateString()}</span>}
                    </div>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                    t.priority === "high" ? "bg-red-500/20 text-red-400" :
                    t.priority === "medium" ? "bg-amber-500/20 text-amber-400" :
                    "bg-zinc-500/20 text-zinc-400"}`}>{t.priority}</span>
                </div>
              ))}
            </div>
            <p className="text-xs text-zinc-600">{filtered.length} of {tasks.length} task{tasks.length !== 1 ? "s" : ""}</p>
          </>
        )}
      </div>
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-[#1a1a1a] rounded-lg shadow-xl border border-[#333] p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold text-white">New Task</h2>
              <button onClick={() => setShowCreate(false)} className="text-zinc-400 hover:text-white">✕</button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Title *</label>
                <input type="text" value={form.title} onChange={e => setForm({...form, title: e.target.value})}
                  className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm" required />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Description</label>
                <textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})}
                  className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm" rows={3} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Assign To</label>
                  <select value={form.assigned_to} onChange={e => setForm({...form, assigned_to: e.target.value})}
                    className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm">
                    <option value="">Unassigned</option>
                    {staff.map((s: any) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Priority</label>
                  <select value={form.priority} onChange={e => setForm({...form, priority: e.target.value})}
                    className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm">
                    <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
                  </select>
                </div>
              </div>
              <div className="flex gap-3 justify-end pt-4 border-t border-[#333]">
                <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 text-sm text-zinc-300 hover:text-white">Cancel</button>
                <button type="submit" disabled={creating} className="px-4 py-2 text-sm rounded bg-[#d4a94d] text-black font-medium hover:bg-[#e0b85e] disabled:opacity-50">
                  {creating ? "Creating..." : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}