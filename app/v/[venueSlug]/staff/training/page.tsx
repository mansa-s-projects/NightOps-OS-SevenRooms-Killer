"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useParams } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { CommandHeader } from "@/components/layout/CommandHeader";

// ─── Types ───────────────────────────────────────────────────

interface TrainingCourse {
  id: string;
  org_id: string;
  name: string;
  description?: string;
  duration_days?: number;
  material_url?: string;
  status?: string;
  created_at?: string;
}

interface TrainingAssignment {
  id: string;
  org_id: string;
  course_id: string;
  staff_id: string;
  status: string;
  due_date?: string;
  assigned_at?: string;
  completed_at?: string;
}

interface StaffProfile {
  id: string;
  full_name: string;
  department?: string;
}

// ─── Helpers ─────────────────────────────────────────────────

function getStatusBadge(status: string) {
  const map: Record<string, string> = {
    active: "badge-green",
    inactive: "badge-gray",
    draft: "badge-amber",
    archived: "badge-red",
  };
  return map[status] || "badge-gray";
}

function getProgressBadge(rate: number) {
  if (rate >= 80) return "badge-green";
  if (rate >= 40) return "badge-amber";
  return "badge-red";
}

// ─── Skeleton ────────────────────────────────────────────────

function TrainingSkeleton() {
  return (
    <section className="workspace page-scroll">
      <CommandHeader title="Training" subtitle="STAFF · COURSES & DEVELOPMENT" />
      <div className="card" style={{ padding: "40px", display: "flex", flexDirection: "column", gap: "24px" }}>
        {/* metric card skeletons */}
        <div className="grid grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="metric-card" style={{ padding: "20px" }}>
              <div className="skeleton-line" style={{ width: "60%", height: "12px", marginBottom: "8px" }} />
              <div className="skeleton-block" style={{ width: "40%", height: "28px" }} />
            </div>
          ))}
        </div>
        {/* table skeleton */}
        <div className="data-table-wrap">
          <div className="flex gap-4 mb-4">
            <div className="skeleton-line" style={{ width: "120px", height: "32px" }} />
            <div className="skeleton-line" style={{ width: "120px", height: "32px" }} />
          </div>
          <div className="data-table">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex gap-4 p-3 border-b border-zinc-800">
                <div className="skeleton-block" style={{ flex: 2, height: "16px" }} />
                <div className="skeleton-block" style={{ flex: 1, height: "16px" }} />
                <div className="skeleton-block" style={{ flex: 1, height: "16px" }} />
                <div className="skeleton-block" style={{ flex: 1, height: "16px" }} />
                <div className="skeleton-block" style={{ flex: 1, height: "16px" }} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Error State ─────────────────────────────────────────────

function TrainingError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <section className="workspace page-scroll">
      <CommandHeader title="Training" subtitle="STAFF · COURSES & DEVELOPMENT" />
      <div className="card" style={{ padding: "60px", display: "flex", flexDirection: "column", alignItems: "center", gap: "16px" }}>
        <div className="error-state">
          <div className="error-state-message">{message}</div>
          <button className="btn btn-primary" onClick={onRetry}>
            Retry
          </button>
        </div>
      </div>
    </section>
  );
}

// ─── Empty State ─────────────────────────────────────────────

function TrainingEmpty({ onCreate }: { onCreate: () => void }) {
  return (
    <section className="workspace page-scroll">
      <CommandHeader title="Training" subtitle="STAFF · COURSES & DEVELOPMENT" />
      <div className="card" style={{ padding: "80px", display: "flex", flexDirection: "column", alignItems: "center" }}>
        <div className="empty-state">
          <div className="empty-state-icon">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.4 }}>
              <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
              <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
              <line x1="8" y1="7" x2="16" y2="7" />
              <line x1="8" y1="11" x2="14" y2="11" />
              <line x1="8" y1="15" x2="12" y2="15" />
            </svg>
          </div>
          <div className="empty-state-title">No training courses</div>
          <div className="empty-state-desc">
            Create your first training module to start staff onboarding and development.
          </div>
          <div className="empty-state-actions">
            <button className="btn btn-primary" onClick={onCreate}>
              Create Training
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Main Component ──────────────────────────────────────────

