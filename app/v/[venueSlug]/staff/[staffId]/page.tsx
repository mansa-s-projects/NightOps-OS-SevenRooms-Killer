"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { PageSkeleton, PageError, PageEmpty } from "@/components/layout/PageStates";

export default function StaffDetailPage() {
  const params = useParams();
  const router = useRouter();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";
  const staffId = params?.staffId as string;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [member, setMember] = useState<any>(null);
  const [orgId, setOrgId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => { if (!cancelled) { setLoading(false); setError("Request timed out"); } }, 15000);
    (async () => {
      try {
        // Resolve venue
        const { data: venue, error: venueError } = await (supabase as any)
          .from("venues")
          .select("id, organization_id")
          .eq("slug", venueSlug)
          .single();
        if (venueError) throw venueError;
        if (!cancelled && venue) {
          setOrgId(venue.organization_id);
          // Fetch staff member from staff_profiles
          const { data: profile, error: profileError } = await (supabase as any)
            .from("staff_profiles")
            .select("*, staff_profiles!inner(*)")
            .eq("id", staffId)
            .eq("org_id", venue.organization_id)
            .single();
          if (profileError && profileError.code !== "PGRST116") throw profileError;
          if (!cancelled) setMember(profile || null);
        }
      } catch (err: any) {
        if (!cancelled) setError(err?.message || "Failed to load staff details");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; clearTimeout(timer); };
  }, [venueSlug, staffId, supabase]);

  return (
    <section className="workspace">
      <CommandHeader
        title={member?.full_name || "Staff Profile"}
        subtitle="STAFF · DETAILS & HISTORY"
      />
      <div style={{ padding: "40px", display: "flex", flexDirection: "column", gap: "24px" }}>
        {loading ? (
          <PageSkeleton lines={8} />
        ) : error ? (
          <PageError message={error} onRetry={() => window.location.reload()} />
        ) : !member ? (
          <PageEmpty message="Staff member not found." actionLabel="Back to Directory" action={() => router.push(`/v/${venueSlug}/staff/team`)} />
        ) : (
          <div className="max-w-2xl">
            <div className="bg-[#1a1a1a] border border-[#333] rounded-lg p-6">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-16 h-16 rounded-lg bg-[#d4a94d] flex items-center justify-center text-2xl font-bold text-black">
                  {(member.full_name || "?")
                    .split(" ")
                    .map((n: string) => n[0])
                    .join("")}
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">{member.full_name}</h2>
                  <p className="text-sm text-[#d4a94d]">{member.job_title || "—"}</p>
                  <p className="text-xs text-zinc-500">{member.department || "—"}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="border border-[#333] rounded p-3">
                  <p className="text-[10px] uppercase tracking-wider text-zinc-500 mb-1">Email</p>
                  <p className="text-zinc-200">{member.email || "—"}</p>
                </div>
                <div className="border border-[#333] rounded p-3">
                  <p className="text-[10px] uppercase tracking-wider text-zinc-500 mb-1">Phone</p>
                  <p className="text-zinc-200">{member.phone || "—"}</p>
                </div>
                <div className="border border-[#333] rounded p-3">
                  <p className="text-[10px] uppercase tracking-wider text-zinc-500 mb-1">Employee Code</p>
                  <p className="text-zinc-200 font-mono">{member.employee_code || "—"}</p>
                </div>
                <div className="border border-[#333] rounded p-3">
                  <p className="text-[10px] uppercase tracking-wider text-zinc-500 mb-1">Status</p>
                  <p className="text-zinc-200">{member.status || "—"}</p>
                </div>
                <div className="border border-[#333] rounded p-3">
                  <p className="text-[10px] uppercase tracking-wider text-zinc-500 mb-1">Hire Date</p>
                  <p className="text-zinc-200">
                    {member.hire_date ? new Date(member.hire_date).toLocaleDateString() : "—"}
                  </p>
                </div>
                <div className="border border-[#333] rounded p-3">
                  <p className="text-[10px] uppercase tracking-wider text-zinc-500 mb-1">Employment Type</p>
                  <p className="text-zinc-200">{member.employment_type || "—"}</p>
                </div>
              </div>
            </div>

            <div className="mt-4">
              <button
                onClick={() => router.push(`/v/${venueSlug}/staff/team`)}
                className="px-4 py-2 text-sm text-zinc-400 hover:text-white transition-colors"
              >
                ← Back to Directory
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}