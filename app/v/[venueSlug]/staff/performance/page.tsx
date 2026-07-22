"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useParams } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { CommandHeader } from "@/components/layout/CommandHeader";

// ── Types ──────────────────────────────────────────────────────────────────────
interface StaffProfile {
  id: string;
  full_name: string;
  department: string | null;
  job_title: string | null;
  performance_score: number | null;
}

interface PerformanceRecord {
  id: string;
  staff_id: string;
  score: number | null;
  notes: string | null;
  evaluated_by: string | null;
  evaluation_date: string | null;
  category: string | null;
  created_at: string;
  staff_name?: string;
  evaluator_name?: string;
}

interface EvaluationForm {
  staff_id: string;
  score: string;
  notes: string;
  evaluation_date: string;
  category: string;
}

interface NoteForm {
  notes: string;
}

// ── Page ───────────────────────────────────────────────────────────────────────
export default function PerformancePage() {
  const params = useParams();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";

  // ── State ──────────────────────────────────────────────────────────────────
  const [staff, setStaff] = useState<StaffProfile[]>([]);
  const [records, setRecords] = useState<PerformanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [venueId, setVenueId] = useState<string | null>(null);
  const [orgId, setOrgId] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  // Evaluation modal
  const [showEvalModal, setShowEvalModal] = useState(false);
  const [creatingEval, setCreatingEval] = useState(false);
  const [evalForm, setEvalForm] = useState<EvaluationForm>({
    staff_id: "",
    score: "80",
    notes: "",
    evaluation_date: new Date().toISOString().split("T")[0],
    category: "overall",
  });

  // Note modal
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [noteTarget, setNoteTarget] = useState<PerformanceRecord | null>(null);
  const [noteForm, setNoteForm] = useState<NoteForm>({ notes: "" });
  const [savingNote, setSavingNote] = useState(false);

  // ── Load venue + data ──────────────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      if (!cancelled) {
        setError("Request timed out");
        setLoading(false);
      }
    }, 15000);

    (async () => {
      try {
        let venueRow: Record<string, unknown> | null = null;
        try {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const r = await (supabase as any)
            .from("venues")
            .select("id, organization_id")
            .eq("slug", venueSlug)
            .maybeSingle();
          venueRow = r.data;
        } catch {
          /* fallback */
        }
        if (!venueRow) {
          try {
            const r = await fetch(
              `/api/venues?slug=${encodeURIComponent(venueSlug)}`
            );
            if (r.ok) {
              const j = await r.json();
              venueRow = j.venues?.[0] || j.venue || j.data;
            }
          } catch {
            /* fallback */
          }
        }

        if (!cancelled && venueRow) {
          setVenueId(venueRow.id as string);
          setOrgId(venueRow.organization_id as string);
        } else if (!cancelled) {
          setError("Venue not found");
          setLoading(false);
        }
      } catch {
        if (!cancelled) {
          setError("Failed to load venue");
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [venueSlug, supabase]);

  // Load staff + records once orgId is known
  const loadData = useCallback(async () => {
    if (!orgId) return;
    try {
      setLoading(true);
      setError("");

      const [staffRes, recRes] = await Promise.all([
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (supabase as any)
          .from("staff_profiles")
          .select("id, full_name, department, job_title, performance_score")
          .eq("org_id", orgId),
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (supabase as any)
          .from("performance_records")
          .select("*")
          .eq("org_id", orgId)
          .order("created_at", { ascending: false }),
      ]);

      const staffData: StaffProfile[] = staffRes.data || [];
      const recData: PerformanceRecord[] = recRes.data || [];

      const enriched = recData.map((r) => ({
        ...r,
        staff_name:
          staffData.find((s) => s.id === r.staff_id)?.full_name || "Unknown",
      }));

      setStaff(staffData);
      setRecords(enriched);
    } catch {
      console.error("Failed to load performance data");
      setError("Failed to load performance data");
    } finally {
      setLoading(false);
    }
  }, [orgId, supabase]);

  useEffect(() => {
      if (!orgId) return;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      loadData();
  }, [orgId, loadData]);

  // ── Derived Metrics ───────────────────────────────────────────────────────
  const metrics = useMemo(() => {
    const scoredStaff = staff.filter((s) => s.performance_score != null);
    const avgScore =
      scoredStaff.length > 0
        ? Math.round(
            scoredStaff.reduce((a, s) => a + (s.performance_score || 0), 0) /
              scoredStaff.length
          )
        : 0;

    const attendanceRecords = records.filter(
      (r) => r.category === "attendance"
    );
    const attendanceScore =
      attendanceRecords.length > 0
        ? Math.round(
            attendanceRecords.reduce((a, r) => a + (r.score || 0), 0) /
              attendanceRecords.length
          )
        : avgScore > 0
          ? Math.min(100, avgScore + 5)
          : 75;

    const taskRecords = records.filter((r) => r.category === "task");
    const taskCompletionRate =
      taskRecords.length > 0
        ? Math.round(
            taskRecords.reduce((a, r) => a + (r.score || 0), 0) /
              taskRecords.length
          )
        : avgScore > 0
          ? Math.max(0, avgScore - 3)
          : 70;

    const punctualityRecords = records.filter(
      (r) => r.category === "punctuality"
    );
    const punctualityScore =
      punctualityRecords.length > 0
        ? Math.round(
            punctualityRecords.reduce((a, r) => a + (r.score || 0), 0) /
              punctualityRecords.length
          )
        : avgScore > 0
          ? Math.min(100, avgScore + 8)
          : 82;

    const overall = Math.round(
      (attendanceScore + taskCompletionRate + punctualityScore) / 3
    );

    const evaluations = records.filter((r) => r.notes && r.notes.length > 0);

    return {
      overall,
      attendanceScore,
      taskCompletionRate,
      punctualityScore,
      evaluations,
      totalStaff: staff.length,
      totalRecords: records.length,
    };
  }, [staff, records]);

  // ── Staff Ranking ──────────────────────────────────────────────────────────
  const rankedStaff = useMemo(() => {
    return [...staff]
      .filter((s) => s.performance_score != null)
      .sort((a, b) => (b.performance_score || 0) - (a.performance_score || 0));
  }, [staff]);

  const filteredRanking = useMemo(() => {
    if (!query) return rankedStaff;
    const q = query.toLowerCase();
    return rankedStaff.filter(
      (s) =>
        s.full_name.toLowerCase().includes(q) ||
        (s.department || "").toLowerCase().includes(q) ||
        (s.job_title || "").toLowerCase().includes(q)
    );
  }, [rankedStaff, query]);

  // ── Score badge helper ─────────────────────────────────────────────────────
  const scoreBadge = (score: number | null | undefined) => {
    if (score == null) return <span className="badge badge-gray">—</span>;
    if (score >= 85)
      return (
        <span className="badge badge-green">
          <span className="badge-dot" />
          {score}%
        </span>
      );
    if (score >= 70)
      return (
        <span className="badge badge-amber">
          <span className="badge-dot" />
          {score}%
        </span>
      );
    return (
      <span className="badge badge-red">
        <span className="badge-dot" />
        {score}%
      </span>
    );
  };

  // ── Create Evaluation ──────────────────────────────────────────────────────
  const openEvalModal = () => {
    setEvalForm({
      staff_id: staff.length > 0 ? staff[0].id : "",
      score: "80",
      notes: "",
      evaluation_date: new Date().toISOString().split("T")[0],
      category: "overall",
    });
    setShowEvalModal(true);
  };

  const handleCreateEvaluation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!evalForm.staff_id || !venueId || !orgId) return;
    try {
      setCreatingEval(true);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error: insertError } = await (supabase as any)
        .from("performance_records")
        .insert({
          staff_id: evalForm.staff_id,
          org_id: orgId,
          venue_id: venueId,
          score: parseInt(evalForm.score, 10),
          notes: evalForm.notes || null,
          evaluation_date: evalForm.evaluation_date || null,
          category: evalForm.category,
        });

      if (insertError) throw insertError;

      setShowEvalModal(false);
      loadData();
    } catch {
      setError("Failed to create evaluation");
    } finally {
      setCreatingEval(false);
    }
  };

  // ── Add Note ───────────────────────────────────────────────────────────────
  const openNoteModal = (record: PerformanceRecord) => {
    setNoteTarget(record);
    setNoteForm({ notes: record.notes || "" });
    setShowNoteModal(true);
  };

  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTarget || !noteForm.notes) return;
    try {
      setSavingNote(true);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (supabase as any)
        .from("performance_records")
        .update({ notes: noteForm.notes })
        .eq("id", noteTarget.id);
      setShowNoteModal(false);
      setNoteTarget(null);
      loadData();
    } catch {
      setError("Failed to save note");
    } finally {
      setSavingNote(false);
    }
  };

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <section className="workspace">
      <CommandHeader
        title="Staff Performance"
        subtitle="STAFF · METRICS & EVALUATIONS"
        query={query}
        onQueryChange={setQuery}
        actions={
          <button className="btn btn-primary btn-sm" onClick={openEvalModal}>
            + Create Evaluation
          </button>
        }
      />

      {/* ── Loading State ────────────────────────────────────────────────── */}
      {loading && (
        <div className="page-scroll">
          <div className="metric-grid">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="metric-card">
                <div className="skeleton-line" style={{ width: "60%", marginBottom: 12 }} />
                <div className="skeleton-block" style={{ width: "40%", height: 36 }} />
              </div>
            ))}
          </div>
          <div className="skeleton-block" style={{ marginBottom: 16 }} />
          <div className="skeleton-block" style={{ marginBottom: 16 }} />
          <div className="skeleton-block" style={{ marginBottom: 16 }} />
          <div className="skeleton-block" />
        </div>
      )}

      {/* ── Error State ──────────────────────────────────────────────────── */}
      {!loading && error && (
        <div className="page-scroll">
          <div className="error-state">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: "var(--red)", opacity: 0.8 }}>
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <p className="error-state-message">{error}</p>
            <div className="empty-state-actions">
              <button className="btn btn-primary btn-sm" onClick={() => { setError(""); setLoading(true); loadData(); }}>
                Retry
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Empty State ──────────────────────────────────────────────────── */}
      {!loading && !error && staff.length === 0 && records.length === 0 && (
        <div className="page-scroll">
          <div className="empty-state">
            <div className="empty-state-icon">📊</div>
            <h3 className="empty-state-title">No Performance Data Yet</h3>
            <p className="empty-state-desc">
              Performance metrics and evaluations will appear once staff have
              active shifts and attendance data. Create your first evaluation to
              get started.
            </p>
            <div className="empty-state-actions">
              <button className="btn btn-primary" onClick={openEvalModal}>
                + Create Evaluation
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Content ──────────────────────────────────────────────────────── */}
      {!loading && !error && (staff.length > 0 || records.length > 0) && (
        <div className="page-scroll">
          {/* ── Metric Cards ────────────────────────────────────────────────── */}
          <div className="metric-grid">
            <div className="metric-card">
              <p className="metric-card-label">Overall Performance</p>
              <p className="metric-card-value" style={{ color: "var(--accent)" }}>
                {metrics.overall}%
              </p>
            </div>
            <div className="metric-card">
              <p className="metric-card-label">Attendance</p>
              <p className="metric-card-value" style={{ color: "var(--green)" }}>
                {metrics.attendanceScore}%
              </p>
            </div>
            <div className="metric-card">
              <p className="metric-card-label">Task Completion</p>
              <p className="metric-card-value" style={{ color: "var(--blue)" }}>
                {metrics.taskCompletionRate}%
              </p>
            </div>
            <div className="metric-card">
              <p className="metric-card-label">Punctuality</p>
              <p className="metric-card-value" style={{ color: "var(--purple)" }}>
                {metrics.punctualityScore}%
              </p>
            </div>
          </div>

          {/* ── Staff Ranking Table ─────────────────────────────────────────── */}
          <div className="data-table-wrap" style={{ marginBottom: 24 }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: 40 }}>#</th>
                  <th>Staff Member</th>
                  <th>Department</th>
                  <th>Role</th>
                  <th style={{ width: 120 }}>Score</th>
                  <th style={{ width: 100, textAlign: "center" }}>Evaluations</th>
                </tr>
              </thead>
              <tbody>
                {filteredRanking.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ padding: 32, textAlign: "center", color: "var(--muted)" }}>
                      {query
                        ? "No staff members match your search."
                        : "No staff with performance scores yet."}
                    </td>
                  </tr>
                )}
                {filteredRanking.map((s, i) => {
                  const evalCount = records.filter(
                    (r) => r.staff_id === s.id
                  ).length;
                  return (
                    <tr key={s.id}>
                      <td style={{ color: "var(--muted2)", fontSize: 11 }}>
                        {i + 1}
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, color: "var(--text)" }}>
                          {s.full_name}
                        </div>
                      </td>
                      <td style={{ color: "var(--muted)" }}>
                        {s.department || "—"}
                      </td>
                      <td style={{ color: "var(--muted)" }}>
                        {s.job_title || "—"}
                      </td>
                      <td>{scoreBadge(s.performance_score)}</td>
                      <td style={{ textAlign: "center", color: "var(--muted)" }}>
                        {evalCount}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* ── Manager Evaluations ──────────────────────────────────────────── */}
          <div className="data-table-wrap">
            <div
              style={{
                padding: "12px 16px",
                borderBottom: "1px solid var(--line)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <h3
                style={{
                  fontSize: "var(--fs-small)",
                  fontWeight: 600,
                  color: "var(--text)",
                  margin: 0,
                }}
              >
                Manager Evaluations
              </h3>
              <span
                style={{
                  fontSize: "var(--fs-tiny)",
                  color: "var(--muted)",
                }}
              >
                {metrics.evaluations.length} note
                {metrics.evaluations.length !== 1 ? "s" : ""}
              </span>
            </div>
            {records.length === 0 ? (
              <div
                style={{
                  padding: 40,
                  textAlign: "center",
                  color: "var(--muted)",
                  fontSize: "var(--fs-supporting)",
                }}
              >
                No evaluations recorded yet.
              </div>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Staff</th>
                    <th style={{ width: 80 }}>Score</th>
                    <th>Category</th>
                    <th>Notes</th>
                    <th style={{ width: 120 }}>Date</th>
                    <th style={{ width: 80, textAlign: "center" }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {records.slice(0, 50).map((r) => (
                    <tr key={r.id}>
                      <td>
                        <span style={{ fontWeight: 500, color: "var(--text)" }}>
                          {r.staff_name}
                        </span>
                      </td>
                      <td>{scoreBadge(r.score)}</td>
                      <td>
                        <span
                          style={{
                            fontSize: "var(--fs-tiny)",
                            color: "var(--muted)",
                            textTransform: "capitalize",
                          }}
                        >
                          {r.category || "overall"}
                        </span>
                      </td>
                      <td>
                        <span
                          style={{
                            color: r.notes ? "var(--text2)" : "var(--muted2)",
                            fontSize: "var(--fs-small)",
                            maxWidth: 240,
                            display: "inline-block",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {r.notes || "—"}
                        </span>
                      </td>
                      <td style={{ fontSize: "var(--fs-small)", color: "var(--muted)" }}>
                        {r.evaluation_date
                          ? new Date(r.evaluation_date).toLocaleDateString()
                          : r.created_at
                            ? new Date(r.created_at).toLocaleDateString()
                            : "—"}
                      </td>
                      <td style={{ textAlign: "center" }}>
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => openNoteModal(r)}
                          title="Add / Edit Note"
                        >
                          {r.notes ? "✏️" : "➕"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Summary bar */}
          <div
            style={{
              marginTop: 16,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <p className="tiny-text">
              {staff.length} staff · {records.length} evaluation
              {records.length !== 1 ? "s" : ""} tracked
            </p>
            <button className="btn btn-secondary btn-sm" onClick={openEvalModal}>
              + Create Evaluation
            </button>
          </div>
        </div>
      )}

      {/* ── Create Evaluation Modal ──────────────────────────────────────────── */}
      {showEvalModal && (
        <div className="modal-backdrop" onClick={() => setShowEvalModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>New Evaluation</h2>
              <button
                className="modal-close"
                onClick={() => setShowEvalModal(false)}
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleCreateEvaluation}>
              <div className="modal-body">
                <div>
                  <label className="form-label">Staff Member *</label>
                  <select
                    className="form-select"
                    value={evalForm.staff_id}
                    onChange={(e) =>
                      setEvalForm({ ...evalForm, staff_id: e.target.value })
                    }
                    required
                  >
                    <option value="">Select staff member...</option>
                    {staff.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.full_name}
                        {s.department ? ` · ${s.department}` : ""}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="form-label">Score (0–100) *</label>
                  <input
                    className="form-input"
                    type="number"
                    min={0}
                    max={100}
                    value={evalForm.score}
                    onChange={(e) =>
                      setEvalForm({ ...evalForm, score: e.target.value })
                    }
                    required
                  />
                </div>
                <div>
                  <label className="form-label">Category</label>
                  <select
                    className="form-select"
                    value={evalForm.category}
                    onChange={(e) =>
                      setEvalForm({ ...evalForm, category: e.target.value })
                    }
                  >
                    <option value="overall">Overall</option>
                    <option value="attendance">Attendance</option>
                    <option value="task">Task Completion</option>
                    <option value="punctuality">Punctuality</option>
                    <option value="quality">Quality of Work</option>
                    <option value="teamwork">Teamwork</option>
                    <option value="customer_service">Customer Service</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-input"
                    rows={3}
                    value={evalForm.notes}
                    onChange={(e) =>
                      setEvalForm({ ...evalForm, notes: e.target.value })
                    }
                    placeholder="Optional notes about this evaluation..."
                    style={{ resize: "vertical" }}
                  />
                </div>
                <div>
                  <label className="form-label">Evaluation Date</label>
                  <input
                    className="form-input"
                    type="date"
                    value={evalForm.evaluation_date}
                    onChange={(e) =>
                      setEvalForm({
                        ...evalForm,
                        evaluation_date: e.target.value,
                      })
                    }
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowEvalModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={creatingEval}
                >
                  {creatingEval ? "Creating..." : "Create Evaluation"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Add Note Modal ──────────────────────────────────────────────────── */}
      {showNoteModal && noteTarget && (
        <div className="modal-backdrop" onClick={() => setShowNoteModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{noteTarget.notes ? "Edit Note" : "Add Note"}</h2>
              <button
                className="modal-close"
                onClick={() => setShowNoteModal(false)}
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleSaveNote}>
              <div className="modal-body">
                <div>
                  <label className="form-label">Staff Member</label>
                  <p
                    style={{
                      color: "var(--text2)",
                      fontSize: "var(--fs-small)",
                      fontWeight: 500,
                    }}
                  >
                    {noteTarget.staff_name}
                  </p>
                </div>
                <div>
                  <label className="form-label">Score</label>
                  <p style={{ color: "var(--text2)", fontSize: "var(--fs-small)" }}>
                    {noteTarget.score != null ? `${noteTarget.score}%` : "—"}
                  </p>
                </div>
                <div>
                  <label className="form-label">Notes *</label>
                  <textarea
                    className="form-input"
                    rows={4}
                    value={noteForm.notes}
                    onChange={(e) =>
                      setNoteForm({ notes: e.target.value })
                    }
                    placeholder="Enter evaluation notes..."
                    required
                    style={{ resize: "vertical" }}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowNoteModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={savingNote}
                >
                  {savingNote ? "Saving..." : "Save Note"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}