export default function TrainingPage() {
  const params = useParams();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";

  // ── Data State ─────────────────────────────────────────────

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [courses, setCourses] = useState<TrainingCourse[]>([]);
  const [assignments, setAssignments] = useState<TrainingAssignment[]>([]);
  const [staff, setStaff] = useState<StaffProfile[]>([]);
  const [orgId, setOrgId] = useState<string | null>(null);

  // ── UI State ───────────────────────────────────────────────

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [tab, setTab] = useState<"courses" | "staff">("courses");

  // ── Create Form ────────────────────────────────────────────

  const [createForm, setCreateForm] = useState({
    name: "",
    description: "",
    duration_days: 5,
    material_url: "",
  });

  // ── Assign Form ────────────────────────────────────────────

  const [assignForm, setAssignForm] = useState({
    course_id: "",
    staff_id: "",
    due_date: "",
  });

  // ── Reset Forms ────────────────────────────────────────────

  const resetCreateForm = () =>
    setCreateForm({ name: "", description: "", duration_days: 5, material_url: "" });

  const resetAssignForm = () =>
    setAssignForm({ course_id: "", staff_id: "", due_date: "" });

  // ── Data Fetching ──────────────────────────────────────────

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);

    try {
      const { data: venue } = await (supabase as any)
        .from("venues")
        .select("id, organization_id")
        .eq("slug", venueSlug)
        .single();

      if (!venue) {
        setError("Venue not found");
        setLoading(false);
        clearTimeout(timeout);
        return;
      }

      setOrgId(venue.organization_id);

      const [courseRes, assignRes, staffRes] = await Promise.all([
        (supabase as any)
          .from("training_courses")
          .select("*")
          .eq("org_id", venue.organization_id)
          .order("created_at", { ascending: false }),
        (supabase as any)
          .from("training_assignments")
          .select("*")
          .eq("org_id", venue.organization_id),
        (supabase as any)
          .from("staff_profiles")
          .select("id, full_name, department")
          .eq("org_id", venue.organization_id)
          .order("full_name", { ascending: true }),
      ]);

      setCourses(courseRes.data || []);
      setAssignments(assignRes.data || []);
      setStaff(staffRes.data || []);
    } catch (e: any) {
      if (e?.name === "AbortError") {
        setError("Request timed out. Please try again.");
      } else {
        setError("Failed to load training data");
      }
    } finally {
      clearTimeout(timeout);
      setLoading(false);
    }
  }, [venueSlug, supabase]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // ── Derived Stats ──────────────────────────────────────────

  const stats = useMemo(() => {
    const total = courses.length;
    const enrolled = assignments.filter(
      (a) => a.status === "enrolled" || a.status === "in_progress"
    ).length;
    const completed = assignments.filter((a) => a.status === "completed").length;
    const completionRate = total > 0 && assignments.length > 0
      ? Math.round((completed / (enrolled + completed || 1)) * 100)
      : 0;
    return { courses: total, enrolled, completed, completionRate };
  }, [courses, assignments]);

  const courseStats = useMemo(() => {
    return courses.map((c) => {
      const courseAssignments = assignments.filter((a) => a.course_id === c.id);
      const enrolled = courseAssignments.filter(
        (a) => a.status === "enrolled" || a.status === "in_progress"
      ).length;
      const completed = courseAssignments.filter((a) => a.status === "completed").length;
      const totalStaff = courseAssignments.length;
      const completionRate = totalStaff > 0
        ? Math.round((completed / totalStaff) * 100)
        : 0;
      return { ...c, enrolled, completed, totalStaff, completionRate };
    });
  }, [courses, assignments]);

  const staffProgress = useMemo(() => {
    return staff.map((s) => {
      const staffAssignments = assignments.filter((a) => a.staff_id === s.id);
      const enrolled = staffAssignments.filter(
        (a) => a.status === "enrolled" || a.status === "in_progress"
      ).length;
      const completed = staffAssignments.filter((a) => a.status === "completed").length;
      const total = staffAssignments.length;
      const completionRate = total > 0
        ? Math.round((completed / total) * 100)
        : 0;
      return { ...s, enrolled, completed, total, completionRate };
    });
  }, [staff, assignments]);

  // ── Create Training ────────────────────────────────────────

  const handleCreate = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!orgId || !createForm.name.trim()) return;

      setSubmitting(true);
      try {
        const { error: err } = await (supabase as any)
          .from("training_courses")
          .insert({
            org_id: orgId,
            name: createForm.name.trim(),
            description: createForm.description.trim() || null,
            duration_days: createForm.duration_days || null,
            material_url: createForm.material_url.trim() || null,
            status: "active",
          });

        if (err) {
          setError(err.message);
        } else {
          setCreateModalOpen(false);
          resetCreateForm();
          loadData();
        }
      } catch {
        setError("Failed to create training course");
      } finally {
        setSubmitting(false);
      }
    },
    [orgId, createForm, supabase, loadData]
  );

  // ── Assign Training ────────────────────────────────────────

  const handleAssign = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!orgId || !assignForm.course_id || !assignForm.staff_id) return;

      setSubmitting(true);
      try {
        const { error: err } = await (supabase as any)
          .from("training_assignments")
          .insert({
            org_id: orgId,
            course_id: assignForm.course_id,
            staff_id: assignForm.staff_id,
            status: "enrolled",
            due_date: assignForm.due_date || null,
          });

        if (err) {
          setError(err.message);
        } else {
          setAssignModalOpen(false);
          resetAssignForm();
          loadData();
        }
      } catch {
        setError("Failed to assign training");
      } finally {
        setSubmitting(false);
      }
    },
    [orgId, assignForm, supabase, loadData]
  );

  // ── Open Assign for a specific course ──────────────────────

  const openAssignForCourse = (courseId: string) => {
    setSelectedCourseId(courseId);
    setAssignForm({ ...assignForm, course_id: courseId });
    setAssignModalOpen(true);
  };

  // ── Loading / Error / Empty ────────────────────────────────

  if (loading) return <TrainingSkeleton />;
  if (error) return <TrainingError message={error} onRetry={loadData} />;
  if (courses.length === 0) {
    return (
      <>
        <TrainingEmpty onCreate={() => setCreateModalOpen(true)} />
        <CreateTrainingModal
          open={createModalOpen}
          submitting={submitting}
          form={createForm}
          onChange={setCreateForm}
          onClose={() => { setCreateModalOpen(false); resetCreateForm(); }}
          onSubmit={handleCreate}
        />
      </>
    );
  }

  // ── Render ─────────────────────────────────────────────────

  return (
    <>
      <section className="workspace page-scroll">
        <CommandHeader
          title="Training"
          subtitle="STAFF · COURSES & DEVELOPMENT"
          onQuickActionClick={() => {
            setSelectedCourseId(null);
            resetAssignForm();
            setAssignModalOpen(true);
          }}
        />

        <div style={{ padding: "40px", display: "flex", flexDirection: "column", gap: "24px" }}>
          {/* ── Summary Cards ──────────────────────────────── */}
          <div className="grid grid-cols-4 gap-4">
            <div className="metric-card">
              <div className="metric-card-label">Courses</div>
              <div className="metric-card-value">{stats.courses}</div>
            </div>
            <div className="metric-card">
              <div className="metric-card-label">Enrolled</div>
              <div className="metric-card-value">{stats.enrolled}</div>
            </div>
            <div className="metric-card">
              <div className="metric-card-label">Completed</div>
              <div className="metric-card-value">{stats.completed}</div>
            </div>
            <div className="metric-card">
              <div className="metric-card-label">Completion Rate</div>
              <div className="metric-card-value">{stats.completionRate}%</div>
            </div>
          </div>

          {/* ── Tab Bar ────────────────────────────────────── */}
          <div className="flex items-center justify-between">
            <div className="tab-bar">
              <button
                className={`tab-item ${tab === "courses" ? "active" : ""}`}
                onClick={() => setTab("courses")}
              >
                Courses
              </button>
              <button
                className={`tab-item ${tab === "staff" ? "active" : ""}`}
                onClick={() => setTab("staff")}
              >
                Staff Progress
              </button>
            </div>
            <div className="flex gap-2">
              <button
                className="btn btn-primary btn-sm"
                onClick={() => { setCreateModalOpen(true); resetCreateForm(); }}
              >
                + Create Training
              </button>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => { resetAssignForm(); setAssignModalOpen(true); }}
              >
                + Assign
              </button>
            </div>
          </div>

          {/* ── Courses Tab ────────────────────────────────── */}
          {tab === "courses" && (
            <div className="data-table-wrap">
              <div className="data-table">
                <div className="flex items-center gap-4 px-4 py-3 text-[10px] uppercase tracking-wider text-zinc-500 border-b border-zinc-800">
                  <div style={{ flex: "2" }}>Course</div>
                  <div style={{ flex: "1" }} className="text-center">Duration</div>
                  <div style={{ flex: "1" }} className="text-center">Enrolled</div>
                  <div style={{ flex: "1" }} className="text-center">Completed</div>
                  <div style={{ flex: "1" }} className="text-center">Status</div>
                  <div style={{ flex: "1" }} className="text-right">Actions</div>
                </div>
                {courseStats.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center gap-4 px-4 py-3 text-sm border-b border-zinc-800/50 hover:bg-white/[.02] transition-colors"
                  >
                    <div style={{ flex: "2" }}>
                      <div className="text-zinc-200 font-medium">{c.name}</div>
                      {c.description && (
                        <div className="text-zinc-500 text-xs truncate max-w-[300px]">
                          {c.description}
                        </div>
                      )}
                    </div>
                    <div style={{ flex: "1" }} className="text-center text-zinc-400 text-xs">
                      {c.duration_days ? `${c.duration_days} days` : "—"}
                    </div>
                    <div style={{ flex: "1" }} className="text-center text-zinc-300">
                      {c.enrolled}
                    </div>
                    <div style={{ flex: "1" }} className="text-center text-zinc-300">
                      {c.completed}
                    </div>
                    <div style={{ flex: "1" }} className="text-center">
                      <span className={`badge ${getStatusBadge(c.status || "active")} badge-dot`}>
                        {c.status || "active"}
                      </span>
                    </div>
                    <div style={{ flex: "1" }} className="text-right">
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => openAssignForCourse(c.id)}
                      >
                        Assign
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── Staff Progress Tab ─────────────────────────── */}
          {tab === "staff" && (
            <div className="data-table-wrap">
              <div className="data-table">
                <div className="flex items-center gap-4 px-4 py-3 text-[10px] uppercase tracking-wider text-zinc-500 border-b border-zinc-800">
                  <div style={{ flex: "2" }}>Staff</div>
                  <div style={{ flex: "1" }} className="text-center">Department</div>
                  <div style={{ flex: "1" }} className="text-center">Assigned</div>
                  <div style={{ flex: "1" }} className="text-center">Completed</div>
                  <div style={{ flex: "1" }} className="text-center">Progress</div>
                </div>
                {staffProgress.length === 0 ? (
                  <div className="px-4 py-8 text-center text-zinc-500 text-sm">
                    No staff assignments yet.
                  </div>
                ) : (
                  staffProgress.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center gap-4 px-4 py-3 text-sm border-b border-zinc-800/50 hover:bg-white/[.02] transition-colors"
                    >
                      <div style={{ flex: "2" }}>
                        <div className="text-zinc-200 font-medium">{s.full_name}</div>
                      </div>
                      <div style={{ flex: "1" }} className="text-center text-zinc-400 text-xs">
                        {s.department || "—"}
                      </div>
                      <div style={{ flex: "1" }} className="text-center text-zinc-300">
                        {s.total}
                      </div>
                      <div style={{ flex: "1" }} className="text-center text-zinc-300">
                        {s.completed}
                      </div>
                      <div style={{ flex: "1" }} className="text-center">
                        <span className={`badge ${getProgressBadge(s.completionRate)}`}>
                          {s.completionRate}%
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ── Create Training Modal ──────────────────────────── */}
      {createModalOpen && (
        <CreateTrainingModal
          open={createModalOpen}
          submitting={submitting}
          form={createForm}
          onChange={setCreateForm}
          onClose={() => { setCreateModalOpen(false); resetCreateForm(); }}
          onSubmit={handleCreate}
        />
      )}

      {/* ── Assign Training Modal ──────────────────────────── */}
      {assignModalOpen && (
        <AssignTrainingModal
          open={assignModalOpen}
          submitting={submitting}
          form={assignForm}
          courses={courses}
          staff={staff}
          selectedCourseId={selectedCourseId}
          onChange={setAssignForm}
          onClose={() => { setAssignModalOpen(false); resetAssignForm(); setSelectedCourseId(null); }}
          onSubmit={handleAssign}
        />
      )}
    </>
  );
}

// ─── Create Training Modal ────────────────────────────────────

function CreateTrainingModal({
  open,
  submitting,
  form,
  onChange,
  onClose,
  onSubmit,
}: {
  open: boolean;
  submitting: boolean;
  form: { name: string; description: string; duration_days: number; material_url: string };
  onChange: (f: typeof form) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}) {
  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="text-lg font-bold">Create Training</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={onSubmit}>
          <div className="modal-body" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div>
              <label className="form-label">Course Name *</label>
              <input
                className="form-input"
                type="text"
                placeholder="e.g., New Hire Onboarding"
                value={form.name}
                onChange={(e) => onChange({ ...form, name: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="form-label">Description</label>
              <textarea
                className="form-input"
                rows={3}
                placeholder="Brief description of the training course..."
                value={form.description}
                onChange={(e) => onChange({ ...form, description: e.target.value })}
              />
            </div>
            <div>
              <label className="form-label">Duration (days)</label>
              <input
                className="form-input"
                type="number"
                min={1}
                max={365}
                value={form.duration_days}
                onChange={(e) => onChange({ ...form, duration_days: parseInt(e.target.value) || 1 })}
              />
            </div>
            <div>
              <label className="form-label">Material URL</label>
              <input
                className="form-input"
                type="url"
                placeholder="https://..."
                value={form.material_url}
                onChange={(e) => onChange({ ...form, material_url: e.target.value })}
              />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting || !form.name.trim()}
            >
              {submitting ? "Creating..." : "Create"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Assign Training Modal ────────────────────────────────────

function AssignTrainingModal({
  open,
  submitting,
  form,
  courses,
  staff,
  selectedCourseId,
  onChange,
  onClose,
  onSubmit,
}: {
  open: boolean;
  submitting: boolean;
  form: { course_id: string; staff_id: string; due_date: string };
  courses: TrainingCourse[];
  staff: StaffProfile[];
  selectedCourseId: string | null;
  onChange: (f: typeof form) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}) {
  if (!open) return null;

  // Sync course_id when selectedCourseId is set from the table row
  const effectiveCourseId = selectedCourseId || form.course_id;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="text-lg font-bold">Assign Training</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={onSubmit}>
          <div className="modal-body" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div>
              <label className="form-label">Course *</label>
              <select
                className="form-select"
                value={effectiveCourseId}
                onChange={(e) => onChange({ ...form, course_id: e.target.value })}
                required
              >
                <option value="">Select a course...</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="form-label">Staff Member *</label>
              <select
                className="form-select"
                value={form.staff_id}
                onChange={(e) => onChange({ ...form, staff_id: e.target.value })}
                required
              >
                <option value="">Select staff...</option>
                {staff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.full_name}{s.department ? ` (${s.department})` : ""}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="form-label">Due Date</label>
              <input
                className="form-input"
                type="date"
                value={form.due_date}
                onChange={(e) => onChange({ ...form, due_date: e.target.value })}
              />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting || !form.course_id || !form.staff_id}
            >
              {submitting ? "Assigning..." : "Assign"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}