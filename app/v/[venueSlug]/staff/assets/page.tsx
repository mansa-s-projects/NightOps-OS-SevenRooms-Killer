"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useParams } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { CommandHeader } from "@/components/layout/CommandHeader";

// ── Types ──────────────────────────────────────────────────────────────────────
interface StaffAsset {
  id: string;
  organization_id: string;
  asset_type: string;
  asset_code: string | null;
  description: string | null;
  size: string | null;
  quantity: number;
  status: "available" | "assigned" | "damaged" | "lost" | "retired";
  created_at: string;
}

interface AssetAssignment {
  id: string;
  asset_id: string;
  staff_id: string;
  issued_at: string;
  issued_by: string | null;
  returned_at: string | null;
  returned_by: string | null;
  condition_on_return: string | null;
  damage_notes: string | null;
  deposit_amount: number | null;
  staff_name?: string;
  asset_type?: string;
  asset_code?: string;
  size?: string;
}

interface StaffProfile {
  id: string;
  full_name: string;
  department: string | null;
  job_title: string | null;
}

interface IssueForm {
  staff_id: string;
  asset_id: string;
  condition: string;
  deposit_amount: string;
}

interface AddInventoryForm {
  asset_type: string;
  asset_code: string;
  description: string;
  size: string;
  quantity: string;
  condition: string;
  status: string;
}

