"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useParams } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { CommandHeader } from "@/components/layout/CommandHeader";

/* ─── Types ─────────────────────────────────────────── */
interface StaffTask {
  id: string;
  title: string;
  description: string;
  assigned_to: string | null;
  staff_name?: string;
  staff_department?: string;
  priority: string;
  status: string;
  due_at: string | null;
  completed_at: string | null;
  created_at: string;
  department?: string;
  shift?: string;
}

interface StaffProfile {
  id: string;
  full_name: string;
  department: string;
}

/* ─── Helpers ───────────────────────────────────────── */
function todayStr(): string { return new Date().toISOString().slice(0, 10); }

function isToday(iso: string | null): boolean {
  if (!iso) return false;
  return iso.slice(0, 10) === todayStr();
}

function isOverdue(due_at: string | null, status: string): boolean {
  if (!due_at || status === "completed") return false;
  return new Date(due_at) < new Date();
}

const PRIORITY_ORDER: Record<string, number> = { high: 0, medium: 1, low: 2 };
const PRIORITY_COLORS: Record<string, string> = { high: "red", medium: "amber", low: "gray" };

/* ─── Component ─────────────────────────────────────── */
export default function TasksPage() {
  const params = useParams();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";

  /* state */
  const [tasks, setTasks] = useState<StaffTask[]>([]);
  const [staff, setStaff] = useState<StaffProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [venueId, setVenueId] = useState<string | null>(null);
  const [orgId, setOrgId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"all" | "today" | "overdue" | "templates">("all");
  const [filterDept, setFilterDept] = useState("");
  const [filterAssignee, setFilterAssignee] = useState("");
  const [filterPriority, setFilterPriority] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  /* create modal */
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", assigned_to: "", priority: "medium", due_at: "", shift: "", department: "" });

  /* ── resolve venue ── */
  useEffect(() => {
    let cancelled = false;
    const timeout = setTimeout(() => {
      if (!cancelled) { setError("Venue lookup timed out"); setLoading(false); }
    }, 15000);

    (async () => {
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        let venueRow: any = null;
        try {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const r = await (supabase as any).from("venues").select("id, organization_id").eq("slug", venueSlug).maybeSingle();
          venueRow = r.data;
        } catch { /* api fallback */ }
        if (!venueRow) {
          try { const r = await fetch(`/api/venues?slug=${encodeURIComponent(venueSlug)}`); if (r.ok) { const j = await r.json(); venueRow = j.venues?.[0]; } }
          catch { /* swallow */ }
        }
        if (!cancelled && venueRow) { setVenueId(venueRow.id); setOrgId(venueRow.organization_id); }
        else if (!cancelled) { setError("Venue not found"); setLoading(false); }
      } catch { if (!cancelled) { setError("Failed to load venue"); setLoading(false); } }
      finally { clearTimeout(timeout); }
    })();

    return () => { cancelled = true; clearTimeout(timeout); };
  }, [venueSlug, supabase]);

  /* ── load staff & tasks after venue resolved ── */
  useEffect(() => {
    if (!venueId || !orgId) return;
    let cancelled = false;

    (async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data } = await (supabase as any).from("staff_profiles").select("id, full_name, department").eq("organization_id", orgId);
      const profiles = (data || []) as StaffProfile[];
      if (cancelled) return;
      setStaff(profiles);

      try {
        setLoading(true); setError("");
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { data: taskData, error: dbError } = await (supabase as any).from("staff_tasks").select("*").eq("organization_id", orgId).eq("venue_id", venueId).order("created_at", { ascending: false });
        if (cancelled) return;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        if (dbError) throw dbError as any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const enriched: StaffTask[] = (taskData || []).map((t: any) => {
          const s = profiles.find((p) => p.id === t.assigned_to);
          return { ...t, staff_name: s?.full_name || "Unassigned", staff_department: s?.department || "" };
        });
        setTasks(enriched);
      } catch (err) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        if ((err as any)?.code === "42P01") { setTasks([]); }
        else { console.error(err); setError("Failed to load tasks"); }
      } finally { if (!cancelled) setLoading(false); }
    })();

    return () => { cancelled = true; };
  }, [venueId, orgId, supabase]);

  /* ── refetch (used after create/toggle) ── */
  const loadTasks = useCallback(async () => {
    if (!venueId || !orgId) return;
    setLoading(true); setError("");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: profiles } = await (supabase as any).from("staff_profiles").select("id, full_name, department").eq("organization_id", orgId);
    const ppl = (profiles || []) as StaffProfile[];
    setStaff(ppl);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: taskData, error: dbError } = await (supabase as any).from("staff_tasks").select("*").eq("organization_id", orgId).eq("venue_id", venueId).order("created_at", { ascending: false });
    if (dbError) { console.error(dbError); setError("Failed to load tasks"); setLoading(false); return; }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const enriched: StaffTask[] = (taskData || []).map((t: any) => {
      const s = ppl.find((p) => p.id === t.assigned_to);
      return { ...t, staff_name: s?.full_name || "Unassigned", staff_department: s?.department || "" };
    });
    setTasks(enriched);
    setLoading(false);
  }, [venueId, orgId, supabase]);

  /* ── computed stats ── */
  const stats = useMemo(() => {
    const total = tasks.length;
    const overdue = tasks.filter((t) => isOverdue(t.due_at, t.status)).length;
    const completedToday = tasks.filter((t) => t.status === "completed" && isToday(t.completed_at)).length;
    const completedTotal = tasks.filter((t) => t.status === "completed").length;
    const completionRate = total > 0 ? Math.round((completedTotal / total) * 100) : 0;
    return { total, overdue, completedToday, completionRate };
  }, [tasks]);

  /* ── derived filter options ── */
  const departments = useMemo(() => {
    const deps = new Set(staff.map((s) => s.department).filter(Boolean));
    tasks.forEach((t) => { if (t.department) deps.add(t.department); if (t.staff_department) deps.add(t.staff_department); });
    return Array.from(deps).sort();
  }, [staff, tasks]);

  /* ── filtered & sorted tasks ── */
  const filteredTasks = useMemo(() => {
    let items = [...tasks];
    if (activeTab === "today") items = items.filter((t) => isToday(t.due_at));
    else if (activeTab === "overdue") items = items.filter((t) => isOverdue(t.due_at, t.status));
    else if (activeTab === "templates") items = items.filter((t) => t.department === "__template__");
    if (query) { const q = query.toLowerCase(); items = items.filter((t) => t.title.toLowerCase().includes(q) || (t.staff_name || "").toLowerCase().includes(q)); }
    if (filterDept) items = items.filter((t) => t.department === filterDept || t.staff_department === filterDept);
    if (filterAssignee === "unassigned") items = items.filter((t) => !t.assigned_to);
    else if (filterAssignee) items = items.filter((t) => t.assigned_to === filterAssignee);
    if (filterPriority) items = items.filter((t) => t.priority === filterPriority);
    if (filterStatus) items = items.filter((t) => t.status === filterStatus);
    items.sort((a, b) => {
      const pa = PRIORITY_ORDER[a.priority] ?? 99, pb = PRIORITY_ORDER[b.priority] ?? 99;
      if (pa !== pb) return pa - pb;
      if (a.due_at && b.due_at) return a.due_at.localeCompare(b.due_at);
      return a.due_at ? -1 : b.due_at ? 1 : 0;
    });
    return items;
  }, [tasks, activeTab, query, filterDept, filterAssignee, filterPriority, filterStatus]);

  /* ── open create modal ── */
  const openCreate = () => { setForm({ title: "", description: "", assigned_to: "", priority: "medium", due_at: "", shift: "", department: "" }); setShowCreate(true); };

  /* ── create task ── */
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title || !venueId || !orgId) return;
    try {
      setCreating(true);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (supabase as any).from("staff_tasks").insert({ organization_id: orgId, venue_id: venueId, title: form.title, description: form.description || null, assigned_to: form.assigned_to || null, priority: form.priority, status: "pending", due_at: form.due_at || null, shift: form.shift || null, department: form.department || null });
      setShowCreate(false);
      loadTasks();
    } catch (err) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      setError((err as any)?.message || "Failed to create task");
    } finally { setCreating(false); }
  };

  /* ── toggle status ── */
  const handleStatus = async (id: string, currentStatus: string) => {
    const newStatus = currentStatus === "completed" ? "pending" : "completed";
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase as any).from("staff_tasks").update({ status: newStatus, completed_at: newStatus === "completed" ? new Date().toISOString() : null }).eq("id", id);
    loadTasks();
  };

  /* ── badge helpers ── */
  const priorityBadge = (p: string) => (
    <span className={`badge badge-${PRIORITY_COLORS[p] || "gray"}`}>
      <span className="badge-dot" />{p}
    </span>
  );

  const statusBadge = (s: string) => {
    const map: Record<string, string> = { pending: "badge-amber", in_progress: "badge-blue", completed: "badge-green", escalated: "badge-red" };
    return <span className={`badge ${map[s] || "badge-gray"}`}>{s.replace("_", " ")}</span>;
  };

  /* ── tabs ── */
  const tabs = [
    { key: "all" as const, label: "All", count: tasks.length },
    { key: "today" as const, label: "Today", count: tasks.filter((t) => isToday(t.due_at)).length },
    { key: "overdue" as const, label: "Overdue", count: tasks.filter((t) => isOverdue(t.due_at, t.status)).length },
    { key: "templates" as const, label: "Templates", count: tasks.filter((t) => t.department === "__template__").length },
  ];

  /* ── render ── */
  return (
    <section className="workspace">
      <CommandHeader
        title="Tasks & Checklists"
        subtitle="STAFF · DAILY OPERATIONS"
        query={query}
        onQueryChange={setQuery}
        actions={<button onClick={openCreate} className="btn btn-primary btn-sm">+ New Task</button>}
      />

      <div className="page-scroll">
        {/* ── Metric cards ── */}
        <div className="metric-grid">
          <div className="metric-card">
            <div className="metric-card-label">Total Tasks</div>
            <div className="metric-card-value">{stats.total}</div>
          </div>
          <div className="metric-card">
            <div className="metric-card-label">Overdue</div>
            <div className="metric-card-value" style={{ color: "var(--red)" }}>{stats.overdue}</div>
          </div>
          <div className="metric-card">
            <div className="metric-card-label">Completed Today</div>
            <div className="metric-card-value" style={{ color: "var(--green)" }}>{stats.completedToday}</div>
          </div>
          <div className="metric-card">
            <div className="metric-card-label">Completion Rate</div>
            <div className="metric-card-value" style={{ color: "var(--blue)" }}>{stats.completionRate}%</div>
          </div>
        </div>

        {/* ── Error state ── */}
        {error && (
          <div className="error-state">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--red)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <p className="error-state-message">{error}</p>
            <button className="btn btn-secondary btn-sm" onClick={loadTasks}>Retry</button>
          </div>
        )}

        {/* ── Loading skeleton ── */}
        {loading && !error && (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <div className="skeleton-block" style={{ width: "100%" }} />
            <div className="skeleton-line" style={{ width: "40%" }} />
            <div className="skeleton-line" style={{ width: "60%" }} />
            <div className="skeleton-line" style={{ width: "50%" }} />
            <div className="skeleton-line" style={{ width: "70%" }} />
            <div className="skeleton-block" style={{ width: "100%" }} />
          </div>
        )}

        {/* ── Empty state (no tasks) ── */}
        {!loading && !error && tasks.length === 0 && (
          <div className="empty-state">
            <div className="empty-state-icon">📋</div>
            <h3 className="empty-state-title">No tasks created yet</h3>
            <p className="empty-state-desc">
              Create opening, closing, side-work checklists, and daily tasks for your staff to keep operations running smoothly.
            </p>
            <div className="empty-state-actions">
              <button className="btn btn-primary" onClick={openCreate}>Create Task</button>
            </div>
          </div>
        )}

        {/* ── Tab bar ── */}
        {!loading && !error && tasks.length > 0 && (
          <>
            <div className="tab-bar">
              {tabs.map((tab) => (
                <button key={tab.key} className={`tab-item${activeTab === tab.key ? " active" : ""}`} onClick={() => setActiveTab(tab.key)}>
                  {tab.label} <span style={{ opacity: 0.5, fontSize: "11px" }}>({tab.count})</span>
                </button>
              ))}
            </div>

            {/* ── Filter bar ── */}
            <div className="filter-bar">
              <select className="filter-chip" value={filterDept} onChange={(e) => setFilterDept(e.target.value)} style={{ appearance: "auto", cursor: "pointer" }}>
                <option value="">All Departments</option>
                {departments.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
              <select className="filter-chip" value={filterAssignee} onChange={(e) => setFilterAssignee(e.target.value)} style={{ appearance: "auto", cursor: "pointer" }}>
                <option value="">All Assignees</option>
                <option value="unassigned">Unassigned</option>
                {staff.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
              </select>
              <select className="filter-chip" value={filterPriority} onChange={(e) => setFilterPriority(e.target.value)} style={{ appearance: "auto", cursor: "pointer" }}>
                <option value="">All Priorities</option>
                <option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option>
              </select>
              <select className="filter-chip" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} style={{ appearance: "auto", cursor: "pointer" }}>
                <option value="">All Status</option>
                <option value="pending">Pending</option><option value="in_progress">In Progress</option><option value="completed">Completed</option><option value="escalated">Escalated</option>
              </select>
              {(filterDept || filterAssignee || filterPriority || filterStatus) && (
                <button className="btn btn-ghost btn-sm" onClick={() => { setFilterDept(""); setFilterAssignee(""); setFilterPriority(""); setFilterStatus(""); }}>Clear filters</button>
              )}
            </div>

            {/* ── Data table ── */}
            {filteredTasks.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">🔍</div>
                <h3 className="empty-state-title">No matching tasks</h3>
                <p className="empty-state-desc">Try adjusting your filters or search query.</p>
                <div className="empty-state-actions">
                  <button className="btn btn-secondary btn-sm" onClick={() => { setFilterDept(""); setFilterAssignee(""); setFilterPriority(""); setFilterStatus(""); setQuery(""); setActiveTab("all"); }}>Reset all filters</button>
                </div>
              </div>
            ) : (
              <div className="data-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th style={{ width: "36px" }}></th>
                      <th>Task</th>
                      <th>Assignee</th>
                      <th>Priority</th>
                      <th>Status</th>
                      <th>Due Date</th>
                      <th style={{ width: "60px" }}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTasks.map((t) => (
                      <tr key={t.id}>
                        <td>
                          <input
                            type="checkbox"
                            checked={t.status === "completed"}
                            onChange={() => handleStatus(t.id, t.status)}
                            style={{ accentColor: "var(--accent)", cursor: "pointer", width: "16px", height: "16px" }}
                          />
                        </td>
                        <td>
                          <div style={{ fontWeight: 600, fontSize: "13px", color: t.status === "completed" ? "var(--muted2)" : "var(--text)", textDecoration: t.status === "completed" ? "line-through" : "none" }}>
                            {t.title}
                          </div>
                          {t.description && <div style={{ fontSize: "11px", color: "var(--muted)", marginTop: "2px", maxWidth: "280px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.description}</div>}
                        </td>
                        <td><span style={{ fontSize: "12px", color: "var(--text2)" }}>{t.staff_name || "Unassigned"}</span></td>
                        <td>{priorityBadge(t.priority)}</td>
                        <td>{statusBadge(t.status)}</td>
                        <td>
                          <span style={{ fontSize: "12px", color: isOverdue(t.due_at, t.status) ? "var(--red)" : "var(--muted)", fontWeight: isOverdue(t.due_at, t.status) ? 600 : 400 }}>
                            {t.due_at ? new Date(t.due_at).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "—"}
                          </span>
                        </td>
                        <td>
                          {t.status !== "completed" && (
                            <button className="btn btn-ghost btn-sm" onClick={() => handleStatus(t.id, t.status)} title="Mark complete">✓</button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* ── Summary ── */}
            <p className="tiny-text" style={{ marginTop: "12px", textAlign: "right" }}>
              Showing {filteredTasks.length} of {tasks.length} task{tasks.length !== 1 ? "s" : ""}
            </p>
          </>
        )}
      </div>

      {/* ── Create Task Modal ── */}
      {showCreate && (
        <div className="modal-backdrop" onClick={() => setShowCreate(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>New Task</h2>
              <button className="modal-close" onClick={() => setShowCreate(false)}>✕</button>
            </div>

            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div>
                  <label className="form-label">Title *</label>
                  <input type="text" className="form-input" placeholder="e.g., Restock VIP bar" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
                </div>
                <div>
                  <label className="form-label">Description</label>
                  <textarea className="form-input" rows={3} placeholder="Details about this task…" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} style={{ resize: "vertical" }} />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                  <div>
                    <label className="form-label">Assign To</label>
                    <select className="form-select" value={form.assigned_to} onChange={(e) => setForm({ ...form, assigned_to: e.target.value })}>
                      <option value="">Unassigned</option>
                      {staff.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="form-label">Priority</label>
                    <select className="form-select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                      <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
                    </select>
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                  <div>
                    <label className="form-label">Due Date</label>
                    <input type="date" className="form-input" value={form.due_at ? form.due_at.slice(0, 10) : ""} onChange={(e) => setForm({ ...form, due_at: e.target.value })} />
                  </div>
                  <div>
                    <label className="form-label">Shift</label>
                    <select className="form-select" value={form.shift} onChange={(e) => setForm({ ...form, shift: e.target.value })}>
                      <option value="">No shift</option>
                      <option value="opening">Opening</option><option value="mid">Mid</option><option value="closing">Closing</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="form-label">Department</label>
                  <select className="form-select" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })}>
                    <option value="">No department</option>
                    {departments.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={creating}>{creating ? "Creating..." : "Create Task"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
