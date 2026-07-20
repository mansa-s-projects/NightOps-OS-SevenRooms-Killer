"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useParams } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { CommandHeader } from "@/components/layout/CommandHeader";

// ─── Types ───────────────────────────────────────────────────
interface StaffDocument {
  id: string;
  org_id: string;
  staff_id: string;
  document_name: string;
  document_type: string;
  file_url?: string | null;
  expiry_date?: string | null;
  verified: boolean;
  created_at: string;
}

interface StaffProfile {
  id: string;
  full_name: string;
  department: string;
}

interface DocumentTypeOption {
  value: string;
  label: string;
}

const DOCUMENT_TYPES: DocumentTypeOption[] = [
  { value: "certification", label: "Certification" },
  { value: "training", label: "Training Record" },
  { value: "license", label: "License" },
  { value: "policy", label: "Signed Policy" },
  { value: "identification", label: "Identification" },
  { value: "health_card", label: "Health Card" },
  { value: "background_check", label: "Background Check" },
  { value: "contract", label: "Employment Contract" },
  { value: "other", label: "Other" },
];

const DOCUMENT_TYPE_OPTIONS = DOCUMENT_TYPES;

// ─── Helpers ─────────────────────────────────────────────────
function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function toLocalDateInput(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// ─── Status helpers ──────────────────────────────────────────
type StatusKey = "valid" | "expiring_soon" | "expired" | "missing" | "unverified";

function getDocStatus(
  doc: StaffDocument,
  now: Date
): StatusKey {
  if (!doc.verified) return "unverified";
  if (!doc.expiry_date) return "valid";
  const expiry = new Date(doc.expiry_date);
  if (expiry < now) return "expired";
  if (expiry < new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)) return "expiring_soon";
  return "valid";
}

function getStatusBadgeClass(status: StatusKey): string {
  switch (status) {
    case "valid":
      return "badge badge-green";
    case "expiring_soon":
      return "badge badge-amber";
    case "expired":
      return "badge badge-red";
    case "missing":
      return "badge badge-gray";
    case "unverified":
      return "badge badge-gray";
  }
}

function getStatusLabel(status: StatusKey): string {
  switch (status) {
    case "valid":
      return "Valid";
    case "expiring_soon":
      return "Expiring Soon";
    case "expired":
      return "Expired";
    case "missing":
      return "Missing";
    case "unverified":
      return "Unverified";
  }
}

