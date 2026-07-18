"use client";

import { useState, useEffect, useRef } from "react";
import { useParams } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { PageSkeleton, PageError, PageEmpty } from "@/components/layout/PageStates";

/** Resolve venue by slug using maybeSingle() with API fallback */
async function resolveVenue(supabase: any, slug: string): Promise<{ id: string } | null> {
  // Try direct Supabase with maybeSingle (no error on 0/multiple rows)
  const { data: venue } = await (supabase as any)
    .from("venues")
    .select("id")
    .eq("slug", slug)
    .maybeSingle();

  if (venue) return venue as any;

  // API fallback
  try {
    const res = await fetch(`/api/venues?slug=${encodeURIComponent(slug)}`);
    if (res.ok) {
      const body = await res.json();
      if (body?.success && body?.venues?.length > 0) {
        return { id: body.venues[0].id };
      }
    }
  } catch {
    // swallow
  }
  return null;
}

export default function WorkforceCommandPage() {
  const params = useParams();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";

  const [state, setState] = useState<"loading-venue" | "loading-data" | "ready" | "error">("loading-venue");
  const [error, setError] = useState("");
  const [stats, setStats] = useState({ scheduled: 0, checkedIn: 0, late: 0, absent: 0, deployed: 0 });
  const cancelledRef = useRef(false);

  useEffect(() => {
    cancelledRef.current = false;
    const timeout = setTimeout(() => {
      if (!cancelledRef.current) { setState("error"); setError("Request timed out"); }
    }, 15000);

    (async () => {
      try {
        const venue = await resolveVenue(supabase, venueSlug);
        if (cancelledRef.current) return;

        if (!venue) {
          setState("error");
          setError("Failed to load venue");
          return;
        }

        setState("loading-data");

        // Query shifts and attendance in parallel with partial failure handling
        let scheduled = 0;
        let checkedIn = 0;

        try {
          const { count: total } = await (supabase as any)
            .from("shifts")
            .select("*", { count: "exact", head: true })
            .eq("venue_id", venue.id);
          scheduled = total || 0;
        } catch {
          // shifts table may not exist yet
        }

        try {
          const shiftIdsRes = await (supabase as any)
            .from("shifts")
            .select("id")
            .eq("venue_id", venue.id);
          const ids = (shiftIdsRes?.data as any[])?.map((s: any) => s.id) || [];
          if (ids.length > 0) {
            const { count: attended } = await (supabase as any)
              .from("attendance")
              .select("*", { count: "exact", head: true })
              .in("shift_id", ids);
            checkedIn = attended || 0;
          }
        } catch {
          // attendance table may not exist
        }

        if (!cancelledRef.current) {
          setStats({ scheduled, checkedIn, late: 0, absent: 0, deployed: 0 });
          setState("ready");
        }
      } catch (e) {
        if (!cancelledRef.current) { setState("error"); setError("Failed to load workforce data"); }
      } finally {
        if (!cancelledRef.current) clearTimeout(timeout);
      }
    })();

    return () => { cancelledRef.current = true; };
  }, [venueSlug, supabase]);

  if (state === "loading-venue" || state === "loading-data") {
    return (
      <section className="workspace">
        <CommandHeader title="Workforce Command" subtitle="STAFF · TONIGHT'S OPERATIONS" />
        <PageSkeleton lines={5} />
      </section>
    );
  }

  if (state === "error") {
    return (
      <section className="workspace">
        <CommandHeader title="Workforce Command" subtitle="STAFF · TONIGHT'S OPERATIONS" />
        <PageError message={error} onRetry={() => window.location.reload()} />
      </section>
    );
  }

  return (
    <section className="workspace">
      <CommandHeader title="Workforce Command" subtitle="STAFF · TONIGHT'S OPERATIONS" />
      <div style={{ padding: "40px", display: "flex", flexDirection: "column", gap: "24px" }}>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: "Scheduled Tonight", value: stats.scheduled, color: "#57c98a" },
            { label: "Checked In", value: stats.checkedIn, color: "#57c98a" },
            { label: "Late", value: stats.late, color: "#f59e0b" },
            { label: "Absent", value: stats.absent, color: "#ef4444" },
            { label: "Deployed", value: stats.deployed, color: "#3b82f6" },
          ].map(s => (
            <div key={s.label} className="bg-[#1a1a1a] border border-[#333] rounded-lg p-4">
              <p className="text-[11px] uppercase tracking-wider text-zinc-500">{s.label}</p>
              <p className="text-2xl font-bold mt-1" style={{ color: s.color }}>{s.value}</p>
            </div>
          ))}
        </div>
        {stats.scheduled === 0 && (
          <PageEmpty message="No shifts scheduled for tonight at this venue. Create schedules from the Schedule & Rotas page." actionLabel="Go to Schedule" action={() => window.location.href = `/v/${venueSlug}/staff/schedule`} />
        )}
      </div>
    </section>
  );
}