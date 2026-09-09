"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { PromotersRepository } from "@/lib/repositories/promoters";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { listPromotersAction } from "@/lib/actions/db";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { PageSkeleton, PageError, PageEmpty } from "@/components/layout/PageStates";
import { Table, type TableColumn, type TableRow } from "@/components/theatre/Table";

/* ─────────── Types ─────────── */

interface PromoterStats {
  activePromoters: number;
  totalPromoters: number;
  tonightBookings: number;
  tonightGuests: number;
  totalGuestsGenerated: number;
  totalRevenue: number;
  totalCommissionDue: number;
  commissionPaid: number;
  commissionPending: number;
}

interface PromoterFormData {
  full_name: string;
  phone: string;
  email: string;
  commission_rate: number;
  code: string;
  status: string;
}

const EMPTY_FORM: PromoterFormData = {
  full_name: "",
  phone: "",
  email: "",
  commission_rate: 10,
  code: "",
  status: "active",
};

const STATUS_OPTIONS = ["all", "active", "inactive"] as const;

/* ─────────── Helpers ─────────── */

function formatCurrency(val: number | null | undefined) {
  if (val == null || val === 0) return "AED 0";
  return `AED ${val.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}

function formatDate(dateStr: string) {
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  } catch {
    return "—";
  }
}

function formatTime(dateStr: string) {
  try {
    const d = new Date(dateStr);
    return d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
  } catch {
    return "—";
  }
}

/* ─────────── Summary Card ─────────── */

function SummaryCard({
  label,
  value,
  color = "#d4a94d",
  icon,
  subtitle,
}: {
  label: string;
  value: number | string;
  color?: string;
  icon: string;
  subtitle?: string;
}) {
  return (
    <div className="metric-card">
      <div className="flex items-start justify-between">
        <span className="metric-card-label">{label}</span>
        <span style={{ fontSize: 18, opacity: 0.6 }}>{icon}</span>
      </div>
      <p className="metric-card-value" style={{ color }}>
        {typeof value === "number" ? value.toLocaleString() : value}
      </p>
      {subtitle && (
        <p className="text-[10px] text-[#5d6463] mt-1">{subtitle}</p>
      )}
    </div>
  );
}

/* ─────────── Status Badge ─────────── */

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    active: "#57c98a",
    inactive: "#6b7280",
  };
  const bg = colors[status] || "#6b7280";
  return (
    <span
      className="px-2 py-0.5 rounded text-[10px] font-bold uppercase"
      style={{ backgroundColor: `${bg}20`, color: bg }}
    >
      {status}
    </span>
  );
}

/* ─────────── Promoter Drawer ─────────── */

function PromoterDrawer({
  promoter,
  attributions,
  bookingHistory,
  onClose,
}: {
  promoter: any;
  attributions: any[];
  bookingHistory: any[];
  onClose: () => void;
}) {
  const totalRevenue = attributions.reduce((s: number, a: any) => s + (parseFloat(a.revenue) || 0), 0);
  const totalCommission = attributions.reduce((s: number, a: any) => s + (parseFloat(a.commission) || 0), 0);
  const verifiedAttributions = attributions.filter((a: any) => a.verified_at);

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />
      {/* Drawer panel */}
      <div
        className="fixed top-0 right-0 z-50 h-full w-full max-w-[520px] bg-[#0d0f10] border-l border-[#ffffff0d] shadow-2xl overflow-y-auto"
        style={{ animation: "slideIn 0.25s ease-out" }}
      >
        <style jsx>{`
          @keyframes slideIn {
            from { transform: translateX(100%); }
            to { transform: translateX(0); }
          }
        `}</style>

        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-[#ffffff0d] sticky top-0 bg-[#0d0f10] z-10">
          <div>
            <p className="text-[9px] uppercase tracking-widest text-[#5d6463] font-semibold mb-1">Promoter Profile</p>
            <h2 className="text-lg font-bold text-white">{promoter.full_name || "Unknown"}</h2>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white p-1">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Quick Info */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-[#ffffff08] rounded-lg p-4">
              <p className="text-[10px] uppercase tracking-wider text-[#5d6463] mb-1">Phone</p>
              <p className="text-sm text-white font-medium">{promoter.phone || "—"}</p>
            </div>
            <div className="bg-[#ffffff08] rounded-lg p-4">
              <p className="text-[10px] uppercase tracking-wider text-[#5d6463] mb-1">Email</p>
              <p className="text-sm text-white font-medium">{promoter.email || "—"}</p>
            </div>
            <div className="bg-[#ffffff08] rounded-lg p-4">
              <p className="text-[10px] uppercase tracking-wider text-[#5d6463] mb-1">Booking Code</p>
              <p className="text-sm font-mono text-[#d4a94d] font-bold">{promoter.code || "—"}</p>
            </div>
            <div className="bg-[#ffffff08] rounded-lg p-4">
              <p className="text-[10px] uppercase tracking-wider text-[#5d6463] mb-1">Commission Rate</p>
              <p className="text-sm text-white font-medium">{promoter.commission_rate || 0}%</p>
            </div>
          </div>

          {/* Commission Summary */}
          <div>
            <h3 className="text-[11px] font-semibold text-white uppercase tracking-wider mb-3">Commission & Settlement</h3>
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-[#57c98a10] border border-[#57c98a20] rounded-lg p-3 text-center">
                <p className="text-lg font-bold text-[#57c98a]">{formatCurrency(totalRevenue)}</p>
                <p className="text-[9px] uppercase text-[#5d6463] mt-1">Revenue</p>
              </div>
              <div className="bg-[#d4a94d10] border border-[#d4a94d20] rounded-lg p-3 text-center">
                <p className="text-lg font-bold text-[#d4a94d]">{formatCurrency(totalCommission)}</p>
                <p className="text-[9px] uppercase text-[#5d6463] mt-1">Commission</p>
              </div>
              <div className="bg-[#3b82f610] border border-[#3b82f620] rounded-lg p-3 text-center">
                <p className="text-lg font-bold text-[#3b82f6]">{verifiedAttributions.length}/{attributions.length}</p>
                <p className="text-[9px] uppercase text-[#5d6463] mt-1">Verified</p>
              </div>
            </div>
          </div>

          {/* Booking History */}
          <div>
            <h3 className="text-[11px] font-semibold text-white uppercase tracking-wider mb-3">
              Booking History ({bookingHistory.length})
            </h3>
            {bookingHistory.length === 0 ? (
              <div className="text-center py-8 text-[#5d6463] text-[12px]">No booking history</div>
            ) : (
              <div className="space-y-2 max-h-[300px] overflow-y-auto">
                {bookingHistory.slice(0, 20).map((booking: any) => {
                  const guest = booking.guest;
                  const rev = parseFloat(booking.minimum_spend) || 0;
                  return (
                    <div key={booking.id} className="bg-[#ffffff06] rounded-lg p-3 border border-[#ffffff0a]">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <p className="text-[12px] font-semibold text-white">
                            {guest?.full_name || "Unknown Guest"}
                          </p>
                          <p className="text-[10px] text-[#5d6463]">
                            {formatDate(booking.arrival_at)} · {formatTime(booking.arrival_at)}
                          </p>
                        </div>
                        <span className="text-[11px] font-mono text-[#57c98a]">
                          {formatCurrency(rev)}
                        </span>
                      </div>
                      <div className="flex gap-3 text-[10px] text-[#5d6463]">
                        <span>{booking.guest_count || "?"} pax</span>
                        <StatusBadge status={booking.status || "unknown"} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Attributions / Commission Lines */}
          <div>
            <h3 className="text-[11px] font-semibold text-white uppercase tracking-wider mb-3">
              Commission Lines ({attributions.length})
            </h3>
            {attributions.length === 0 ? (
              <div className="text-center py-8 text-[#5d6463] text-[12px]">No commission records</div>
            ) : (
              <div className="space-y-2 max-h-[300px] overflow-y-auto">
                {attributions.slice(0, 20).map((attr: any) => {
                  const guest = attr.guest;
                  const guestName = guest?.full_name || "Unknown";
                  const verified = !!attr.verified_at;
                  return (
                    <div key={attr.id} className="bg-[#ffffff06] rounded-lg p-3 border border-[#ffffff0a]">
                      <div className="flex justify-between items-start mb-1">
                        <p className="text-[12px] font-semibold text-white">{guestName}</p>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-mono text-[#d4a94d]">{formatCurrency(parseFloat(attr.commission) || 0)}</span>
                          {verified ? (
                            <span className="text-[10px] text-[#57c98a]">✓ Settled</span>
                          ) : (
                            <span className="text-[10px] text-[#f59e0b]">Pending</span>
                          )}
                        </div>
                      </div>
                      <div className="flex justify-between text-[10px] text-[#5d6463]">
                        <span>Revenue: {formatCurrency(parseFloat(attr.revenue) || 0)}</span>
                        <span>{formatDate(attr.claimed_at)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

/* ─────────── Add / Edit Promoter Modal ─────────── */

function PromoterModal({
  isOpen,
  editingPromoter,
  formData,
  onChange,
  onSave,
  onClose,
  saving,
}: {
  isOpen: boolean;
  editingPromoter: any;
  formData: PromoterFormData;
  onChange: (data: PromoterFormData) => void;
  onSave: (e: React.FormEvent) => void;
  onClose: () => void;
  saving: boolean;
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-md bg-[#1a1a1a] rounded-lg shadow-xl border border-[#333] p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-white">
            {editingPromoter ? "Edit Promoter" : "New Promoter"}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <form onSubmit={onSave} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1">Full Name *</label>
            <input
              type="text"
              value={formData.full_name}
              onChange={(e) => onChange({ ...formData, full_name: e.target.value })}
              className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1">Phone *</label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => onChange({ ...formData, phone: e.target.value })}
                className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1">Email</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => onChange({ ...formData, email: e.target.value })}
                className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1">Commission Rate %</label>
              <input
                type="number"
                value={formData.commission_rate}
                onChange={(e) => onChange({ ...formData, commission_rate: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                min="0"
                max="100"
                step="0.5"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1">Booking Code</label>
              <input
                type="text"
                value={formData.code}
                onChange={(e) => onChange({ ...formData, code: e.target.value.toUpperCase() })}
                className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm font-mono uppercase"
                placeholder="e.g. PROMO-001"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1">Status</label>
            <select
              value={formData.status}
              onChange={(e) => onChange({ ...formData, status: e.target.value })}
              className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>

          <div className="flex gap-3 justify-end pt-4 border-t border-[#333]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm text-gray-300 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-sm rounded bg-[#d4a94d] text-black font-semibold hover:bg-[#e0b85e] disabled:opacity-50 transition-colors"
            >
              {saving ? "Saving..." : editingPromoter ? "Update" : "Create Promoter"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ─────────── Action Menu ─────────── */

function ActionMenu({
  isOpen,
  onAction,
  onClose,
}: {
  isOpen: boolean;
  onAction: (action: string) => void;
  onClose: () => void;
}) {
  if (!isOpen) return null;

  const actions = [
    { key: "view", label: "View Profile", icon: "◉" },
    { key: "edit", label: "Edit", icon: "✎" },
    { key: "delete", label: "Delete", icon: "✕", danger: true },
  ];

  return (
    <>
      <div className="fixed inset-0 z-30" onClick={onClose} />
      <div className="absolute right-0 top-full mt-1 z-40 w-44 bg-[#1a1a1a] border border-[#333] rounded-lg shadow-xl overflow-hidden">
        {actions.map((action) => (
          <button
            key={action.key}
            onClick={() => {
              onAction(action.key);
              onClose();
            }}
            className="w-full flex items-center gap-3 px-4 py-2.5 text-left text-[12px] hover:bg-[#ffffff0a] transition-colors"
            style={{ color: action.danger ? "#ef4444" : "#e0e0e0" }}
          >
            <span style={{ opacity: 0.6, fontSize: 14 }}>{action.icon}</span>
            {action.label}
          </button>
        ))}
      </div>
    </>
  );
}

/* ─────────── Main Page ─────────── */

export default function PromotersPage() {
  const params = useParams();
  const router = useRouter();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";

  // Data state
  const [promoters, setPromoters] = useState<any[]>([]);
  const [stats, setStats] = useState<PromoterStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const cancelledRef = useRef(false);

  // UI state
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPromoter, setEditingPromoter] = useState<any>(null);
  const [formData, setFormData] = useState<PromoterFormData>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  // Drawer state
  const [drawerPromoter, setDrawerPromoter] = useState<any>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [drawerAttributions, setDrawerAttributions] = useState<any[]>([]);
  const [drawerBookingHistory, setDrawerBookingHistory] = useState<any[]>([]);
  const [drawerLoading, setDrawerLoading] = useState(false);

  // Action menu state
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  // Venue resolution
  const [venueId, setVenueId] = useState("");
  const [organizationId, setOrganizationId] = useState("");

  // Safety timeout
  useEffect(() => {
    const timer = setTimeout(() => {
      if (loading && !cancelledRef.current) {
        setLoading(false);
        setError("Request timed out. The database may be unreachable.");
      }
    }, 15000);
    return () => clearTimeout(timer);
  }, [loading]);

  // Resolve venue
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        // Try direct query first
        const { data: venue } = await (supabase as any)
          .from("venues")
          .select("id, organization_id")
          .eq("slug", venueSlug)
          .maybeSingle();

        if (!cancelled && venue) {
          setVenueId((venue as any).id);
          setOrganizationId((venue as any).organization_id);
          return;
        }

        // Fallback API
        const res = await fetch(`/api/venues?slug=${encodeURIComponent(venueSlug)}`);
        if (!cancelled && res.ok) {
          const body = await res.json();
          const v = body?.venues?.[0] || body?.venue || body?.data;
          if (v) {
            setVenueId(v.id);
            setOrganizationId(v.organization_id);
            return;
          }
        }
        if (!cancelled) {
          setError("Venue not found");
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          setError("Failed to load venue context");
          setLoading(false);
        }
      }
    })();
    return () => { cancelled = true; };
  }, [venueSlug, supabase]);

  // Load data
  const loadData = useCallback(async () => {
    if (!organizationId || !venueId) return;
    cancelledRef.current = false;
    try {
      setLoading(true);
      setError("");

      const promotersData = await listPromotersAction(venueSlug);

      if (!cancelledRef.current) {
        setPromoters(promotersData || []);
        
        // Compute stats locally to bypass schema compatibility limits
        const total = promotersData.length;
        const active = promotersData.filter((p) => p.status === "active").length;
        setStats({
          activePromoters: active,
          totalPromoters: total,
          tonightBookings: 0,
          tonightGuests: 0,
          totalGuestsGenerated: 0,
          totalRevenue: 0,
          totalCommissionDue: 0,
          commissionPaid: 0,
          commissionPending: 0,
        });
      }
    } catch (err: any) {
      console.error("Failed to load promoters:", err);
      if (!cancelledRef.current) {
        setError(err?.message || "Failed to load promoters");
      }
    } finally {
      if (!cancelledRef.current) setLoading(false);
    }
  }, [venueSlug, organizationId, venueId]);

  useEffect(() => {
    if (organizationId && venueId) {
      loadData();
    }
  }, [organizationId, venueId, loadData]);

  // Client-side search (query already passed to repository, but keep for real-time filtering)
  const filteredPromoters = useMemo(() => {
    if (!query) return promoters;
    return promoters.filter((p) => {
      const searchStr = `${p.full_name} ${p.phone} ${p.email || ""} ${p.code || ""}`.toLowerCase();
      return searchStr.includes(query.toLowerCase());
    });
  }, [promoters, query]);

  // CRUD handlers
  const handleOpenNewPromoter = useCallback(() => {
    setEditingPromoter(null);
    setFormData(EMPTY_FORM);
    setIsModalOpen(true);
  }, []);

  const handleOpenEditPromoter = useCallback((promoter: any) => {
    setEditingPromoter(promoter);
    setFormData({
      full_name: promoter.full_name || "",
      phone: promoter.phone || "",
      email: promoter.email || "",
      commission_rate: promoter.commission_rate || 10,
      code: promoter.code || "",
      status: promoter.status || "active",
    });
    setIsModalOpen(true);
  }, []);

  const handleSavePromoter = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!formData.full_name || !formData.phone) {
        setError("Name and phone are required");
        return;
      }
      try {
        setSaving(true);
        setError("");

        if (editingPromoter) {
          await PromotersRepository.update(supabase, editingPromoter.id, organizationId, formData);
        } else {
          await PromotersRepository.create(supabase, {
            organization_id: organizationId,
            venue_id: venueId,
            ...formData,
          });
        }

        setEditingPromoter(null);
        setIsModalOpen(false);
        setFormData(EMPTY_FORM);
        await loadData();
      } catch (err) {
        setError("Failed to save promoter");
      } finally {
        setSaving(false);
      }
    },
    [editingPromoter, organizationId, venueId, formData, supabase, loadData]
  );

  const handleDeletePromoter = useCallback(
    async (id: string) => {
      if (!confirm("Are you sure you want to delete this promoter? This action cannot be undone.")) return;
      try {
        await PromotersRepository.delete(supabase, id, organizationId);
        await loadData();
      } catch (err) {
        setError("Failed to delete promoter");
      }
    },
    [supabase, organizationId, loadData]
  );

  // Drawer handlers
  const openDrawer = useCallback(async (promoter: any) => {
    setDrawerPromoter(promoter);
    setIsDrawerOpen(true);
    setDrawerLoading(true);

    try {
      const [attributions, bookingHistory] = await Promise.all([
        PromotersRepository.getAttributions(supabase, {
          organizationId,
          venueId,
          promoterId: promoter.id,
        }),
        promoter.code
          ? PromotersRepository.getBookingHistory(supabase, {
              organizationId,
              venueId,
              promoterCode: promoter.code,
            })
          : Promise.resolve([]),
      ]);
      setDrawerAttributions(attributions || []);
      setDrawerBookingHistory(bookingHistory || []);
    } catch (err) {
      console.error("Failed to load promoter details:", err);
    } finally {
      setDrawerLoading(false);
    }
  }, [supabase, organizationId, venueId]);

  const closeDrawer = useCallback(() => {
    setIsDrawerOpen(false);
    setDrawerPromoter(null);
    setDrawerAttributions([]);
    setDrawerBookingHistory([]);
  }, []);

  const handleAction = useCallback(
    (action: string, promoter: any) => {
      switch (action) {
        case "view":
          openDrawer(promoter);
          break;
        case "edit":
          handleOpenEditPromoter(promoter);
          break;
        case "delete":
          handleDeletePromoter(promoter.id);
          break;
      }
    },
    [openDrawer, handleOpenEditPromoter, handleDeletePromoter]
  );

  // Body scroll lock for drawer
  useEffect(() => {
    if (isDrawerOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => { document.body.style.overflow = ""; };
  }, [isDrawerOpen]);

  // Table columns
  const columns: TableColumn[] = [
    { key: "rank", label: "#", width: "40px", align: "center" },
    { key: "name", label: "PROMOTER", width: "minmax(160px, 1fr)" },
    { key: "phone", label: "PHONE", width: "130px" },
    { key: "code", label: "BOOKING CODE", width: "120px", align: "center" },
    { key: "guests", label: "GUESTS", width: "80px", align: "right" },
    { key: "revenue", label: "REVENUE", width: "110px", align: "right" },
    { key: "commission", label: "COMMISSION", width: "110px", align: "right" },
    { key: "status", label: "STATUS", width: "90px", align: "center" },
    { key: "actions", label: "", width: "50px", align: "center" },
  ];

  // Sort promoters by total revenue descending for ranking
  const rankedPromoters = useMemo(() => {
    return [...filteredPromoters].sort((a, b) => (b.total_revenue || 0) - (a.total_revenue || 0));
  }, [filteredPromoters]);

  const tableRows = rankedPromoters.map((p, idx) => ({
    id: p.id,
    rank: idx + 1,
    name: p.full_name || "—",
    phone: p.phone || "—",
    code: p.code || "—",
    guests: p.total_guests || 0,
    revenue: p.total_revenue || 0,
    commission: p.total_commission || 0,
    status: p.status,
    _promoter: p,
  }));

  const renderCell = (row: TableRow, col: TableColumn) => {
    const promoter = row._promoter;

    switch (col.key) {
      case "rank":
        return (
          <span className="text-[#5d6463] font-mono text-[10px]">{row.rank}</span>
        );
      case "name":
        return (
          <div>
            <div className="text-[12px] font-semibold text-white">{row.name}</div>
            {promoter?.email && (
              <div className="text-[9px] text-[#5d6463]">{promoter.email}</div>
            )}
          </div>
        );
      case "code":
        return (
          <span className="font-mono text-[11px] text-[#d4a94d] font-bold tracking-wider">
            {row.code}
          </span>
        );
      case "guests":
        return (
          <span className="font-mono text-[12px] text-white font-medium tabular-nums">
            {row.guests}
          </span>
        );
      case "revenue":
        return (
          <span className="font-mono text-[11px] text-[#57c98a] font-medium">
            {formatCurrency(row.revenue)}
          </span>
        );
      case "commission":
        return (
          <span className="font-mono text-[11px] text-[#d4a94d] font-medium">
            {formatCurrency(row.commission)}
          </span>
        );
      case "status":
        return <StatusBadge status={row.status} />;
      case "actions": {
        const isOpen = openMenuId === row.id;
        return (
          <div style={{ position: "relative" }}>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setOpenMenuId(isOpen ? null : row.id);
              }}
              className="text-gray-400 hover:text-white p-1 rounded transition-colors"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                <circle cx="12" cy="5" r="2" />
                <circle cx="12" cy="12" r="2" />
                <circle cx="12" cy="19" r="2" />
              </svg>
            </button>
            <ActionMenu
              isOpen={isOpen}
              onAction={(action) => handleAction(action, promoter)}
              onClose={() => setOpenMenuId(null)}
            />
          </div>
        );
      }
      default:
        return <span>{row[col.key] ?? "—"}</span>;
    }
  };

  // Status filter counts
  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { all: 0 };
    promoters.forEach((p) => {
      counts.all = (counts.all || 0) + 1;
      counts[p.status] = (counts[p.status] || 0) + 1;
    });
    return counts;
  }, [promoters]);

  // ── Render ──
  return (
    <>
      <section className="workspace">
        <CommandHeader
          title="Promoters"
          subtitle="GUEST ACQUISITION & COMMISSION"
          query={query}
          onQueryChange={setQuery}
          onAlertsClick={() => {}}
          onQuickActionClick={handleOpenNewPromoter}
        />

        <PageWrapper style={{ padding: "40px", display: "flex", flexDirection: "column", gap: "24px" }}>
          {/* Error banner */}
          {error && (
            <div className="p-4 bg-red-500/20 border border-red-500/50 rounded text-red-300 text-sm flex justify-between items-center">
              <span>{error}</span>
              <button onClick={() => setError("")} className="underline text-xs ml-4">Dismiss</button>
            </div>
          )}

          {/* Summary Cards */}
          {!loading && !error && stats && (
            <div className="metric-grid">
              <SummaryCard
                label="Active Promoters"
                value={stats.activePromoters}
                icon="◉"
                color="#57c98a"
                subtitle={`${stats.totalPromoters} total`}
              />
              <SummaryCard
                label="Tonight Bookings"
                value={stats.tonightBookings}
                icon="□"
                color="#3b82f6"
                subtitle={`${stats.tonightGuests} guests expected`}
              />
              <SummaryCard
                label="Guests Generated"
                value={stats.totalGuestsGenerated}
                icon="◈"
                color="#d4a94d"
              />
              <SummaryCard
                label="Total Revenue"
                value={formatCurrency(stats.totalRevenue)}
                icon="＄"
                color="#22c55e"
              />
              <SummaryCard
                label="Commission Due"
                value={formatCurrency(stats.totalCommissionDue)}
                icon="◎"
                color="#f59e0b"
                subtitle={`${stats.commissionPaid > 0 ? formatCurrency(stats.commissionPaid) + " paid" : "All pending"}`}
              />
            </div>
          )}

          {/* Loading state */}
          {loading && !stats && (
            <PageSkeleton lines={6} />
          )}

          {/* Status filter tabs */}
          {!loading && !error && promoters.length > 0 && (
            <div className="flex items-center gap-1 border-b border-[#ffffff0d] pb-3">
              {STATUS_OPTIONS.map((status) => {
                const count = status === "all"
                  ? promoters.length
                  : statusCounts[status] || 0;
                const isActive = statusFilter === status;
                return (
                  <button
                    key={status}
                    onClick={() => setStatusFilter(status)}
                    className="px-4 py-2 text-[11px] font-semibold uppercase tracking-wider rounded-t transition-colors"
                    style={{
                      color: isActive ? "#d4a94d" : "#5d6463",
                      borderBottom: isActive ? "2px solid #d4a94d" : "2px solid transparent",
                    }}
                  >
                    {status} ({count})
                  </button>
                );
              })}
            </div>
          )}

          {/* Empty state */}
          {!loading && !error && tableRows.length === 0 && (
            <PageEmpty
              message={`No ${statusFilter !== "all" ? statusFilter + " " : ""}promoters found. Add your first promoter to start tracking guest acquisition and commissions.`}
              actionLabel="+ Add Promoter"
              action={handleOpenNewPromoter}
            />
          )}

          {/* Promoters table */}
          {!loading && !error && tableRows.length > 0 && (
            <>
              <div className="flex justify-between items-center">
                <div className="text-[12px] text-[#5d6463]">
                  {filteredPromoters.length} promoter{filteredPromoters.length !== 1 ? "s" : ""}
                  {query ? ` matching "${query}"` : ""}
                </div>
                <button
                  onClick={loadData}
                  className="px-3 py-1.5 text-[11px] rounded bg-[#ffffff08] border border-[#ffffff0d] text-[#788080] hover:text-white hover:border-[#ffffff1a] transition-colors flex items-center gap-1.5"
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 2v6h-6M3 12a9 9 0 0115.364-6.364L21 8M3 22v-6h6M21 12a9 9 0 01-15.364 6.364L3 16" />
                  </svg>
                  Refresh
                </button>
              </div>

              <div className="bg-[#1a1a1a] border border-[#333] rounded-lg overflow-hidden shadow-2xl">
                <Table
                  columns={columns}
                  rows={tableRows as any}
                  renderCell={renderCell}
                  striped
                  onRowClick={(row) => openDrawer(row._promoter)}
                />
              </div>
            </>
          )}
        </PageWrapper>
      </section>

      {/* Add/Edit Promoter Modal */}
      <PromoterModal
        isOpen={isModalOpen}
        editingPromoter={editingPromoter}
        formData={formData}
        onChange={setFormData}
        onSave={handleSavePromoter}
        onClose={() => {
          setIsModalOpen(false);
          setEditingPromoter(null);
          setFormData(EMPTY_FORM);
        }}
        saving={saving}
      />

      {/* Promoter Profile Drawer */}
      {isDrawerOpen && drawerPromoter && (
        <>
          {drawerLoading ? (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
              <div className="bg-[#1a1a1a] rounded-lg p-6 border border-[#333] shadow-xl">
                <div className="flex items-center gap-3">
                  <div className="w-5 h-5 border-2 border-[#d4a94d] border-t-transparent rounded-full animate-spin" />
                  <span className="text-sm text-gray-300">Loading profile...</span>
                </div>
              </div>
            </div>
          ) : (
            <PromoterDrawer
              promoter={drawerPromoter}
              attributions={drawerAttributions}
              bookingHistory={drawerBookingHistory}
              onClose={closeDrawer}
            />
          )}
        </>
      )}
    </>
  );
}