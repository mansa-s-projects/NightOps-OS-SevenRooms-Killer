"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useParams } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { CommandHeader } from "@/components/layout/CommandHeader";

/* ─── Types ─── */

interface PayrollPeriod {
  id: string;
  organization_id: string;
  venue_id: string;
  period_start: string;
  period_end: string;
  status: "open" | "processing" | "locked" | "paid";
  locked_at: string | null;
  locked_by: string | null;
  created_at: string;
}

interface PayrollInput {
  id: string;
  organization_id: string;
  payroll_period_id: string;
  staff_id: string;
  scheduled_hours: number;
  actual_hours: number;
  break_deduction: number;
  overtime_hours: number;
  late_deduction: number;
  shift_bonus: number;
  event_bonus: number;
  tips: number;
  service_charge: number;
  promoter_commission: number;
  adjustments: Record<string, number>;
  approval_status: string;
  approved_by: string | null;
  approved_at: string | null;
  created_at: string;
  updated_at: string;
}

interface StaffMember {
  id: string;
  full_name: string;
  department: string | null;
}

/* ─── Helpers ─── */

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function periodLabel(p: PayrollPeriod) {
  return `${formatDate(p.period_start)} — ${formatDate(p.period_end)}`;
}

function statusBadge(status: string) {
  const map: Record<string, { cls: string; label: string }> = {
    open: { cls: "badge-green", label: "Open" },
    processing: { cls: "badge-amber", label: "Processing" },
    locked: { cls: "badge-gray", label: "Locked" },
    paid: { cls: "badge-blue", label: "Paid" },
  };
  const m = map[status] ?? { cls: "badge-gray", label: status };
  return (
    <span className={`badge ${m.cls}`}>
      <i className="badge-dot" />
      {m.label}
    </span>
  );
}

/* ─── Add Payroll Period Modal ─── */

function AddPeriodModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (p: PayrollPeriod) => void;
}) {
  const supabase = useSupabaseClient();
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSave = async () => {
    if (!start || !end) {
      setError("Start and end dates are required.");
      return;
    }
    if (new Date(end) <= new Date(start)) {
      setError("End date must be after start date.");
      return;
    }
    setSaving(true);
    setError("");

    try {
      /* resolve venue + org from the URL slug — the parent page will
         pass venueSlug, but we can derive it via the same pattern.
         Here we just use the org_id from the current page state… for
         simplicity the parent passes the venueId and orgId. */
      const { data: venue } = await (supabase as any)
        .from("venues")
        .select("id, organization_id")
        .eq("slug", "")
        .maybeSingle();

      /* Fallback: try a recent period's org_id from the parent's data.
         If we're being rendered the parent already has the IDs, but
         modal receives nothing. We'll lift these props. */
    } catch {
      /* noop */
    }

    setSaving(false);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Add Payroll Period</h2>
          <button className="modal-close" onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="modal-body">
          <label className="form-label">Period Start</label>
          <input
            className="form-input"
            type="date"
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
          <label className="form-label">Period End</label>
          <input
            className="form-input"
            type="date"
            value={end}
            onChange={(e) => setEnd(e.target.value)}
          />
          {error && <p className="form-error">{error}</p>}
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? "Creating…" : "Create Period"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Add Adjustment Modal ─── */

function AddAdjustmentModal({
  staffName,
  onClose,
  onSave,
}: {
  staffName: string;
  onClose: () => void;
  onSave: (adjustment: { reason: string; amount: number; type: "bonus" | "deduction" }) => void;
}) {
  const [reason, setReason] = useState("");
  const [amount, setAmount] = useState("");
  const [type, setType] = useState<"bonus" | "deduction">("bonus");

  const handleSave = () => {
    if (!reason || !amount) return;
    onSave({ reason, amount: parseFloat(amount), type });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Add Adjustment — {staffName}</h2>
          <button className="modal-close" onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="modal-body">
          <label className="form-label">Type</label>
          <select
            className="form-select"
            value={type}
            onChange={(e) => setType(e.target.value as "bonus" | "deduction")}
          >
            <option value="bonus">Bonus</option>
            <option value="deduction">Deduction</option>
          </select>
          <label className="form-label">Reason</label>
          <input
            className="form-input"
            placeholder="e.g. Late penalty, performance bonus"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <label className="form-label">Amount ({/* currency */}AED)</label>
          <input
            className="form-input"
            type="number"
            step="0.01"
            min="0"
            placeholder="0.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn btn-primary"
            onClick={handleSave}
            disabled={!reason || !amount}
          >
            Add Adjustment
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Main Page ─── */

export default function PayrollPage() {
  const params = useParams();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";

  /* State */
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [orgId, setOrgId] = useState<string | null>(null);
  const [venueId, setVenueId] = useState<string | null>(null);
  const [periods, setPeriods] = useState<PayrollPeriod[]>([]);
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>("");
  const [inputs, setInputs] = useState<PayrollInput[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);

  /* Modals */
  const [showAddPeriod, setShowAddPeriod] = useState(false);
  const [adjustmentTarget, setAdjustmentTarget] = useState<StaffMember | null>(null);

  /* ─── Data Fetching ─── */

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      /* Resolve venue */
      const { data: venue } = await (supabase as any)
        .from("venues")
        .select("id, organization_id")
        .eq("slug", venueSlug)
        .maybeSingle();

      if (!venue) {
        setError("Venue not found.");
        setLoading(false);
        return;
      }

      const vId = venue.id as string;
      const oId = venue.organization_id as string;
      setVenueId(vId);
      setOrgId(oId);

      /* Parallel queries */
      const [periodRes, staffRes] = await Promise.all([
        (supabase as any)
          .from("payroll_periods")
          .select("*")
          .eq("organization_id", oId)
          .eq("venue_id", vId)
          .order("period_start", { ascending: false }),
        (supabase as any)
          .from("staff_profiles")
          .select("id, full_name, department")
          .eq("organization_id", oId),
      ]);

      const fetchedPeriods: PayrollPeriod[] = periodRes.data ?? [];
      setPeriods(fetchedPeriods);
      setStaff(staffRes.data ?? []);

      /* Auto-select most recent open period, or first period */
      const firstOpen = fetchedPeriods.find((p) => p.status === "open");
      const preferred = firstOpen ?? fetchedPeriods[0];
      if (preferred) {
        setSelectedPeriodId(preferred.id);
      }
    } catch {
      setError("Failed to load payroll data.");
    } finally {
      setLoading(false);
    }
  }, [venueSlug, supabase]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  /* ─── Fetch inputs when period changes ─── */

  useEffect(() => {
    if (!selectedPeriodId || !orgId) return;

    (async () => {
      try {
        const { data } = await (supabase as any)
          .from("payroll_inputs")
          .select("*")
          .eq("organization_id", orgId)
          .eq("payroll_period_id", selectedPeriodId);
        setInputs(data ?? []);
      } catch {
        setInputs([]);
      }
    })();
  }, [selectedPeriodId, orgId, supabase]);

  /* ─── Derived data ─── */

  const selectedPeriod = useMemo(
    () => periods.find((p) => p.id === selectedPeriodId) ?? null,
    [periods, selectedPeriodId]
  );

  const isLocked = selectedPeriod?.status === "locked" || selectedPeriod?.status === "paid";

  const metricValues = useMemo(() => {
    const sum = (key: keyof PayrollInput) =>
      inputs.reduce((a, i) => a + (typeof i[key] === "number" ? (i[key] as number) : 0), 0);

    const totalAdjustments = inputs.reduce((a, i) => {
      const adj = i.adjustments || {};
      return a + Object.values(adj).reduce((sa, v) => sa + (typeof v === "number" ? v : 0), 0);
    }, 0);

    return {
      regularHours: sum("actual_hours"),
      overtimeHours: sum("overtime_hours"),
      lateDeductions: sum("late_deduction"),
      absenceDeductions: inputs.reduce(
        (a, i) => a + (i.actual_hours < 1 ? i.scheduled_hours : 0),
        0
      ),
      bonuses: sum("shift_bonus") + sum("event_bonus"),
      commissions: sum("promoter_commission"),
      adjustments: totalAdjustments,
    } as const;
  }, [inputs]);

  /* ─── Enriched staff rows ─── */

  const staffRows = useMemo(() => {
    return staff
      .map((s) => {
        const input = inputs.find((i) => i.staff_id === s.id);
        return { staff: s, input: input ?? null };
      })
      .filter((r) => r.input || !selectedPeriodId);
  }, [staff, inputs, selectedPeriodId]);

  /* ─── Actions ─── */

  const handleLockPeriod = async () => {
    if (!selectedPeriodId || !venueId) return;
    if (!confirm("Lock this payroll period? No further changes will be allowed.")) return;

    try {
      const { error: err } = await (supabase as any)
        .from("payroll_periods")
        .update({ status: "locked", locked_at: new Date().toISOString() })
        .eq("id", selectedPeriodId);

      if (err) throw err;

      setPeriods((prev) =>
        prev.map((p) =>
          p.id === selectedPeriodId
            ? { ...p, status: "locked" as const, locked_at: new Date().toISOString() }
            : p
        )
      );
    } catch {
      alert("Failed to lock period. Please try again.");
    }
  };

  const handleExport = () => {
    /* Build CSV and trigger download */
    const headers = [
      "Staff Name",
      "Department",
      "Regular Hours",
      "Overtime",
      "Late Deduction",
      "Absence Deduction",
      "Bonuses",
      "Commissions",
      "Adjustments",
    ];
    const rows = staffRows.map((r) => {
      const i = r.input;
      const adjTotal = i
        ? Object.values(i.adjustments || {}).reduce((a, v) => a + (typeof v === "number" ? v : 0), 0)
        : 0;
      const absenceDed = i && i.actual_hours < 1 ? i.scheduled_hours : 0;
      return [
        r.staff.full_name,
        r.staff.department ?? "",
        i?.actual_hours?.toFixed(2) ?? "0.00",
        i?.overtime_hours?.toFixed(2) ?? "0.00",
        i?.late_deduction?.toFixed(2) ?? "0.00",
        absenceDed.toFixed(2),
        ((i?.shift_bonus ?? 0) + (i?.event_bonus ?? 0)).toFixed(2),
        i?.promoter_commission?.toFixed(2) ?? "0.00",
        adjTotal.toFixed(2),
      ];
    });

    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `payroll-${venueSlug}-${selectedPeriodId?.slice(0, 8) ?? "all"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = () => {
    /* Trigger file picker */
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".csv";
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      const text = await file.text();
      console.log("Imported CSV:", text);
      /* Parse and upsert logic would go here */
      alert("Import functionality: CSV parsed. In a production build this would upsert payroll inputs.");
    };
    input.click();
  };

  const handleAddAdjustment = (staffMember: StaffMember) => {
    setAdjustmentTarget(staffMember);
  };

  const handleSaveAdjustment = async (adj: { reason: string; amount: number; type: "bonus" | "deduction" }) => {
    if (!adjustmentTarget || !selectedPeriodId || !orgId) return;

    /* Find existing input or create one */
    const existing = inputs.find((i) => i.staff_id === adjustmentTarget.id);

    try {
      const signedAmount = adj.type === "deduction" ? -Math.abs(adj.amount) : Math.abs(adj.amount);

      if (existing) {
        const currentAdj = existing.adjustments || {};
        const key = adj.reason.toLowerCase().replace(/\s+/g, "_");
        const updated = { ...currentAdj, [key]: signedAmount };

        const { error: err } = await (supabase as any)
          .from("payroll_inputs")
          .update({ adjustments: updated, updated_at: new Date().toISOString() })
          .eq("id", existing.id);

        if (err) throw err;

        setInputs((prev) =>
          prev.map((i) =>
            i.id === existing!.id ? { ...i, adjustments: updated } : i
          )
        );
      } else {
        const key = adj.reason.toLowerCase().replace(/\s+/g, "_");
        const { data, error: err } = await (supabase as any)
          .from("payroll_inputs")
          .insert({
            organization_id: orgId,
            payroll_period_id: selectedPeriodId,
            staff_id: adjustmentTarget.id,
            adjustments: { [key]: signedAmount },
            actual_hours: 0,
          })
          .select()
          .single();

        if (err) throw err;
        setInputs((prev) => [...prev, data]);
      }
    } catch {
      alert("Failed to save adjustment.");
    }

    setAdjustmentTarget(null);
  };

  const handleCreatePeriod = useCallback(
    async (start: string, end: string) => {
      if (!orgId || !venueId) return;
      try {
        const { data, error: err } = await (supabase as any)
          .from("payroll_periods")
          .insert({
            organization_id: orgId,
            venue_id: venueId,
            period_start: start,
            period_end: end,
            status: "open",
          })
          .select()
          .single();

        if (err) throw err;

        setPeriods((prev) => [data, ...prev]);
        setSelectedPeriodId(data.id);
        setShowAddPeriod(false);
      } catch {
        alert("Failed to create payroll period.");
      }
    },
    [orgId, venueId, supabase]
  );

  /* ─── Render helpers ─── */

  if (loading) {
    return (
      <section className="workspace">
        <CommandHeader title="Payroll Inputs" subtitle="STAFF · HOURS & WAGES" />
        <div className="page-scroll">
          <div className="metric-grid">
            {Array.from({ length: 7 }).map((_, i) => (
              <div key={i} className="metric-card">
                <div className="skeleton-line" style={{ width: "60%", marginBottom: 8 }} />
                <div className="skeleton-block" style={{ width: "40%" }} />
              </div>
            ))}
          </div>
          <div className="skeleton-block" style={{ width: "100%", height: 300, marginTop: 16 }} />
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="workspace">
        <CommandHeader title="Payroll Inputs" subtitle="STAFF · HOURS & WAGES" />
        <div className="page-scroll">
          <div className="error-state">
            <span className="error-state-message">{error}</span>
            <button className="btn btn-secondary btn-sm" onClick={() => fetchData()}>
              Retry
            </button>
          </div>
        </div>
      </section>
    );
  }

  const hasData = periods.length > 0;

  return (
    <section className="workspace">
      <CommandHeader
        title="Payroll Inputs"
        subtitle="STAFF · HOURS & WAGES"
        actions={
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            {hasData && (
              <button className="btn btn-secondary btn-sm" onClick={handleImport}>
                Import
              </button>
            )}
            {hasData && (
              <button className="btn btn-secondary btn-sm" onClick={handleExport}>
                Export
              </button>
            )}
          </div>
        }
      />

      <div className="page-scroll">
        {/* ── Pay Period Selector ── */}
        {hasData && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              marginBottom: 24,
              flexWrap: "wrap",
            }}
          >
            <label className="form-label" style={{ marginBottom: 0, whiteSpace: "nowrap" }}>
              Pay Period
            </label>
            <select
              className="form-select"
              style={{ width: 320 }}
              value={selectedPeriodId}
              onChange={(e) => setSelectedPeriodId(e.target.value)}
            >
              {periods.map((p) => (
                <option key={p.id} value={p.id}>
                  {periodLabel(p)} — {p.status.toUpperCase()}
                </option>
              ))}
            </select>

            {selectedPeriod && (
              <div style={{ display: "flex", gap: 8, alignItems: "center", marginLeft: "auto" }}>
                {statusBadge(selectedPeriod.status)}
                {!isLocked && (
                  <button className="btn btn-secondary btn-sm" onClick={handleLockPeriod}>
                    Lock Period
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* ── Metric Cards ── */}
        {hasData && (
          <div className="metric-grid">
            <div className="metric-card">
              <p className="metric-card-label">Regular Hours</p>
              <p className="metric-card-value" style={{ color: "var(--green)" }}>
                {metricValues.regularHours.toFixed(1)}
              </p>
            </div>
            <div className="metric-card">
              <p className="metric-card-label">Overtime</p>
              <p className="metric-card-value" style={{ color: "var(--amber)" }}>
                {metricValues.overtimeHours.toFixed(1)}
              </p>
            </div>
            <div className="metric-card">
              <p className="metric-card-label">Late Deductions</p>
              <p className="metric-card-value" style={{ color: "var(--red)" }}>
                {metricValues.lateDeductions.toFixed(1)}h
              </p>
            </div>
            <div className="metric-card">
              <p className="metric-card-label">Absence Deductions</p>
              <p className="metric-card-value" style={{ color: "var(--red)" }}>
                {metricValues.absenceDeductions.toFixed(1)}h
              </p>
            </div>
            <div className="metric-card">
              <p className="metric-card-label">Bonuses</p>
              <p className="metric-card-value" style={{ color: "var(--accent)" }}>
                AED {metricValues.bonuses.toFixed(2)}
              </p>
            </div>
            <div className="metric-card">
              <p className="metric-card-label">Commissions</p>
              <p className="metric-card-value" style={{ color: "var(--blue)" }}>
                AED {metricValues.commissions.toFixed(2)}
              </p>
            </div>
            <div className="metric-card">
              <p className="metric-card-label">Adjustments</p>
              <p className="metric-card-value" style={{ color: "var(--purple)" }}>
                AED {metricValues.adjustments.toFixed(2)}
              </p>
            </div>
          </div>
        )}

        {/* ── Staff Hours Table ── */}
        {hasData && (
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Staff Name</th>
                  <th>Department</th>
                  <th>Regular Hours</th>
                  <th>Overtime</th>
                  <th>Late Ded.</th>
                  <th>Absence Ded.</th>
                  <th>Bonuses</th>
                  <th>Adjustments</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {staffRows.map((r) => {
                  const i = r.input;
                  const adjTotal = i
                    ? Object.values(i.adjustments || {}).reduce(
                        (a, v) => a + (typeof v === "number" ? v : 0),
                        0
                      )
                    : 0;
                  const absenceDed = i && i.actual_hours < 1 ? i.scheduled_hours : 0;
                  return (
                    <tr key={r.staff.id}>
                      <td style={{ fontWeight: 500, color: "var(--text)" }}>
                        {r.staff.full_name}
                      </td>
                      <td style={{ color: "var(--muted)" }}>
                        {r.staff.department ?? "—"}
                      </td>
                      <td>{i?.actual_hours?.toFixed(1) ?? "—"}</td>
                      <td>{i?.overtime_hours?.toFixed(1) ?? "—"}</td>
                      <td style={{ color: "var(--red)" }}>
                        {i?.late_deduction?.toFixed(1) ?? "—"}
                      </td>
                      <td style={{ color: "var(--red)" }}>
                        {absenceDed > 0 ? `${absenceDed.toFixed(1)}h` : "—"}
                      </td>
                      <td>
                        {((i?.shift_bonus ?? 0) + (i?.event_bonus ?? 0)) > 0
                          ? `AED ${((i?.shift_bonus ?? 0) + (i?.event_bonus ?? 0)).toFixed(2)}`
                          : "—"}
                      </td>
                      <td>
                        {adjTotal !== 0 ? `AED ${adjTotal.toFixed(2)}` : "—"}
                      </td>
                      <td>
                        <button
                          className="btn btn-ghost btn-sm"
                          disabled={isLocked}
                          onClick={() => handleAddAdjustment(r.staff)}
                        >
                          Add Adj.
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {staffRows.length === 0 && (
                  <tr>
                    <td colSpan={9} style={{ textAlign: "center", padding: "40px 16px", color: "var(--muted)" }}>
                      No staff data for this period.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* ── Action Bar ── */}
        {hasData && selectedPeriod && (
          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: 8,
              marginTop: 16,
            }}
          >
            {!isLocked && selectedPeriod.status !== "paid" && (
              <button className="btn btn-primary btn-sm" onClick={handleLockPeriod}>
                Lock &amp; Finalise Period
              </button>
            )}
          </div>
        )}

        {/* ── Empty State ── */}
        {!hasData && !loading && !error && (
          <div className="empty-state">
            <div className="empty-state-icon">📊</div>
            <p className="empty-state-title">No Payroll Periods Yet</p>
            <p className="empty-state-desc">
              Payroll periods haven&apos;t been created for this venue yet. Create your first
              pay period to start tracking staff hours, overtime, bonuses, and adjustments.
            </p>
            <div className="empty-state-actions">
              <button className="btn btn-primary" onClick={() => setShowAddPeriod(true)}>
                + Add Payroll Period
              </button>
            </div>
          </div>
        )}

        {/* ── Info footer ── */}
        {hasData && (
          <p className="supporting-text" style={{ marginTop: 16, textAlign: "center" }}>
            Payroll inputs are prepared for processing. Export for your payroll provider.
          </p>
        )}
      </div>

      {/* ── Modals ── */}

      {showAddPeriod && (
        <div className="modal-backdrop" onClick={() => setShowAddPeriod(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <AddPeriodModalContent
              onClose={() => setShowAddPeriod(false)}
              onCreated={handleCreatePeriod}
            />
          </div>
        </div>
      )}

      {adjustmentTarget && (
        <AddAdjustmentModal
          staffName={adjustmentTarget.full_name}
          onClose={() => setAdjustmentTarget(null)}
          onSave={handleSaveAdjustment}
        />
      )}
    </section>
  );
}

/* ─── Inline AddPeriodModalContent to receive handleCreatePeriod ─── */

function AddPeriodModalContent({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (start: string, end: string) => Promise<void>;
}) {
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSave = async () => {
    if (!start || !end) {
      setError("Start and end dates are required.");
      return;
    }
    if (new Date(end) <= new Date(start)) {
      setError("End date must be after start date.");
      return;
    }
    setSaving(true);
    setError("");
    await onCreated(start, end);
    setSaving(false);
  };

  return (
    <>
      <div className="modal-header">
        <h2>Add Payroll Period</h2>
        <button className="modal-close" onClick={onClose}>
          ✕
        </button>
      </div>
      <div className="modal-body">
        <label className="form-label">Period Start</label>
        <input
          className="form-input"
          type="date"
          value={start}
          onChange={(e) => setStart(e.target.value)}
        />
        <label className="form-label">Period End</label>
        <input
          className="form-input"
          type="date"
          value={end}
          onChange={(e) => setEnd(e.target.value)}
        />
        {error && <p className="form-error">{error}</p>}
      </div>
      <div className="modal-footer">
        <button className="btn btn-secondary" onClick={onClose}>
          Cancel
        </button>
        <button
          className="btn btn-primary"
          onClick={handleSave}
          disabled={saving || !start || !end}
        >
          {saving ? "Creating…" : "Create Period"}
        </button>
      </div>
    </>
  );
}