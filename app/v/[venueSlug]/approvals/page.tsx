"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { ApprovalsRepository } from "@/lib/repositories/approvals";
import { PageSkeleton, PageError, PageEmpty } from "@/components/layout/PageStates";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Table, type TableColumn, type TableRow } from "@/components/theatre/Table";

export default function ApprovalsPage() {
  const params = useParams();
  const router = useRouter();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";

  const [approvals, setApprovals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | null>("pending");
  const [venueId, setVenueId] = useState("");
  const [organizationId, setOrganizationId] = useState("");

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => { if (!cancelled) { setError("Venue lookup timed out"); setLoading(false); } }, 15000);
    (async () => {
      try {
        let venueRow: any = null;
        try { const r = await (supabase as any).from("venues").select("id, organization_id").eq("slug", venueSlug).maybeSingle(); venueRow = r.data; } catch {}
        if (!venueRow) { try { const r = await fetch(`/api/venues?slug=${encodeURIComponent(venueSlug)}`); if (r.ok) { const j = await r.json(); venueRow = j.venues?.[0]; } } catch {} }
        if (!cancelled && venueRow) { setVenueId(venueRow.id); setOrganizationId(venueRow.organization_id); }
        else if (!cancelled) { setError("Venue not found"); setLoading(false); }
      } catch { if (!cancelled) { setError("Failed to load venue"); setLoading(false); } }
      finally { clearTimeout(timer); }
    })();
    return () => { cancelled = true; clearTimeout(timer); };
  }, [venueSlug, supabase]);

  const loadApprovals = useCallback(async () => {
    if (!organizationId) return;
    try {
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Request timed out")), 15000)
      );
      const data = await Promise.race([
        ApprovalsRepository.list(supabase, {
          organizationId,
          venueId,
          status: statusFilter || undefined,
        }),
        timeoutPromise,
      ]);
      setApprovals((data as any[]) || []);
      setError("");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load approvals";
      setError(message);
    }
  }, [supabase, organizationId, venueId, statusFilter]);

  useEffect(() => {
    if (!organizationId) return;
    setLoading(true);
    loadApprovals().finally(() => setLoading(false));
  }, [organizationId, statusFilter, loadApprovals]);

  const handleApprove = useCallback(
    async (id: string, decision: "approved" | "rejected") => {
      const { data } = await (supabase as any).auth.getUser();
      const userId = (data?.user as any)?.id || "";
      try {
        if (decision === "approved") {
          await ApprovalsRepository.approve(supabase, id, organizationId, userId);
        } else {
          await ApprovalsRepository.reject(supabase, id, organizationId, userId, "Rejected by manager");
        }
        loadApprovals();
      } catch (err) {
        setError("Failed to update approval");
      }
    },
    [supabase, organizationId, loadApprovals]
  );

  const filteredApprovals = useMemo(() => {
    if (!query) return approvals;
    return approvals.filter((a) => {
      const desc = a.description || "";
      const type = a.type || "";
      return desc.toLowerCase().includes(query.toLowerCase()) || type.toLowerCase().includes(query.toLowerCase());
    });
  }, [approvals, query]);

  const columns: TableColumn[] = [
    { key: "type", label: "TYPE", width: "120px" },
    { key: "description", label: "DESCRIPTION", width: "250px" },
    { key: "amount", label: "AMOUNT", width: "120px", align: "right" },
    { key: "status", label: "STATUS", width: "100px", align: "center" },
    { key: "actions", label: "", width: "120px", align: "center" },
  ];

  const renderCell = (row: TableRow, col: TableColumn) => {
    const approval = approvals.find((a) => a.id === row.id);
    if (!approval) return "—";

    if (col.key === "status") {
      const colors: Record<string, string> = {
        pending: "#f59e0b",
        approved: "#57c98a",
        rejected: "#ef4444",
      };
      return (
        <span
          className="px-2 py-0.5 rounded text-[10px] font-bold uppercase"
          style={{ backgroundColor: `${colors[approval.status] || colors.pending}20`, color: colors[approval.status] || colors.pending }}
        >
          {approval.status}
        </span>
      );
    }
    if (col.key === "actions") {
      return approval.status === "pending" ? (
        <div className="flex gap-2">
          <button
            onClick={() => handleApprove(approval.id, "approved")}
            className="px-3 py-1 bg-[#57c98a]/20 text-[#57c98a] text-xs font-medium rounded hover:bg-[#57c98a]/30"
          >
            ✓ Approve
          </button>
          <button
            onClick={() => handleApprove(approval.id, "rejected")}
            className="px-3 py-1 bg-[#ef4444]/20 text-[#ef4444] text-xs font-medium rounded hover:bg-[#ef4444]/30"
          >
            ✕ Reject
          </button>
        </div>
      ) : (
        <span className="text-xs text-gray-500">—</span>
      );
    }
    return row[col.key] || "—";
  };

  const tableRows = filteredApprovals.map((a) => ({
    id: a.id,
    type: a.type || "—",
    description: a.description || "—",
    amount: a.amount ? `AED ${a.amount.toLocaleString()}` : "—",
    status: a.status || "—",
  }));

  return (
    <section className="workspace">
        <CommandHeader
          title="Approvals"
          subtitle="WORKFLOW & DECISION TRACKING"
          query={query}
          onQueryChange={setQuery}
          onAlertsClick={() => {}}
          onQuickActionClick={() => {}}
        />

        <PageWrapper style={{ padding: "40px", display: "flex", flexDirection: "column", gap: "24px" }}>
          {error && (
            <div className="p-4 bg-red-500/20 border border-red-500/50 rounded text-red-300 text-sm">
              {error}
              <button onClick={() => setError("")} className="ml-4">Dismiss</button>
            </div>
          )}

          <div className="flex gap-2">
            <button
              onClick={() => setStatusFilter("pending")}
              className={`px-4 py-2 rounded text-sm font-medium ${statusFilter === "pending" ? "bg-[#f59e0b] text-black" : "bg-[#222] text-gray-300"}`}
            >
              Pending ({approvals.filter((a) => a.status === "pending").length})
            </button>
            <button
              onClick={() => setStatusFilter("approved")}
              className={`px-4 py-2 rounded text-sm font-medium ${statusFilter === "approved" ? "bg-[#57c98a] text-black" : "bg-[#222] text-gray-300"}`}
            >
              Approved ({approvals.filter((a) => a.status === "approved").length})
            </button>
            <button
              onClick={() => setStatusFilter("rejected")}
              className={`px-4 py-2 rounded text-sm font-medium ${statusFilter === "rejected" ? "bg-[#ef4444] text-white" : "bg-[#222] text-gray-300"}`}
            >
              Rejected ({approvals.filter((a) => a.status === "rejected").length})
            </button>
          </div>

          {loading ? (
            <PageSkeleton venue={venueSlug} lines={5} />
          ) : tableRows.length === 0 ? (
            <div className="text-center py-12 bg-[#1a1a1a] border border-[#333] rounded text-gray-400">
              <PageEmpty message="No approvals found" />
            </div>
          ) : (
            <div className="bg-[#1a1a1a] border border-[#333] rounded-lg overflow-hidden shadow-2xl">
              <Table columns={columns} rows={tableRows as any} renderCell={renderCell} striped />
            </div>
          )}
        </PageWrapper>
      </section>
  );
}
