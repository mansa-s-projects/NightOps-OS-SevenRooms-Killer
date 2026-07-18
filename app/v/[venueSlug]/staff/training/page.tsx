"use client";

import { useState, useEffect, useMemo } from "react";
import { useParams } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { PageSkeleton, PageError, PageEmpty } from "@/components/layout/PageStates";

export default function TrainingPage() {
  const params = useParams();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [courses, setCourses] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [orgId, setOrgId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => { if (!cancelled) { setLoading(false); setError("Request timed out"); } }, 10000);
    (async () => {
      try {
        const { data: venue } = await (supabase as any).from("venues").select("id, organization_id").eq("slug", venueSlug).single();
        if (!cancelled && venue) {
          setOrgId(venue.organization_id);
          const [courseRes, assignRes, staffRes] = await Promise.all([
            (supabase as any).from("training_courses").select("*").eq("org_id", venue.organization_id),
            (supabase as any).from("training_assignments").select("*").eq("org_id", venue.organization_id),
            (supabase as any).from("staff_profiles").select("id, full_name, department").eq("org_id", venue.organization_id),
          ]);
          if (!cancelled) { setCourses(courseRes.data || []); setAssignments(assignRes.data || []); setStaff(staffRes.data || []); }
        }
      } catch (e) { if (!cancelled) setError("Failed to load training data"); }
      finally { if (!cancelled) setLoading(false); }
    })();
    return () => { cancelled = true; clearTimeout(timer); };
  }, [venueSlug, supabase]);

  const stats = useMemo(() => ({
    courses: courses.length,
    enrolled: assignments.filter((a: any) => a.status === "enrolled" || a.status === "in_progress").length,
    completed: assignments.filter((a: any) => a.status === "completed").length,
  }), [courses, assignments]);

  return (
    <section className="workspace">
      <CommandHeader title="Training" subtitle="STAFF · COURSES & DEVELOPMENT" />
      <div style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "20px" }}>
        {loading ? <PageSkeleton lines={6} /> : error ? <PageError message={error} onRetry={() => window.location.reload()} /> : courses.length === 0 && assignments.length === 0 ? (
          <PageEmpty message="No training courses configured for ORA. Add training modules for staff onboarding and development." />
        ) : (
          <>
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: "Courses", value: stats.courses, color: "#d4a94d" },
                { label: "Enrolled", value: stats.enrolled, color: "#3b82f6" },
                { label: "Completed", value: stats.completed, color: "#57c98a" },
              ].map(s => (
                <div key={s.label} className="bg-[#1a1a1a] border border-[#333] rounded-lg p-4">
                  <p className="text-[11px] uppercase tracking-wider text-zinc-500">{s.label}</p>
                  <p className="text-2xl font-bold mt-1" style={{ color: s.color }}>{s.value}</p>
                </div>
              ))}
            </div>
            {courses.length > 0 && (
              <div className="bg-[#1a1a1a] border border-[#333] rounded-lg overflow-hidden">
                <div className="grid grid-cols-[2fr_1fr_0.5fr] gap-2 px-4 py-3 text-[10px] uppercase text-zinc-500 border-b border-[#333]">
                  <span>Course</span><span>Duration</span><span>Staff</span>
                </div>
                <div className="divide-y divide-[#333]">
                  {courses.slice(0, 20).map((c: any) => {
                    const courseAssignments = assignments.filter((a: any) => a.course_id === c.id);
                    return (
                      <div key={c.id} className="grid grid-cols-[2fr_1fr_0.5fr] gap-2 px-4 py-3 text-sm hover:bg-white/[.02] items-center">
                        <span className="text-zinc-200">{c.name}</span>
                        <span className="text-zinc-400 text-xs">{c.duration_days ? `${c.duration_days} days` : "—"}</span>
                        <span className="text-zinc-400 text-xs">{courseAssignments.length}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}