// ── Page ───────────────────────────────────────────────────────────────────────
export default function AssetsPage() {
  const params = useParams();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";

  // ── State ──────────────────────────────────────────────────────────────────
  const [assets, setAssets] = useState<StaffAsset[]>([]);
  const [assignments, setAssignments] = useState<AssetAssignment[]>([]);
  const [staff, setStaff] = useState<StaffProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [venueId, setVenueId] = useState<string | null>(null);
  const [orgId, setOrgId] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  // Issue modal
  const [showIssueModal, setShowIssueModal] = useState(false);
  const [issuing, setIssuing] = useState(false);
  const [issueForm, setIssueForm] = useState<IssueForm>({
    staff_id: "",
    asset_id: "",
    condition: "good",
    deposit_amount: "0",
  });

  // Add inventory modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [adding, setAdding] = useState(false);
  const [addForm, setAddForm] = useState<AddInventoryForm>({
    asset_type: "uniform",
    asset_code: "",
    description: "",
    size: "",
    quantity: "1",
    condition: "new",
    status: "available",
  });

  // Damaged/return confirm modal
  const [confirmAction, setConfirmAction] = useState<{
    type: "return" | "damage";
    assignmentId: string;
  } | null>(null);
  const [confirming, setConfirming] = useState(false);

  // ── Load venue ──────────────────────────────────────────────────────────────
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

  // ── Load data ───────────────────────────────────────────────────────────────
  const loadData = useCallback(async () => {
    if (!orgId) return;
    try {
      setLoading(true);
      setError("");

      const [assetRes, assignRes, staffRes] = await Promise.all([
        (supabase as any)
          .from("staff_assets")
          .select("*")
          .eq("organization_id", orgId)
          .order("created_at", { ascending: false }),
        (supabase as any)
          .from("asset_assignments")
          .select("*, staff_profiles!inner(full_name)")
          .eq("org_id", orgId)
          .order("issued_at", { ascending: false }),
        (supabase as any)
          .from("staff_profiles")
          .select("id, full_name, department, job_title")
          .eq("org_id", orgId),
      ]);

      if (assetRes.error) throw assetRes.error;
      if (assignRes.error) throw assignRes.error;
      if (staffRes.error) throw staffRes.error;

      const assetData: StaffAsset[] = assetRes.data || [];
      const assignData: AssetAssignment[] = (assignRes.data || []).map(
        (a: any) => ({
          ...a,
          staff_name: a.staff_profiles?.full_name || "Unknown",
        })
      );
      const staffData: StaffProfile[] = staffRes.data || [];

      // Enrich assignments with asset info
      const enrichedAssignments = assignData.map((a) => {
        const asset = assetData.find((as) => as.id === a.asset_id);
        return {
          ...a,
          asset_type: asset?.asset_type || "—",
          asset_code: asset?.asset_code || "—",
          size: asset?.size || "—",
        };
      });

      setAssets(assetData);
      setAssignments(enrichedAssignments);
      setStaff(staffData);
    } catch (err: any) {
      console.error("Failed to load asset data:", err);
      setError("Failed to load asset data");
    } finally {
      setLoading(false);
    }
  }, [orgId, supabase]);

  useEffect(() => {
    if (!orgId) return;
    loadData();
  }, [orgId, loadData]);

  // ── Derived metrics ─────────────────────────────────────────────────────────
  const metrics = useMemo(() => {
    const total = assets.length;
    const assigned = assets.filter((a) => a.status === "assigned").length;
    const available = assets.filter((a) => a.status === "available").length;
    const damaged = assets.filter((a) => a.status === "damaged").length;
    // Low stock: items with quantity <= 2 and available
    const lowStock = assets.filter(
      (a) => a.quantity <= 2 && a.status === "available"
    ).length;
    return { total, assigned, available, lowStock, damaged };
  }, [assets]);

  // ── Asset categories ───────────────────────────────────────────────────────
  const assetCategories = useMemo(() => {
    const map = new Map<string, number>();
    for (const a of assets) {
      map.set(a.asset_type, (map.get(a.asset_type) || 0) + a.quantity);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [assets]);

  // ── Uniform sizes ──────────────────────────────────────────────────────────
  const uniformSizes = useMemo(() => {
    const map = new Map<string, number>();
    for (const a of assets) {
      if (a.size) {
        map.set(a.size, (map.get(a.size) || 0) + a.quantity);
      }
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [assets]);

  // ── Active assignments (not returned) ──────────────────────────────────────
  const activeAssignments = useMemo(
    () => assignments.filter((a) => !a.returned_at),
    [assignments]
  );

  // ── Asset history (recent assignments) ─────────────────────────────────────
  const assetHistory = useMemo(
    () => assignments.slice(0, 50),
    [assignments]
  );

  // ── Filtered inventory ─────────────────────────────────────────────────────
  const filteredAssets = useMemo(() => {
    if (!query) return assets;
    const q = query.toLowerCase();
    return assets.filter(
      (a) =>
        a.asset_type.toLowerCase().includes(q) ||
        (a.asset_code || "").toLowerCase().includes(q) ||
        (a.size || "").toLowerCase().includes(q) ||
        a.status.toLowerCase().includes(q)
    );
  }, [assets, query]);

  // ── Status badge helper ────────────────────────────────────────────────────
  const statusBadge = (status: string) => {
    const map: Record<string, { className: string; label: string }> = {
      available: { className: "badge badge-green", label: "Available" },
      assigned: { className: "badge badge-amber", label: "Assigned" },
      damaged: { className: "badge badge-red", label: "Damaged" },
      lost: { className: "badge badge-red", label: "Lost" },
      retired: { className: "badge badge-gray", label: "Retired" },
    };
    const s = map[status] || { className: "badge badge-gray", label: status };
    return (
      <span className={s.className}>
        <span className="badge-dot" />
        {s.label}
      </span>
    );
  };

  // ── Issue item ─────────────────────────────────────────────────────────────
  const handleOpenIssue = () => {
    setIssueForm({
      staff_id: "",
      asset_id: "",
      condition: "good",
      deposit_amount: "0",
    });
    setShowIssueModal(true);
  };

  const handleIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!issueForm.staff_id || !issueForm.asset_id || !orgId) return;
    try {
      setIssuing(true);
      const asset = assets.find((a) => a.id === issueForm.asset_id);
      if (!asset) throw new Error("Asset not found");

      // Create assignment
      const { error: assignError } = await (supabase as any)
        .from("asset_assignments")
        .insert({
          asset_id: issueForm.asset_id,
          staff_id: issueForm.staff_id,
          issued_at: new Date().toISOString(),
          condition_on_return: issueForm.condition || null,
          deposit_amount: issueForm.deposit_amount
            ? parseFloat(issueForm.deposit_amount)
            : null,
        });
      if (assignError) throw assignError;

      // Update asset status → assigned
      const { error: updateError } = await (supabase as any)
        .from("staff_assets")
        .update({ status: "assigned" })
        .eq("id", issueForm.asset_id);
      if (updateError) throw updateError;

      setShowIssueModal(false);
      loadData();
    } catch (err: any) {
      setError(err?.message || "Failed to issue item");
    } finally {
      setIssuing(false);
    }
  };

  // ── Return item ────────────────────────────────────────────────────────────
  const handleReturn = async () => {
    if (!confirmAction) return;
    try {
      setConfirming(true);
      const { error: returnError } = await (supabase as any)
        .from("asset_assignments")
        .update({
          returned_at: new Date().toISOString(),
        })
        .eq("id", confirmAction.assignmentId);
      if (returnError) throw returnError;

      // Get the assignment to find the asset
      const assignment = assignments.find(
        (a) => a.id === confirmAction.assignmentId
      );
      if (assignment) {
        // Check if asset has any other active assignments
        const { data: otherAssignments } = await (supabase as any)
          .from("asset_assignments")
          .select("id")
          .eq("asset_id", assignment.asset_id)
          .is("returned_at", null);

        if (!otherAssignments || otherAssignments.length === 0) {
          await (supabase as any)
            .from("staff_assets")
            .update({ status: "available" })
            .eq("id", assignment.asset_id);
        }
      }

      setConfirmAction(null);
      loadData();
    } catch (err: any) {
      setError(err?.message || "Failed to return item");
    } finally {
      setConfirming(false);
    }
  };

  // ── Mark damaged ───────────────────────────────────────────────────────────
  const handleMarkDamaged = async () => {
    if (!confirmAction) return;
    try {
      setConfirming(true);
      // Find the assignment's asset
      const assignment = assignments.find(
        (a) => a.id === confirmAction.assignmentId
      );
      if (!assignment) throw new Error("Assignment not found");

      // Update asset status
      const { error: updateError } = await (supabase as any)
        .from("staff_assets")
        .update({ status: "damaged" })
        .eq("id", assignment.asset_id);
      if (updateError) throw updateError;

      // Return the assignment
      await (supabase as any)
        .from("asset_assignments")
        .update({
          returned_at: new Date().toISOString(),
          damage_notes: "Marked as damaged",
        })
        .eq("id", confirmAction.assignmentId);

      setConfirmAction(null);
      loadData();
    } catch (err: any) {
      setError(err?.message || "Failed to mark item as damaged");
    } finally {
      setConfirming(false);
    }
  };

  // ── Add inventory ──────────────────────────────────────────────────────────
  const handleOpenAdd = () => {
    setAddForm({
      asset_type: "uniform",
      asset_code: "",
      description: "",
      size: "",
      quantity: "1",
      condition: "new",
      status: "available",
    });
    setShowAddModal(true);
  };

  const handleAddInventory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgId) return;
    try {
      setAdding(true);
      const { error: insertError } = await (supabase as any)
        .from("staff_assets")
        .insert({
          organization_id: orgId,
          asset_type: addForm.asset_type,
          asset_code: addForm.asset_code || null,
          description: addForm.description || null,
          size: addForm.size || null,
          quantity: parseInt(addForm.quantity) || 1,
          status: addForm.status || "available",
        });
      if (insertError) throw insertError;

      setShowAddModal(false);
      loadData();
    } catch (err: any) {
      setError(err?.message || "Failed to add inventory item");
    } finally {
      setAdding(false);
    }
  };

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <section className="workspace">
      <CommandHeader
        title="Uniforms & Assets"
        subtitle="STAFF · EQUIPMENT & INVENTORY"
        query={query}
        onQueryChange={setQuery}
        actions={
          <button onClick={handleOpenAdd} className="px-3 py-1.5 text-xs font-semibold rounded bg-emerald-500 text-black hover:bg-emerald-400">
            + Add Item
          </button>
        }
      />

      <div className="page-scroll">
        {error && !loading && (
          <div className="error-state" style={{ marginBottom: 16 }}>
            <p className="error-state-message">{error}</p>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setError("");
                loadData();
              }}
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div className="metric-grid">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="metric-card">
                  <div className="skeleton-line" style={{ width: "60%", marginBottom: 8 }} />
                  <div className="skeleton-block" style={{ width: "40%" }} />
                </div>
              ))}
            </div>
            <div className="skeleton-block" style={{ height: 200 }} />
            <div className="skeleton-block" style={{ height: 300 }} />
          </div>
        ) : assets.length === 0 && assignments.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📦</div>
            <h3 className="empty-state-title">No Inventory Yet</h3>
            <p className="empty-state-desc">
              Add uniforms, equipment, and assets to track inventory. Issue items
              to staff and manage returns, damages, and stock levels.
            </p>
            <div className="empty-state-actions">
              <button className="btn btn-primary" onClick={handleOpenAdd}>
                + Add Inventory Item
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* ── Metric Cards ────────────────────────────────────────────────── */}
            <div className="metric-grid">
              {[
                { label: "Total Inventory", value: metrics.total, color: "var(--text)" },
                { label: "Assigned", value: metrics.assigned, color: "var(--amber)" },
                { label: "Available", value: metrics.available, color: "var(--green)" },
                { label: "Low Stock", value: metrics.lowStock, color: "var(--red)" },
                { label: "Damaged", value: metrics.damaged, color: "var(--red)" },
              ].map((s) => (
                <div key={s.label} className="metric-card">
                  <p className="metric-card-label">{s.label}</p>
                  <p className="metric-card-value" style={{ color: s.color }}>
                    {s.value}
                  </p>
                </div>
              ))}
            </div>

            {/* ── Asset Categories & Uniform Sizes ───────────────────────────── */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 24 }}>
              <div className="data-table-wrap">
                <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--line)" }}>
                  <h3 style={{ fontSize: "var(--fs-small)", fontWeight: 600, color: "var(--text)", margin: 0 }}>
                    Asset Categories
                  </h3>
                </div>
                {assetCategories.length === 0 ? (
                  <div style={{ padding: 24, textAlign: "center", color: "var(--muted)", fontSize: "var(--fs-supporting)" }}>
                    No categories
                  </div>
                ) : (
                  <div style={{ padding: 8 }}>
                    {assetCategories.slice(0, 8).map(([type, qty]) => (
                      <div
                        key={type}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          padding: "8px 8px",
                          borderBottom: "1px solid rgba(255,255,255,0.04)",
                          fontSize: "var(--fs-small)",
                        }}
                      >
                        <span style={{ color: "var(--text2)", textTransform: "capitalize" }}>
                          {type}
                        </span>
                        <span style={{ color: "var(--accent)", fontWeight: 600 }}>{qty}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="data-table-wrap">
                <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--line)" }}>
                  <h3 style={{ fontSize: "var(--fs-small)", fontWeight: 600, color: "var(--text)", margin: 0 }}>
                    Uniform Sizes
                  </h3>
                </div>
                {uniformSizes.length === 0 ? (
                  <div style={{ padding: 24, textAlign: "center", color: "var(--muted)", fontSize: "var(--fs-supporting)" }}>
                    No sizes tracked
                  </div>
                ) : (
                  <div style={{ padding: 8 }}>
                    {uniformSizes.slice(0, 8).map(([size, qty]) => (
                      <div
                        key={size}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          padding: "8px 8px",
                          borderBottom: "1px solid rgba(255,255,255,0.04)",
                          fontSize: "var(--fs-small)",
                        }}
                      >
                        <span style={{ color: "var(--text2)", textTransform: "uppercase" }}>
                          {size}
                        </span>
                        <span style={{ color: "var(--accent)", fontWeight: 600 }}>{qty}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* ── Inventory Table ────────────────────────────────────────────── */}
            <div className="data-table-wrap" style={{ marginBottom: 24 }}>
              <div
                style={{
                  padding: "12px 16px",
                  borderBottom: "1px solid var(--line)",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <h3 style={{ fontSize: "var(--fs-small)", fontWeight: 600, color: "var(--text)", margin: 0 }}>
                  Inventory
                </h3>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <span className="tiny-text">
                    {filteredAssets.length} of {assets.length} item{assets.length !== 1 ? "s" : ""}
                  </span>
                  <button className="btn btn-ghost btn-sm" onClick={handleOpenAdd}>
                    + Add
                  </button>
                </div>
              </div>
              {filteredAssets.length === 0 ? (
                <div style={{ padding: 40, textAlign: "center", color: "var(--muted)", fontSize: "var(--fs-supporting)" }}>
                  {query ? `No items matching "${query}"` : "No inventory items yet"}
                </div>
              ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th style={{ width: 140 }}>Asset Code</th>
                      <th>Type</th>
                      <th style={{ width: 80 }}>Size</th>
                      <th style={{ width: 60 }}>Qty</th>
                      <th style={{ width: 110 }}>Status</th>
                      <th style={{ width: 140 }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAssets.slice(0, 100).map((a) => {
                      const isAvailable = a.status === "available";
                      return (
                        <tr key={a.id}>
                          <td>
                            <span style={{ fontWeight: 500, color: "var(--text)", fontFamily: "monospace", fontSize: "var(--fs-small)" }}>
                              {a.asset_code || a.id.slice(0, 8)}
                            </span>
                          </td>
                          <td>
                            <span style={{ color: "var(--text2)", textTransform: "capitalize" }}>
                              {a.asset_type}
                            </span>
                            {a.description && (
                              <span className="tiny-text" style={{ display: "block", marginTop: 2 }}>
                                {a.description}
                              </span>
                            )}
                          </td>
                          <td style={{ textTransform: "uppercase", color: "var(--muted)" }}>
                            {a.size || "—"}
                          </td>
                          <td style={{ fontWeight: 600, color: a.quantity <= 2 ? "var(--red)" : "var(--text2)" }}>
                            {a.quantity}
                          </td>
                          <td>{statusBadge(a.status)}</td>
                          <td>
                            <div style={{ display: "flex", gap: 4 }}>
                              {isAvailable && (
                                <button
                                  className="btn btn-ghost btn-sm"
                                  onClick={() => {
                                    setIssueForm((prev) => ({ ...prev, asset_id: a.id }));
                                    handleOpenIssue();
                                  }}
                                  title="Issue to Staff"
                                >
                                  📋
                                </button>
                              )}
                              {a.status === "damaged" && (
                                <button
                                  className="btn btn-ghost btn-sm"
                                  onClick={async () => {
                                    try {
                                      await (supabase as any)
                                        .from("staff_assets")
                                        .update({ status: "available" })
                                        .eq("id", a.id);
                                      loadData();
                                    } catch {
                                      setError("Failed to repair item");
                                    }
                                  }}
                                  title="Repair (set available)"
                                >
                                  🔧
                                </button>
                              )}
                              {a.status === "available" && (
                                <button
                                  className="btn btn-ghost btn-sm"
                                  onClick={async () => {
                                    try {
                                      await (supabase as any)
                                        .from("staff_assets")
                                        .update({ status: "retired" })
                                        .eq("id", a.id);
                                      loadData();
                                    } catch {
                                      setError("Failed to retire item");
                                    }
                                  }}
                                  title="Retire"
                                >
                                  🗑️
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>

            {/* ── Asset History ──────────────────────────────────────────────── */}
            <div className="data-table-wrap" style={{ marginBottom: 24 }}>
              <div
                style={{
                  padding: "12px 16px",
                  borderBottom: "1px solid var(--line)",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <h3 style={{ fontSize: "var(--fs-small)", fontWeight: 600, color: "var(--text)", margin: 0 }}>
                  Asset History
                </h3>
                <span className="tiny-text">
                  {assetHistory.length} record{assetHistory.length !== 1 ? "s" : ""}
                </span>
              </div>
              {assetHistory.length === 0 ? (
                <div style={{ padding: 40, textAlign: "center", color: "var(--muted)", fontSize: "var(--fs-supporting)" }}>
                  No assignment history yet
                </div>
              ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Staff</th>
                      <th>Asset</th>
                      <th style={{ width: 80 }}>Size</th>
                      <th style={{ width: 120 }}>Issued</th>
                      <th style={{ width: 120 }}>Returned</th>
                      <th style={{ width: 100 }}>Status</th>
                      <th style={{ width: 100 }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {assetHistory.slice(0, 50).map((a) => (
                      <tr key={a.id}>
                        <td>
                          <span style={{ fontWeight: 500, color: "var(--text)", fontSize: "var(--fs-small)" }}>
                            {a.staff_name}
                          </span>
                        </td>
                        <td>
                          <span style={{ color: "var(--text2)", textTransform: "capitalize" }}>
                            {a.asset_type || "—"}
                          </span>
                          {a.asset_code && (
                            <span className="tiny-text" style={{ display: "block", fontFamily: "monospace" }}>
                              {a.asset_code}
                            </span>
                          )}
                        </td>
                        <td style={{ textTransform: "uppercase", color: "var(--muted)", fontSize: "var(--fs-small)" }}>
                          {a.size || "—"}
                        </td>
                        <td style={{ fontSize: "var(--fs-small)", color: "var(--muted)" }}>
                          {new Date(a.issued_at).toLocaleDateString()}
                        </td>
                        <td style={{ fontSize: "var(--fs-small)", color: "var(--muted)" }}>
                          {a.returned_at ? new Date(a.returned_at).toLocaleDateString() : "—"}
                        </td>
                        <td>
                          {a.returned_at ? (
                            <span className="badge badge-gray">
                              <span className="badge-dot" />
                              Returned
                            </span>
                          ) : (
                            <span className="badge badge-amber">
                              <span className="badge-dot" />
                              Active
                            </span>
                          )}
                        </td>
                        <td>
                          {!a.returned_at && (
                            <div style={{ display: "flex", gap: 4 }}>
                              <button
                                className="btn btn-ghost btn-sm"
                                onClick={() =>
                                  setConfirmAction({
                                    type: "return",
                                    assignmentId: a.id,
                                  })
                                }
                                title="Return Item"
                              >
                                ↩️
                              </button>
                              <button
                                className="btn btn-ghost btn-sm"
                                onClick={() =>
                                  setConfirmAction({
                                    type: "damage",
                                    assignmentId: a.id,
                                  })
                                }
                                title="Mark Damaged"
                              >
                                ⚠️
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {/* ── Quick actions ──────────────────────────────────────────────── */}
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 8 }}>
              <button className="btn btn-primary btn-sm" onClick={handleOpenAdd}>
                + Add Inventory Item
              </button>
              <button className="btn btn-secondary btn-sm" onClick={handleOpenIssue}>
                📋 Issue Item to Staff
              </button>
            </div>
          </>
        )}

        {/* ── Issue Item Modal ───────────────────────────────────────────────── */}
        {showIssueModal && (
          <div className="modal-backdrop" onClick={() => setShowIssueModal(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2>Issue Item to Staff</h2>
                <button className="modal-close" onClick={() => setShowIssueModal(false)}>
                  ✕
                </button>
              </div>
              <form onSubmit={handleIssue}>
                <div className="modal-body">
                  <div>
                    <label className="form-label">Staff Member *</label>
                    <select
                      className="form-select"
                      value={issueForm.staff_id}
                      onChange={(e) =>
                        setIssueForm({ ...issueForm, staff_id: e.target.value })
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
                    <label className="form-label">Asset / Item *</label>
                    <select
                      className="form-select"
                      value={issueForm.asset_id}
                      onChange={(e) =>
                        setIssueForm({ ...issueForm, asset_id: e.target.value })
                      }
                      required
                    >
                      <option value="">Select item...</option>
                      {assets
                        .filter((a) => a.status === "available")
                        .map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.asset_code || a.id.slice(0, 8)} — {a.asset_type}
                            {a.size ? ` (${a.size})` : ""} — Qty: {a.quantity}
                          </option>
                        ))}
                    </select>
                  </div>
                  <div>
                    <label className="form-label">Size</label>
                    <p style={{ color: "var(--text2)", fontSize: "var(--fs-small)" }}>
                      {issueForm.asset_id
                        ? (assets.find((a) => a.id === issueForm.asset_id)?.size) ||
                          "—"
                        : "Select an item first"}
                    </p>
                  </div>
                  <div>
                    <label className="form-label">Condition on Issue</label>
                    <select
                      className="form-select"
                      value={issueForm.condition}
                      onChange={(e) =>
                        setIssueForm({ ...issueForm, condition: e.target.value })
                      }
                    >
                      <option value="new">New</option>
                      <option value="good">Good</option>
                      <option value="fair">Fair</option>
                      <option value="worn">Worn</option>
                    </select>
                  </div>
                  <div>
                    <label className="form-label">Deposit Amount ($)</label>
                    <input
                      className="form-input"
                      type="number"
                      min={0}
                      step={0.01}
                      value={issueForm.deposit_amount}
                      onChange={(e) =>
                        setIssueForm({
                          ...issueForm,
                          deposit_amount: e.target.value,
                        })
                      }
                      placeholder="0.00"
                    />
                  </div>
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setShowIssueModal(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={issuing}
                  >
                    {issuing ? "Issuing..." : "Issue Item"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ── Add Inventory Modal ────────────────────────────────────────────── */}
        {showAddModal && (
          <div className="modal-backdrop" onClick={() => setShowAddModal(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2>Add Inventory Item</h2>
                <button className="modal-close" onClick={() => setShowAddModal(false)}>
                  ✕
                </button>
              </div>
              <form onSubmit={handleAddInventory}>
                <div className="modal-body">
                  <div>
                    <label className="form-label">Asset Type *</label>
                    <select
                      className="form-select"
                      value={addForm.asset_type}
                      onChange={(e) =>
                        setAddForm({ ...addForm, asset_type: e.target.value })
                      }
                      required
                    >
                      <option value="uniform">Uniform</option>
                      <option value="shirt">Shirt</option>
                      <option value="pants">Pants</option>
                      <option value="jacket">Jacket</option>
                      <option value="vest">Vest</option>
                      <option value="shoes">Shoes</option>
                      <option value="hat">Hat</option>
                      <option value="belt">Belt</option>
                      <option value="tie">Tie</option>
                      <option value="nametag">Nametag</option>
                      <option value="radio">Radio</option>
                      <option value="headset">Headset</option>
                      <option value="tablet">Tablet</option>
                      <option value="flashlight">Flashlight</option>
                      <option value="key">Key</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="form-label">Asset Code / SKU</label>
                    <input
                      className="form-input"
                      type="text"
                      value={addForm.asset_code}
                      onChange={(e) =>
                        setAddForm({ ...addForm, asset_code: e.target.value })
                      }
                      placeholder="e.g. UNI-SHIRT-M-001"
                    />
                  </div>
                  <div>
                    <label className="form-label">Description</label>
                    <input
                      className="form-input"
                      type="text"
                      value={addForm.description}
                      onChange={(e) =>
                        setAddForm({ ...addForm, description: e.target.value })
                      }
                      placeholder="Optional description"
                    />
                  </div>
                  <div>
                    <label className="form-label">Size</label>
                    <select
                      className="form-select"
                      value={addForm.size}
                      onChange={(e) =>
                        setAddForm({ ...addForm, size: e.target.value })
                      }
                    >
                      <option value="">Select size...</option>
                      <option value="xs">XS</option>
                      <option value="s">S</option>
                      <option value="m">M</option>
                      <option value="l">L</option>
                      <option value="xl">XL</option>
                      <option value="2xl">2XL</option>
                      <option value="3xl">3XL</option>
                      <option value="4xl">4XL</option>
                      <option value="5xl">5XL</option>
                      <option value="6">6</option>
                      <option value="7">7</option>
                      <option value="8">8</option>
                      <option value="9">9</option>
                      <option value="10">10</option>
                      <option value="11">11</option>
                      <option value="12">12</option>
                      <option value="one-size">One Size</option>
                    </select>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    <div>
                      <label className="form-label">Quantity *</label>
                      <input
                        className="form-input"
                        type="number"
                        min={1}
                        value={addForm.quantity}
                        onChange={(e) =>
                          setAddForm({ ...addForm, quantity: e.target.value })
                        }
                        required
                      />
                    </div>
                    <div>
                      <label className="form-label">Status</label>
                      <select
                        className="form-select"
                        value={addForm.status}
                        onChange={(e) =>
                          setAddForm({ ...addForm, status: e.target.value })
                        }
                      >
                        <option value="available">Available</option>
                        <option value="damaged">Damaged</option>
                        <option value="retired">Retired</option>
                      </select>
                    </div>
                  </div>
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setShowAddModal(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={adding}
                  >
                    {adding ? "Adding..." : "Add to Inventory"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ── Confirm Action Modal ────────────────────────────────────────────── */}
        {confirmAction && (
          <div className="modal-backdrop" onClick={() => setConfirmAction(null)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2>
                  {confirmAction.type === "return" ? "Return Item" : "Mark as Damaged"}
                </h2>
                <button className="modal-close" onClick={() => setConfirmAction(null)}>
                  ✕
                </button>
              </div>
              <div className="confirm-body">
                {confirmAction.type === "return" ? (
                  <>
                    <p style={{ color: "var(--text2)", fontSize: 16, fontWeight: 600, marginBottom: 8 }}>
                      ↩️ Confirm Return
                    </p>
                    <p style={{ color: "var(--muted)", fontSize: 14 }}>
                      This will mark the item as returned and make it available in inventory.
                    </p>
                  </>
                ) : (
                  <>
                    <p style={{ color: "var(--text2)", fontSize: 16, fontWeight: 600, marginBottom: 8 }}>
                      ⚠️ Mark as Damaged
                    </p>
                    <p style={{ color: "var(--muted)", fontSize: 14 }}>
                      This will mark the item as damaged and return it from the staff member. The item will no longer be available for issue.
                    </p>
                  </>
                )}
              </div>
              <div className="modal-footer" style={{ justifyContent: "center" }}>
                <button
                  className="btn btn-secondary"
                  onClick={() => setConfirmAction(null)}
                >
                  Cancel
                </button>
                <button
                  className={confirmAction.type === "return" ? "btn btn-primary" : "btn btn-danger"}
                  onClick={confirmAction.type === "return" ? handleReturn : handleMarkDamaged}
                  disabled={confirming}
                >
                  {confirming
                    ? "Processing..."
                    : confirmAction.type === "return"
                      ? "Confirm Return"
                      : "Mark as Damaged"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}