"use client";

import { useState, useEffect, useMemo } from "react";
import { useParams } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { PageSkeleton, PageError, PageEmpty } from "@/components/layout/PageStates";

export default function AssetsPage() {
  const params = useParams();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [assets, setAssets] = useState<any[]>([]);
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
          const [assetRes, assignRes, staffRes] = await Promise.all([
            (supabase as any).from("staff_assets").select("*").eq("org_id", venue.organization_id),
            (supabase as any).from("asset_assignments").select("*, staff_profiles!inner(full_name)").eq("org_id", venue.organization_id),
            (supabase as any).from("staff_profiles").select("id, full_name, department").eq("org_id", venue.organization_id),
          ]);
          if (!cancelled) { setAssets(assetRes.data || []); setAssignments(assignRes.data || []); setStaff(staffRes.data || []); }
        }
      } catch (e) { if (!cancelled) setError("Failed to load asset data"); }
      finally { if (!cancelled) setLoading(false); }
    })();
    return () => { cancelled = true; clearTimeout(timer); };
  }, [venueSlug, supabase]);

  const stats = useMemo(() => ({
    total: assets.length,
    assigned: assignments.filter((a: any) => !a.returned_at).length,
    returned: assignments.filter((a: any) => a.returned_at).length,
  }), [assets, assignments]);

  return (
    <section className="workspace">
      <CommandHeader title="Uniforms & Assets" subtitle="STAFF · EQUIPMENT & INVENTORY" />
      <div style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "20px" }}>
        {loading ? <PageSkeleton lines={6} /> : error ? <PageError message={error} onRetry={() => window.location.reload()} /> : assets.length === 0 && assignments.length === 0 ? (
          <PageEmpty message="No uniforms or assets for ORA. Issue equipment to staff from inventory." />
        ) : (
          <>
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: "Total Assets", value: stats.total, color: "#d4a94d" },
                { label: "Currently Assigned", value: stats.assigned, color: "#57c98a" },
                { label: "Returned", value: stats.returned, color: "#6b7280" },
              ].map(s => (
                <div key={s.label} className="bg-[#1a1a1a] border border-[#333] rounded-lg p-4">
                  <p className="text-[11px] uppercase tracking-wider text-zinc-500">{s.label}</p>
                  <p className="text-2xl font-bold mt-1" style={{ color: s.color }}>{s.value}</p>
                </div>
              ))}
            </div>
            {assets.length > 0 && (
              <div className="bg-[#1a1a1a] border border-[#333] rounded-lg overflow-hidden">
                <div className="grid grid-cols-[1.5fr_1fr_0.5fr_0.5fr] gap-2 px-4 py-3 text-[10px] uppercase text-zinc-500 border-b border-[#333]">
                  <span>Asset</span><span>Type</span><span>Size</span><span>Qty</span>
                </div>
                <div className="divide-y divide-[#333]">
                  {assets.slice(0, 20).map((a: any) => (
                    <div key={a.id} className="grid grid-cols-[1.5fr_1fr_0.5fr_0.5fr] gap-2 px-4 py-3 text-sm hover:bg-white/[.02] items-center">
                      <span className="text-zinc-200">{a.asset_code || a.id.slice(0, 8)}</span>
                      <span className="text-zinc-400 text-xs">{a.asset_type || "—"}</span>
                      <span className="text-zinc-400 text-xs">{a.size || "—"}</span>
                      <span className="text-zinc-400 text-xs">{a.quantity || 1}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}