// ─── Main Page ──────────────────────────────────────────────
export default function CompliancePage() {
  const params = useParams();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [docs, setDocs] = useState<StaffDocument[]>([]);
  const [staff, setStaff] = useState<StaffProfile[]>([]);
  const [orgId, setOrgId] = useState<string | null>(null);

  // Modal state
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [certModalOpen, setCertModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Upload form
  const [uploadForm, setUploadForm] = useState({
    document_name: "",
    document_type: "certification",
    staff_id: "",
    expiry_date: "",
    file: null as File | null,
  });

  // Certification form
  const [certForm, setCertForm] = useState({
    document_name: "",
    staff_id: "",
    expiry_date: "",
    file: null as File | null,
  });

  // ── Data loading ──
  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      if (!cancelled) {
        setLoading(false);
        setError("Request timed out");
      }
    }, 10000);

    (async () => {
      try {
        const { data: venue } = await (supabase as any)
          .from("venues")
          .select("id, organization_id")
          .eq("slug", venueSlug)
          .single();

        if (!cancelled && venue) {
          setOrgId(venue.organization_id);

          const [docRes, staffRes] = await Promise.all([
            (supabase as any)
              .from("staff_documents")
              .select("*")
              .eq("org_id", venue.organization_id),
            (supabase as any)
              .from("staff_profiles")
              .select("id, full_name, department")
              .eq("org_id", venue.organization_id),
          ]);

          if (!cancelled) {
            setDocs(docRes.data || []);
            setStaff(staffRes.data || []);
          }
        }
      } catch (e) {
        if (!cancelled) setError("Failed to load document data");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [venueSlug, supabase]);

  // ── Computed stats ──
  const now = useMemo(() => new Date(), [docs]);

  const stats = useMemo(() => {
    const total = docs.length;
    const verified = docs.filter((d) => d.verified).length;
    const unverified = docs.filter((d) => !d.verified).length;
    const expiringSoon = docs.filter(
      (d) =>
        d.expiry_date &&
        d.verified &&
        new Date(d.expiry_date) > now &&
        new Date(d.expiry_date) < new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)
    ).length;
    const expired = docs.filter(
      (d) => d.expiry_date && d.verified && new Date(d.expiry_date) < now
    ).length;
    return { total, verified, unverified, expiringSoon, expired };
  }, [docs, now]);

  const missingCount = useMemo(() => {
    // Staff with no documents at all are "missing"
    const staffWithDocs = new Set(docs.map((d) => d.staff_id));
    return staff.filter((s) => !staffWithDocs.has(s.id)).length;
  }, [docs, staff]);

  // ── Upload document ──
  const handleUploadSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!uploadForm.document_name) {
        setError("Document name is required");
        return;
      }
      if (!uploadForm.staff_id) {
        setError("Please associate a staff member");
        return;
      }
      if (!orgId) return;

      setSubmitting(true);
      setError("");

      try {
        let fileUrl: string | null = null;

        // Upload file if selected
        if (uploadForm.file) {
          const fileExt = uploadForm.file.name.split(".").pop();
          const fileName = `${Date.now()}_${Math.random().toString(36).slice(2, 10)}.${fileExt}`;
          const filePath = `compliance/${orgId}/${fileName}`;

          const { error: uploadErr } = await (supabase as any).storage
            .from("compliance-documents")
            .upload(filePath, uploadForm.file);

          if (uploadErr) {
            setError("Failed to upload file");
            setSubmitting(false);
            return;
          }

          const { data: urlData } = (supabase as any).storage
            .from("compliance-documents")
            .getPublicUrl(filePath);

          fileUrl = urlData?.publicUrl || null;
        }

        const { error: insertErr } = await (supabase as any)
          .from("staff_documents")
          .insert([
            {
              org_id: orgId,
              staff_id: uploadForm.staff_id,
              document_name: uploadForm.document_name,
              document_type: uploadForm.document_type,
              file_url: fileUrl,
              expiry_date: uploadForm.expiry_date || null,
              verified: false,
            },
          ]);

        if (insertErr) {
          setError("Failed to save document record");
          setSubmitting(false);
          return;
        }

        // Refresh data
        const [docRes] = await Promise.all([
          (supabase as any)
            .from("staff_documents")
            .select("*")
            .eq("org_id", orgId),
        ]);
        setDocs(docRes.data || []);

        setUploadModalOpen(false);
        setUploadForm({
          document_name: "",
          document_type: "certification",
          staff_id: "",
          expiry_date: "",
          file: null,
        });
      } catch {
        setError("Failed to upload document");
      } finally {
        setSubmitting(false);
      }
    },
    [uploadForm, orgId, supabase]
  );

  // ── Add Certification ──
  const handleCertSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!certForm.document_name) {
        setError("Certification name is required");
        return;
      }
      if (!certForm.staff_id) {
        setError("Please select a staff member");
        return;
      }
      if (!orgId) return;

      setSubmitting(true);
      setError("");

      try {
        let fileUrl: string | null = null;

        if (certForm.file) {
          const fileExt = certForm.file.name.split(".").pop();
          const fileName = `cert_${Date.now()}_${Math.random().toString(36).slice(2, 10)}.${fileExt}`;
          const filePath = `compliance/${orgId}/${fileName}`;

          const { error: uploadErr } = await (supabase as any).storage
            .from("compliance-documents")
            .upload(filePath, certForm.file);

          if (uploadErr) {
            setError("Failed to upload certification file");
            setSubmitting(false);
            return;
          }

          const { data: urlData } = (supabase as any).storage
            .from("compliance-documents")
            .getPublicUrl(filePath);

          fileUrl = urlData?.publicUrl || null;
        }

        const { error: insertErr } = await (supabase as any)
          .from("staff_documents")
          .insert([
            {
              org_id: orgId,
              staff_id: certForm.staff_id,
              document_name: certForm.document_name,
              document_type: "certification",
              file_url: fileUrl,
              expiry_date: certForm.expiry_date || null,
              verified: false,
            },
          ]);

        if (insertErr) {
          setError("Failed to save certification");
          setSubmitting(false);
          return;
        }

        const [docRes] = await Promise.all([
          (supabase as any)
            .from("staff_documents")
            .select("*")
            .eq("org_id", orgId),
        ]);
        setDocs(docRes.data || []);

        setCertModalOpen(false);
        setCertForm({
          document_name: "",
          staff_id: "",
          expiry_date: "",
          file: null,
        });
      } catch {
        setError("Failed to add certification");
      } finally {
        setSubmitting(false);
      }
    },
    [certForm, orgId, supabase]
  );

  // ── Verify document ──
  const handleVerify = useCallback(
    async (docId: string) => {
      if (!orgId) return;
      try {
        await (supabase as any)
          .from("staff_documents")
          .update({ verified: true })
          .eq("id", docId)
          .eq("org_id", orgId);

        setDocs((prev) =>
          prev.map((d) => (d.id === docId ? { ...d, verified: true } : d))
        );
      } catch {
        setError("Failed to verify document");
      }
    },
    [orgId, supabase]
  );

  // ── Delete document ──
  const handleDelete = useCallback(
    async (docId: string) => {
      if (!orgId) return;
      if (!confirm("Delete this document record?")) return;
      try {
        await (supabase as any)
          .from("staff_documents")
          .delete()
          .eq("id", docId)
          .eq("org_id", orgId);

        setDocs((prev) => prev.filter((d) => d.id !== docId));
      } catch {
        setError("Failed to delete document");
      }
    },
    [orgId, supabase]
  );

  // ── Document table data ──
  const tableDocs = useMemo(() => {
    return [...docs].sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }, [docs]);

  // ── Compliance matrix ──
  const complianceMatrix = useMemo(() => {
    const departments = [...new Set(staff.map((s) => s.department))].filter(Boolean);
    return departments.map((dept) => {
      const deptStaff = staff.filter((s) => s.department === dept);
      const deptStaffIds = new Set(deptStaff.map((s) => s.id));
      const deptDocs = docs.filter((d) => deptStaffIds.has(d.staff_id));
      const staffWithDocs = new Set(deptDocs.map((d) => d.staff_id));
      const completed = deptStaff.filter((s) => staffWithDocs.has(s.id)).length;
      const total = deptStaff.length;
      const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
      return { department: dept, total, completed, pct };
    });
  }, [docs, staff]);

  // ── Render: Loading state ──
  if (loading) {
    return (
      <section className="workspace">
        <CommandHeader title="Documents & Compliance" subtitle="STAFF · CERTIFICATIONS & POLICIES" />
        <div className="page-scroll">
          <div className="metric-grid">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="metric-card">
                <div className="skeleton-line" style={{ width: "80px", marginBottom: "8px" }} />
                <div className="skeleton-block" style={{ width: "50px" }} />
              </div>
            ))}
          </div>
          <div className="data-table-wrap">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} style={{ padding: "16px" }}>
                <div className="skeleton-line" style={{ width: `${70 + Math.random() * 30}%` }} />
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  // ── Render: Error state ──
  if (error && docs.length === 0) {
    return (
      <section className="workspace">
        <CommandHeader title="Documents & Compliance" subtitle="STAFF · CERTIFICATIONS & POLICIES" />
        <div className="page-scroll">
          <div className="error-state">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--red)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <p className="error-state-message">{error}</p>
            <button className="btn btn-secondary" onClick={() => window.location.reload()}>
              Retry
            </button>
          </div>
        </div>
      </section>
    );
  }

  // ── Render: Empty state ──
  if (!loading && docs.length === 0) {
    return (
      <section className="workspace">
        <CommandHeader
          title="Documents & Compliance"
          subtitle="STAFF · CERTIFICATIONS & POLICIES"
          actions={
            <button className="btn btn-primary btn-sm" onClick={() => setUploadModalOpen(true)}>
              ＋ Upload Document
            </button>
          }
        />
        <div className="page-scroll">
          <div className="empty-state">
            <div className="empty-state-icon">📋</div>
            <h3 className="empty-state-title">No Compliance Documents</h3>
            <p className="empty-state-desc">
              Upload certifications, training records, signed policy documents, and other compliance
              materials for your staff. Keep expiration dates tracked to stay audit-ready.
            </p>
            <div className="empty-state-actions">
              <button className="btn btn-primary" onClick={() => setUploadModalOpen(true)}>
                ＋ Upload Document
              </button>
              <button className="btn btn-secondary" onClick={() => setCertModalOpen(true)}>
                ＋ Add Certification
              </button>
            </div>
          </div>

          {/* Modals for empty state */}
          {uploadModalOpen && (
            <UploadDocumentModal
              form={uploadForm}
              setForm={setUploadForm}
              staff={staff}
              docTypes={DOCUMENT_TYPE_OPTIONS}
              submitting={submitting}
              error={error}
              onClose={() => { setUploadModalOpen(false); setError(""); }}
              onSubmit={handleUploadSubmit}
            />
          )}
          {certModalOpen && (
            <AddCertificationModal
              form={certForm}
              setForm={setCertForm}
              staff={staff}
              submitting={submitting}
              error={error}
              onClose={() => { setCertModalOpen(false); setError(""); }}
              onSubmit={handleCertSubmit}
            />
          )}
        </div>
      </section>
    );
  }

  // ── Render: Data state ──
  return (
    <section className="workspace">
      <CommandHeader
        title="Documents & Compliance"
        subtitle="STAFF · CERTIFICATIONS & POLICIES"
        actions={
          <>
            <button className="btn btn-ghost btn-sm" onClick={() => setCertModalOpen(true)}>
              ＋ Certification
            </button>
            <button className="btn btn-primary btn-sm" onClick={() => setUploadModalOpen(true)}>
              ＋ Upload Document
            </button>
          </>
        }
      />

      <div className="page-scroll">
        {/* Toast error */}
        {error && (
          <div style={{ marginBottom: "12px", padding: "10px 16px", background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: "6px", fontSize: "12px", color: "var(--red)" }}>
            {error}
            <button className="btn btn-ghost btn-sm" style={{ marginLeft: "12px" }} onClick={() => setError("")}>
              Dismiss
            </button>
          </div>
        )}

        {/* ── Metric Cards ── */}
        <div className="metric-grid">
          <div className="metric-card">
            <p className="metric-card-label">Total Documents</p>
            <p className="metric-card-value" style={{ color: "var(--accent)" }}>{stats.total}</p>
          </div>
          <div className="metric-card">
            <p className="metric-card-label">Verified</p>
            <p className="metric-card-value" style={{ color: "var(--green)" }}>{stats.verified}</p>
          </div>
          <div className="metric-card">
            <p className="metric-card-label">Expiring Soon</p>
            <p className="metric-card-value" style={{ color: "var(--amber)" }}>{stats.expiringSoon}</p>
          </div>
          <div className="metric-card">
            <p className="metric-card-label">Expired</p>
            <p className="metric-card-value" style={{ color: "var(--red)" }}>{stats.expired}</p>
          </div>
          <div className="metric-card">
            <p className="metric-card-label">Missing</p>
            <p className="metric-card-value" style={{ color: "var(--muted)" }}>{missingCount}</p>
          </div>
        </div>

        {/* ── Document Table ── */}
        <div className="data-table-wrap" style={{ marginBottom: "24px" }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Document</th>
                <th>Type</th>
                <th>Staff</th>
                <th>Expiry</th>
                <th>Status</th>
                <th style={{ width: "100px", textAlign: "center" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {tableDocs.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: "center", padding: "40px 16px", color: "var(--muted)", fontSize: "13px" }}>
                    No documents found
                  </td>
                </tr>
              ) : (
                tableDocs.slice(0, 50).map((doc) => {
                  const staffMember = staff.find((s) => s.id === doc.staff_id);
                  const status = getDocStatus(doc, now);
                  return (
                    <tr key={doc.id}>
                      <td style={{ fontWeight: 500, color: "var(--text)" }}>
                        {doc.document_name || doc.document_type || "Document"}
                      </td>
                      <td style={{ color: "var(--muted)", fontSize: "12px" }}>
                        {doc.document_type ? doc.document_type.replace(/_/g, " ") : "—"}
                      </td>
                      <td style={{ color: "var(--muted)", fontSize: "12px" }}>
                        {staffMember?.full_name || "—"}
                      </td>
                      <td style={{ fontSize: "12px", color: status === "expired" ? "var(--red)" : status === "expiring_soon" ? "var(--amber)" : "var(--muted)" }}>
                        {formatDate(doc.expiry_date)}
                      </td>
                      <td>
                        <span className={getStatusBadgeClass(status)}>
                          <span className="badge-dot" />
                          {getStatusLabel(status)}
                        </span>
                      </td>
                      <td style={{ textAlign: "center" }}>
                        <div style={{ display: "flex", gap: "4px", justifyContent: "center" }}>
                          {!doc.verified && (
                            <button
                              className="btn btn-ghost btn-sm"
                              onClick={() => handleVerify(doc.id)}
                              title="Verify"
                              style={{ fontSize: "11px" }}
                            >
                              ✓
                            </button>
                          )}
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => handleDelete(doc.id)}
                            title="Delete"
                            style={{ fontSize: "11px", color: "var(--red)" }}
                          >
                            ✕
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* ── Compliance Matrix ── */}
        {complianceMatrix.length > 0 && (
          <div className="data-table-wrap">
            <div style={{ padding: "14px 16px", borderBottom: "1px solid var(--line)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ fontSize: "13px", fontWeight: 600, color: "var(--text)", margin: 0 }}>
                Compliance Matrix
              </h3>
              <span className="label-text" style={{ fontSize: "10px" }}>
                Staff with Documents / Total
              </span>
            </div>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Department</th>
                  <th style={{ textAlign: "center" }}>Staff</th>
                  <th style={{ textAlign: "center" }}>Compliant</th>
                  <th style={{ textAlign: "center" }}>Compliance</th>
                </tr>
              </thead>
              <tbody>
                {complianceMatrix.map((row) => (
                  <tr key={row.department}>
                    <td style={{ fontWeight: 500, color: "var(--text)" }}>{row.department}</td>
                    <td style={{ textAlign: "center", color: "var(--text2)" }}>{row.total}</td>
                    <td style={{ textAlign: "center" }}>
                      <span
                        style={{
                          color: row.pct >= 80 ? "var(--green)" : row.pct >= 50 ? "var(--amber)" : "var(--red)",
                          fontWeight: 600,
                        }}
                      >
                        {row.completed}/{row.total}
                      </span>
                    </td>
                    <td style={{ textAlign: "center" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <div
                          style={{
                            flex: 1,
                            height: "6px",
                            background: "rgba(255,255,255,0.06)",
                            borderRadius: "3px",
                            overflow: "hidden",
                            maxWidth: "120px",
                          }}
                        >
                          <div
                            style={{
                              height: "100%",
                              width: `${row.pct}%`,
                              background: row.pct >= 80 ? "var(--green)" : row.pct >= 50 ? "var(--amber)" : "var(--red)",
                              borderRadius: "3px",
                              transition: "width 0.3s ease",
                            }}
                          />
                        </div>
                        <span
                          className="label-text"
                          style={{
                            fontSize: "11px",
                            color: row.pct >= 80 ? "var(--green)" : row.pct >= 50 ? "var(--amber)" : "var(--red)",
                            minWidth: "36px",
                          }}
                        >
                          {row.pct}%
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Upload Document Modal ── */}
      {uploadModalOpen && (
        <UploadDocumentModal
          form={uploadForm}
          setForm={setUploadForm}
          staff={staff}
          docTypes={DOCUMENT_TYPE_OPTIONS}
          submitting={submitting}
          error={error}
          onClose={() => { setUploadModalOpen(false); setError(""); }}
          onSubmit={handleUploadSubmit}
        />
      )}

      {/* ── Add Certification Modal ── */}
      {certModalOpen && (
        <AddCertificationModal
          form={certForm}
          setForm={setCertForm}
          staff={staff}
          submitting={submitting}
          error={error}
          onClose={() => { setCertModalOpen(false); setError(""); }}
          onSubmit={handleCertSubmit}
        />
      )}
    </section>
  );
}

// ─── Upload Document Modal ──────────────────────────────────
function UploadDocumentModal({
  form,
  setForm,
  staff,
  docTypes,
  submitting,
  error,
  onClose,
  onSubmit,
}: {
  form: {
    document_name: string;
    document_type: string;
    staff_id: string;
    expiry_date: string;
    file: File | null;
  };
  setForm: (f: any) => void;
  staff: StaffProfile[];
  docTypes: DocumentTypeOption[];
  submitting: boolean;
  error: string;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Upload Document</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={onSubmit}>
          <div className="modal-body">
            {error && (
              <div style={{ padding: "8px 12px", background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: "6px", fontSize: "12px", color: "var(--red)" }}>
                {error}
              </div>
            )}

            <div>
              <label className="form-label">Document Name *</label>
              <input
                className="form-input"
                type="text"
                value={form.document_name}
                onChange={(e) => setForm({ ...form, document_name: e.target.value })}
                placeholder="e.g., Food Handler Certificate"
                required
              />
            </div>

            <div>
              <label className="form-label">Document Type</label>
              <select
                className="form-select"
                value={form.document_type}
                onChange={(e) => setForm({ ...form, document_type: e.target.value })}
              >
                {docTypes.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="form-label">Staff Member *</label>
              <select
                className="form-select"
                value={form.staff_id}
                onChange={(e) => setForm({ ...form, staff_id: e.target.value })}
                required
              >
                <option value="">Select staff member...</option>
                {staff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.full_name} {s.department ? `(${s.department})` : ""}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="form-label">Expiry Date</label>
              <input
                className="form-input"
                type="date"
                value={form.expiry_date}
                onChange={(e) => setForm({ ...form, expiry_date: e.target.value })}
              />
            </div>

            <div>
              <label className="form-label">File Upload</label>
              <input
                className="form-input"
                type="file"
                accept=".pdf,.doc,.docx,.jpg,.png,.jpeg"
                onChange={(e) => {
                  const file = e.target.files?.[0] || null;
                  setForm({ ...form, file });
                }}
              />
              <p className="label-text" style={{ marginTop: "4px", fontSize: "10px" }}>
                Accepted: PDF, DOC, JPG, PNG
              </p>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? "Uploading..." : "Upload Document"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Add Certification Modal ─────────────────────────────────
function AddCertificationModal({
  form,
  setForm,
  staff,
  submitting,
  error,
  onClose,
  onSubmit,
}: {
  form: {
    document_name: string;
    staff_id: string;
    expiry_date: string;
    file: File | null;
  };
  setForm: (f: any) => void;
  staff: StaffProfile[];
  submitting: boolean;
  error: string;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Add Certification</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={onSubmit}>
          <div className="modal-body">
            {error && (
              <div style={{ padding: "8px 12px", background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: "6px", fontSize: "12px", color: "var(--red)" }}>
                {error}
              </div>
            )}

            <div>
              <label className="form-label">Certification Name *</label>
              <input
                className="form-input"
                type="text"
                value={form.document_name}
                onChange={(e) => setForm({ ...form, document_name: e.target.value })}
                placeholder="e.g., CPR Certification, ServeSafe"
                required
              />
            </div>

            <div>
              <label className="form-label">Staff Member *</label>
              <select
                className="form-select"
                value={form.staff_id}
                onChange={(e) => setForm({ ...form, staff_id: e.target.value })}
                required
              >
                <option value="">Select staff member...</option>
                {staff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.full_name} {s.department ? `(${s.department})` : ""}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="form-label">Expiry Date</label>
              <input
                className="form-input"
                type="date"
                value={form.expiry_date}
                onChange={(e) => setForm({ ...form, expiry_date: e.target.value })}
              />
            </div>

            <div>
              <label className="form-label">Supporting Document</label>
              <input
                className="form-input"
                type="file"
                accept=".pdf,.doc,.docx,.jpg,.png,.jpeg"
                onChange={(e) => {
                  const file = e.target.files?.[0] || null;
                  setForm({ ...form, file });
                }}
              />
              <p className="label-text" style={{ marginTop: "4px", fontSize: "10px" }}>
                Accepted: PDF, DOC, JPG, PNG
              </p>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? "Saving..." : "Add Certification"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}