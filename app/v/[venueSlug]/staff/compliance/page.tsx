"use client";

import { useState, useEffect, useMemo } from "react";
import { useParams } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { PageSkeleton, PageError, PageEmpty } from "@/components/layout/PageStates";

export default function CompliancePage() {
  const params = useParams();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [docs, setDocs] = useState<any[]>([]);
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
          const [docRes, staffRes] = await Promise.all([
            (supabase as any).from("staff_documents").select("*").eq("org_id", venue.organization_id),
            (supabase as any).from("staff_profiles").select("id, full_name, department").eq("org_id", venue.organization_id),
          ]);
          if (!cancelled) { setDocs(docRes.data || []); setStaff(staffRes.data || []); }
        }
      } catch (e) { if (!cancelled) setError("Failed to load document data"); }
      finally { if (!cancelled) setLoading(false); }
    })();
    return () => { cancelled = true; clearTimeout(timer); };
  }, [venueSlug, supabase]);

  const now = new Date();
  const expiringSoon = useMemo(() => docs.filter((d: any) => d.expiry_date && new Date(d.expiry_date) > now && new Date(d.expiry_date) < new Date(now.getTime() + 30*24*60*60*1000)), [docs]);
  const expired = useMemo(() => docs.filter((d: any) => d.expiry_date && new Date(d.expiry_date) < now), [docs]);

  return (
    <section className="workspace">
      <CommandHeader title="Documents & Compliance" subtitle="STAFF · CERTIFICATIONS & POLICIES" />
      <div style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "20px" }}>
        {loading ? <PageSkeleton lines={6} /> : error ? <PageError message={error} onRetry={() => window.location.reload()} /> : docs.length === 0 ? (
          <PageEmpty message="No compliance documents for ORA. Upload certifications, training records, and signed policy documents." />
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: "Total Documents", value: docs.length, color: "#d4a94d" },
                { label: "Expiring Soon", value: expiringSoon.length, color: "#f59e0b" },
                { label: "Expired", value: expired.length, color: "#ef4444" },
                { label: "Staff on File", value: [...new Set(docs.map((d: any) => d.staff_id))].length, color: "#3b82f6" },
              ].map(s => (
                <div key={s.label} className="bg-[#1a1a1a] border border-[#333] rounded-lg p-4">
                  <p className="text-[11px] uppercase tracking-wider text-zinc-500">{s.label}</p>
                  <p className="text-2xl font-bold mt-1" style={{ color: s.color }}>{s.value}</p>
                </div>
              ))}
            </div>
            <div className="bg-[#1a1a1a] border border-[#333] rounded-lg overflow-hidden">
              <div className="grid grid-cols-[1.5fr_1fr_1fr_0.8fr] gap-2 px-4 py-3 text-[10px] uppercase text-zinc-500 border-b border-[#333]">
                <span>Document</span><span>Type</span><span>Staff</span><span>Expiry</span>
              </div>
              <div className="divide-y divide-[#333]">
                {docs.slice(0, 20).map((d: any) => {
                  const s = staff.find((st: any) => st.id === d.staff_id);
                  const isExpired = d.expiry_date && new Date(d.expiry_date) < now;
                  const isSoon = d.expiry_date && !isExpired && new Date(d.expiry_date) < new Date(now.getTime() + 30*24*60*60*1000);
                  return (
                    <div key={d.id} className="grid grid-cols-[1.5fr_1fr_1fr_0.8fr] gap-2 px-4 py-3 text-sm hover:bg-white/[.02] items-center">
                      <span className="text-zinc-200">{d.document_type || "Document"}</span>
                      <span className="text-zinc-400 text-xs">{d.document_type || "—"}</span>
                      <span className="text-zinc-400 text-xs">{s?.full_name || "—"}</span>
                      <span className={`text-xs ${isExpired ? "text-red-400" : isSoon ? "text-amber-400" : "text-zinc-500"}`}>
                        {d.expiry_date ? new Date(d.expiry_date).toLocaleDateString() : "—"}
                      </span>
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