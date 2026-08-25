"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { 
  listReservationsAction, 
  createReservationAction, 
  updateReservationAction, 
  updateReservationStatusAction, 
  deleteReservationAction, 
  getReservationSummaryStatsAction 
} from "@/lib/actions/db";

import { CommandHeader } from "@/components/layout/CommandHeader";
import { SummaryCards } from "@/components/reservations/SummaryCards";
import { FilterToolbar } from "@/components/reservations/FilterToolbar";
import { ReservationStatusBadge } from "@/components/reservations/ReservationStatusBadge";
import { ActionMenu } from "@/components/reservations/ActionMenu";
import { NewReservationModal } from "@/components/reservations/NewReservationModal";
import { ReservationDetailDrawer } from "@/components/reservations/ReservationDetailDrawer";
import { MobileReservationCard } from "@/components/reservations/MobileReservationCard";

function formatDate(dateString: string) {
  try {
    const d = new Date(dateString);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  } catch { return "-"; }
}

function formatTime(dateString: string) {
  try {
    const d = new Date(dateString);
    return d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
  } catch { return "-"; }
}

function formatCurrency(val: number | null | undefined) {
  if (val == null || val === 0) return "—";
  return `AED ${val.toLocaleString()}`;
}

export default function ReservationsPage() {
  const params = useParams();
  const router = useRouter();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";

  // Data state
  const [reservations, setReservations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [stats, setStats] = useState<any>(null);
  const [statsLoading, setStatsLoading] = useState(true);

  // UI state
  const [query, setQuery] = useState("");
  const [activeStatus, setActiveStatus] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  // Modal / Drawer state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingReservation, setEditingReservation] = useState<any>(null);
  const [drawerReservation, setDrawerReservation] = useState<any>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Open action menu ref
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  // Safety timeout
  useEffect(() => {
    const timer = setTimeout(() => {
      if (loading) {
        setLoading(false);
        setError("Request timed out. Please check your connection and try again.");
      }
    }, 15000);
    return () => clearTimeout(timer);
  }, [loading]);

  // Load data
  const loadReservations = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const filters: any = {};
      if (activeStatus !== "all") filters.status = activeStatus;
      if (dateFrom) filters.dateFrom = dateFrom;
      if (dateTo) filters.dateTo = dateTo;
      if (query) filters.search = query;

      const data = await listReservationsAction(venueSlug, filters);
      setReservations(data || []);
    } catch (err: any) {
      console.error("Failed to load reservations:", err);
      setError(err?.message || "Failed to load reservations");
    } finally {
      setLoading(false);
    }
  }, [supabase, activeStatus, dateFrom, dateTo, query]);

  const loadStats = useCallback(async () => {
    try {
      setStatsLoading(true);
      const s = await getReservationSummaryStatsAction(venueSlug);
      setStats(s);
    } catch (err) {
      console.error("Failed to load stats:", err);
    } finally {
      setStatsLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    loadReservations();
  }, [loadReservations]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  // Status counts
  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { all: 0 };
    reservations.forEach((r) => {
      counts.all = (counts.all || 0) + 1;
      counts[r.status] = (counts[r.status] || 0) + 1;
    });
    return counts;
  }, [reservations]);

  const hasActiveFilters = !!(query || dateFrom || dateTo || statusFilter !== "all");

  const clearFilters = () => {
    setQuery("");
    setDateFrom("");
    setDateTo("");
    setStatusFilter("all");
    setActiveStatus("all");
  };

  // Reservation CRUD
  const handleSaveReservation = useCallback(
    async (data: any) => {
      try {
        if (editingReservation) {
          await updateReservationAction(venueSlug, editingReservation.id, data);
        } else {
          await createReservationAction(venueSlug, data);
        }
        setEditingReservation(null);
        await loadReservations();
        await loadStats();
      } catch (err) {
        console.error("Failed to save reservation:", err);
        throw err;
      }
    },
    [supabase, editingReservation, loadReservations, loadStats]
  );

  const handleStatusAction = useCallback(
    async (action: string, reservation: any) => {
      const statusMap: Record<string, string> = {
        confirm: "confirmed",
        mark_arrived: "arrived",
        mark_seated: "seated",
        mark_paid: "paid",
        mark_completed: "completed",
        cancel: "cancelled",
        mark_no_show: "no_show",
      };

      const targetStatus = statusMap[action];

      if (targetStatus) {
        // Optimistic update
        const prevReservations = [...reservations];
        setReservations((prev) =>
          prev.map((r) => (r.id === reservation.id ? { ...r, status: targetStatus } : r))
        );

        try {
          await updateReservationStatusAction(venueSlug, reservation.id, {
            status: targetStatus,
            changed_by: "staff",
          });
          await loadReservations();
          await loadStats();
        } catch (err) {
          // Rollback on failure
          setReservations(prevReservations);
          console.error("Failed to update status:", err);
          setError("Failed to update reservation status");
        }
      }

      if (action === "delete") {
        try {
          await deleteReservationAction(venueSlug, reservation.id);
          await loadReservations();
          await loadStats();
        } catch (err) {
          console.error("Failed to delete:", err);
          setError("Failed to delete reservation");
        }
      }

      if (action === "duplicate") {
        try {
          const { id, created_at, updated_at, ...rest } = reservation;
          await createReservationAction(venueSlug, rest);
          await loadReservations();
          await loadStats();
        } catch (err) {
          console.error("Failed to duplicate:", err);
          setError("Failed to duplicate reservation");
        }
      }

      if (action === "view") {
        setDrawerReservation(reservation);
        setIsDrawerOpen(true);
      }

      if (action === "edit") {
        setEditingReservation(reservation);
        setIsModalOpen(true);
      }

      if (action === "assign_table") {
        setEditingReservation(reservation);
        setIsModalOpen(true);
      }

      if (action === "send_confirmation" || action === "resend") {
        try {
          const newStatus = action === "resend" ? "queued" : "queued";
          await updateReservationAction(venueSlug, reservation.id, {
            confirmation_status: newStatus,
          });
          await loadReservations();
        } catch (err) {
          console.error("Failed to send confirmation:", err);
          setError("Failed to send confirmation");
        }
      }

      setOpenMenuId(null);
    },
    [supabase, loadReservations, loadStats, reservations]
  );

  // Open new reservation modal
  const openNewReservation = () => {
    setEditingReservation(null);
    setIsModalOpen(true);
  };

  // Table columns
  const columns = [
    { key: "guest", label: "GUEST", width: "minmax(160px, 1fr)" },
    { key: "contact", label: "CONTACT", width: "minmax(140px, 1fr)" },
    { key: "datetime", label: "DATE & TIME", width: "minmax(140px, 1fr)" },
    { key: "guests", label: "PAX", width: "60px", align: "center" as const },
    { key: "event", label: "EVENT", width: "minmax(100px, 1fr)" },
    { key: "table", label: "TABLE", width: "minmax(90px, 1fr)" },
    { key: "promoter", label: "PROMOTER", width: "minmax(90px, 1fr)" },
    { key: "minSpend", label: "MIN SPEND", width: "100px", align: "right" as const },
    { key: "deposit", label: "DEPOSIT", width: "90px", align: "right" as const },
    { key: "status", label: "STATUS", width: "minmax(100px, 1fr)" },
    { key: "confirmation", label: "CONFIRM", width: "80px", align: "center" as const },
    { key: "actions", label: "", width: "50px", align: "center" as const },
  ];

  const gridCols = columns.map((c) => c.width).join(" ");

  // Render table cell
  const renderCell = (res: any, colKey: string) => {
    switch (colKey) {
      case "guest": {
        const name = res.guest_name || res.contact_phone?.split(",")[0]?.trim() || "Unknown";
        return (
          <div style={{ fontWeight: 600, color: "#e0e0e0", fontSize: "12px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {name}
          </div>
        );
      }
      case "contact": {
        const phone = res.contact_phone || "-";
        const email = res.contact_email;
        return (
          <div>
            <div style={{ color: "#a0b0b0", fontSize: "11px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {phone}
            </div>
            {email && (
              <div style={{ color: "#5d6463", fontSize: "9px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {email}
              </div>
            )}
          </div>
        );
      }
      case "datetime": {
        return (
          <div>
            <div style={{ color: "#e0e0e0", fontSize: "11px", fontWeight: 500 }}>
              {formatDate(res.arrival_at)}
            </div>
            <div style={{ color: "#5d6463", fontSize: "10px" }}>
              {formatTime(res.arrival_at)}
            </div>
          </div>
        );
      }
      case "guests": {
        return (
          <span style={{ color: "#e0e0e0", fontSize: "12px", fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
            {res.guest_count ?? "-"}
          </span>
        );
      }
      case "event": {
        return (
          <span style={{ color: "#a0b0b0", fontSize: "11px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {res.event_name || "—"}
          </span>
        );
      }
      case "table": {
        const tableName = res.table_name || res.table_code;
        return (
          <span style={{ color: tableName ? "#d8aa55" : "#5d6463", fontSize: "11px", fontWeight: 500 }}>
            {tableName || "Unassigned"}
          </span>
        );
      }
      case "promoter": {
        return (
          <span style={{ color: "#a0b0b0", fontSize: "11px" }}>
            {res.promoter_name || "Direct"}
          </span>
        );
      }
      case "minSpend": {
        return (
          <span style={{ color: res.minimum_spend ? "#d8aa55" : "#5d6463", fontSize: "11px", fontVariantNumeric: "tabular-nums" }}>
            {formatCurrency(res.minimum_spend)}
          </span>
        );
      }
      case "deposit": {
        return (
          <span style={{ color: res.deposit_amount ? "#22c55e" : "#5d6463", fontSize: "11px", fontVariantNumeric: "tabular-nums" }}>
            {formatCurrency(res.deposit_amount)}
          </span>
        );
      }
      case "status": {
        return <ReservationStatusBadge status={res.status} size="sm" />;
      }
      case "confirmation": {
        const confStatus = res.confirmation_status || "not_sent";
        const confColors: Record<string, string> = {
          not_sent: "#5d6463",
          queued: "#eab308",
          sent: "#3b82f6",
          delivered: "#22c55e",
          failed: "#ef4444",
        };
        const confLabels: Record<string, string> = {
          not_sent: "—",
          queued: "⋯",
          sent: "✓",
          delivered: "✓✓",
          failed: "✗",
        };
        return (
          <span
            style={{
              fontSize: "12px",
              color: confColors[confStatus] || "#5d6463",
              fontWeight: 600,
              cursor: confStatus === "failed" ? "pointer" : "default",
            }}
            title={confStatus.replace("_", " ").replace(/\b\w/g, (l: string) => l.toUpperCase())}
            onClick={confStatus === "failed" ? () => handleStatusAction("resend", res) : undefined}
          >
            {confLabels[confStatus] || "—"}
          </span>
        );
      }
      case "actions": {
        const isOpen = openMenuId === res.id;
        return (
          <div style={{ position: "relative" }}>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setOpenMenuId(isOpen ? null : res.id);
              }}
              style={{
                background: "none",
                border: "none",
                color: "#5d6463",
                cursor: "pointer",
                padding: "6px 4px",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: "4px",
                transition: "background 0.1s",
              }}
              onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(255,255,255,0.05)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                <circle cx="12" cy="5" r="2" />
                <circle cx="12" cy="12" r="2" />
                <circle cx="12" cy="19" r="2" />
              </svg>
            </button>
            {isOpen && (
              <ActionMenu
                reservation={res}
                onAction={handleStatusAction}
                onClose={() => setOpenMenuId(null)}
              />
            )}
          </div>
        );
      }
      default:
        return <span style={{ color: "#a0b0b0", fontSize: "11px" }}>—</span>;
    }
  };

  // Close drawer when clicking backdrop
  useEffect(() => {
    if (isDrawerOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => { document.body.style.overflow = ""; };
  }, [isDrawerOpen]);

  return (
    <>
      <section style={{ display: "flex", flexDirection: "column", height: "100%", overflow: "hidden" }}>
        <CommandHeader
          title="Reservations"
          subtitle="BOOKING MANAGEMENT"
          query={query}
          onQueryChange={setQuery}
          actions={
            <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
              <button
                onClick={loadReservations}
                style={{
                  padding: "7px 10px",
                  background: "rgba(255,255,255,0.04)",
                  border: "1px solid rgba(255,255,255,0.08)",
                  borderRadius: "6px",
                  color: "#788080",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                  fontSize: "11px",
                  fontFamily: "inherit",
                }}
                title="Refresh"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 2v6h-6M3 12a9 9 0 0115.364-6.364L21 8M3 22v-6h6M21 12a9 9 0 01-15.364 6.364L3 16" />
                </svg>
              </button>
              <button
                onClick={() => router.push(`/v/${venueSlug}/calendar`)}
                style={{
                  padding: "7px 12px",
                  background: "rgba(255,255,255,0.04)",
                  border: "1px solid rgba(255,255,255,0.08)",
                  borderRadius: "6px",
                  color: "#788080",
                  cursor: "pointer",
                  fontSize: "11px",
                  fontWeight: 500,
                  fontFamily: "inherit",
                }}
              >
                Calendar
              </button>
              <button
                onClick={() => router.push(`/v/${venueSlug}/floor`)}
                style={{
                  padding: "7px 12px",
                  background: "rgba(255,255,255,0.04)",
                  border: "1px solid rgba(255,255,255,0.08)",
                  borderRadius: "6px",
                  color: "#788080",
                  cursor: "pointer",
                  fontSize: "11px",
                  fontWeight: 500,
                  fontFamily: "inherit",
                }}
              >
                Floor View
              </button>
              <button
                onClick={openNewReservation}
                style={{
                  padding: "7px 14px",
                  background: "rgba(216, 170, 85, 0.12)",
                  border: "1px solid rgba(216, 170, 85, 0.3)",
                  borderRadius: "6px",
                  color: "#d8aa55",
                  fontSize: "11px",
                  fontWeight: 600,
                  cursor: "pointer",
                  fontFamily: "inherit",
                  whiteSpace: "nowrap",
                }}
              >
                + New Reservation
              </button>
            </div>
          }
        />

        <div
          style={{
            flex: 1,
            overflowY: "auto",
            padding: "24px 28px",
            display: "flex",
            flexDirection: "column",
            gap: "20px",
          }}
        >
          {/* Summary Cards */}
          <SummaryCards stats={stats} loading={statsLoading} />

          {/* Error Alert */}
          {error && (
            <div
              style={{
                padding: "12px 16px",
                background: "rgba(239, 68, 68, 0.08)",
                border: "1px solid rgba(239, 68, 68, 0.2)",
                borderRadius: "6px",
                color: "#ef4444",
                fontSize: "11px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <span>{error}</span>
              <div style={{ display: "flex", gap: "8px" }}>
                <button
                  onClick={() => { setError(""); loadReservations(); }}
                  style={{
                    padding: "4px 10px",
                    background: "rgba(239, 68, 68, 0.1)",
                    border: "1px solid rgba(239, 68, 68, 0.3)",
                    borderRadius: "4px",
                    color: "#ef4444",
                    fontSize: "10px",
                    fontWeight: 600,
                    cursor: "pointer",
                    fontFamily: "inherit",
                  }}
                >
                  Retry
                </button>
                <button
                  onClick={() => setError("")}
                  style={{
                    background: "none",
                    border: "none",
                    color: "#ef4444",
                    cursor: "pointer",
                    fontSize: "16px",
                    padding: "0 4px",
                    fontFamily: "inherit",
                  }}
                >
                  ×
                </button>
              </div>
            </div>
          )}

          {/* Filter Toolbar */}
          <FilterToolbar
            searchQuery={query}
            onSearchChange={setQuery}
            dateFrom={dateFrom}
            dateTo={dateTo}
            onDateFromChange={setDateFrom}
            onDateToChange={setDateTo}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            onClearFilters={clearFilters}
            hasActiveFilters={hasActiveFilters}
            statusCounts={statusCounts}
            activeStatus={activeStatus}
            onStatusTabChange={(s) => {
              setActiveStatus(s);
              setStatusFilter(s);
            }}
          />

          {/* Desktop Table */}
          <div className="reservations-desktop-table">
            {loading ? (
              <div
                style={{
                  background: "#111414",
                  border: "1px solid rgba(255,255,255,0.05)",
                  borderRadius: "8px",
                  overflow: "hidden",
                }}
              >
                {/* Skeleton header */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: gridCols,
                    gap: "12px",
                    padding: "12px 16px",
                    background: "#0a0c0c",
                    borderBottom: "1px solid rgba(255,255,255,0.05)",
                  }}
                >
                  {columns.map((col) => (
                    <div
                      key={col.key}
                      style={{
                        fontSize: "9px",
                        color: "#5d6463",
                        fontWeight: 600,
                        letterSpacing: "1px",
                        textTransform: "uppercase",
                        textAlign: col.align || "left",
                      }}
                    >
                      {col.label}
                    </div>
                  ))}
                </div>
                {/* Skeleton rows */}
                {Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={i}
                    style={{
                      display: "grid",
                      gridTemplateColumns: gridCols,
                      gap: "12px",
                      padding: "16px 16px",
                      borderBottom: "1px solid rgba(255,255,255,0.03)",
                      alignItems: "center",
                      minHeight: "68px",
                    }}
                  >
                    {columns.map((col) => (
                      <div
                        key={col.key}
                        style={{
                          height: "12px",
                          background: "rgba(255,255,255,0.03)",
                          borderRadius: "4px",
                          animation: "shimmer 1.5s ease-in-out infinite",
                          animationDelay: `${i * 0.1}s`,
                        }}
                      />
                    ))}
                  </div>
                ))}
              </div>
            ) : reservations.length === 0 ? (
              <div
                style={{
                  background: "#111414",
                  border: "1px solid rgba(255,255,255,0.05)",
                  borderRadius: "8px",
                  padding: "60px 40px",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: "16px",
                  textAlign: "center",
                }}
              >
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#5d6463" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
                  <polyline points="13 2 13 9 20 9" />
                </svg>
                <p style={{ color: "#5d6463", fontSize: "13px", fontWeight: 400, margin: 0 }}>
                  {hasActiveFilters ? "No reservations match your search criteria" : "No reservations yet"}
                </p>
                {!hasActiveFilters && (
                  <button
                    onClick={openNewReservation}
                    style={{
                      padding: "8px 20px",
                      background: "rgba(216, 170, 85, 0.1)",
                      border: "1px solid rgba(216, 170, 85, 0.3)",
                      borderRadius: "6px",
                      color: "#d8aa55",
                      fontSize: "12px",
                      fontWeight: 600,
                      cursor: "pointer",
                      fontFamily: "inherit",
                    }}
                  >
                    Create your first reservation
                  </button>
                )}
                {hasActiveFilters && (
                  <button
                    onClick={clearFilters}
                    style={{
                      padding: "8px 20px",
                      background: "rgba(255,255,255,0.04)",
                      border: "1px solid rgba(255,255,255,0.08)",
                      borderRadius: "6px",
                      color: "#788080",
                      fontSize: "12px",
                      fontWeight: 600,
                      cursor: "pointer",
                      fontFamily: "inherit",
                    }}
                  >
                    Clear Filters
                  </button>
                )}
              </div>
            ) : (
              <div
                style={{
                  background: "#111414",
                  border: "1px solid rgba(255,255,255,0.05)",
                  borderRadius: "8px",
                  overflow: "hidden",
                }}
              >
                {/* Table Header */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: gridCols,
                    gap: "12px",
                    padding: "12px 16px",
                    background: "#0a0c0c",
                    borderBottom: "1px solid rgba(255,255,255,0.05)",
                    position: "sticky",
                    top: 0,
                  }}
                >
                  {columns.map((col) => (
                    <div
                      key={col.key}
                      style={{
                        fontSize: "9px",
                        color: "#5d6463",
                        fontWeight: 600,
                        letterSpacing: "1px",
                        textTransform: "uppercase",
                        textAlign: col.align || "left",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {col.label}
                    </div>
                  ))}
                </div>

                {/* Table Rows */}
                <div>
                  {reservations.map((res, idx) => (
                    <div
                      key={res.id}
                      onClick={() => {
                        setDrawerReservation(res);
                        setIsDrawerOpen(true);
                      }}
                      style={{
                        display: "grid",
                        gridTemplateColumns: gridCols,
                        gap: "12px",
                        padding: "12px 16px",
                        borderBottom: idx < reservations.length - 1
                          ? "1px solid rgba(255,255,255,0.04)"
                          : "none",
                        alignItems: "center",
                        minHeight: "68px",
                        cursor: "pointer",
                        transition: "background 0.1s",
                        background: idx % 2 === 1 ? "rgba(255,255,255,0.01)" : "transparent",
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = "rgba(216, 170, 85, 0.04)";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = idx % 2 === 1
                          ? "rgba(255,255,255,0.01)"
                          : "transparent";
                      }}
                    >
                      {columns.map((col) => (
                        <div
                          key={`${res.id}-${col.key}`}
                          style={{
                            textAlign: col.align || "left",
                            overflow: "hidden",
                          }}
                          onClick={(e) => {
                            if (col.key === "actions") e.stopPropagation();
                          }}
                        >
                          {renderCell(res, col.key)}
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Mobile Cards */}
          <div className="reservations-mobile-cards" style={{ display: "none" }}>
            {loading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  style={{
                    background: "#111414",
                    border: "1px solid rgba(255,255,255,0.05)",
                    borderRadius: "8px",
                    padding: "14px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "8px",
                  }}
                >
                  <div style={{ height: "12px", width: "60%", background: "rgba(255,255,255,0.03)", borderRadius: "4px" }} />
                  <div style={{ height: "10px", width: "40%", background: "rgba(255,255,255,0.03)", borderRadius: "4px" }} />
                  <div style={{ height: "10px", width: "80%", background: "rgba(255,255,255,0.03)", borderRadius: "4px" }} />
                </div>
              ))
            ) : reservations.length === 0 ? (
              <div
                style={{
                  background: "#111414",
                  border: "1px solid rgba(255,255,255,0.05)",
                  borderRadius: "8px",
                  padding: "40px 20px",
                  textAlign: "center",
                  color: "#5d6463",
                  fontSize: "12px",
                }}
              >
                {hasActiveFilters ? "No results" : "No reservations"}
              </div>
            ) : (
              reservations.map((res) => (
                <MobileReservationCard
                  key={res.id}
                  reservation={res}
                  onAction={handleStatusAction}
                  onView={(r) => {
                    setDrawerReservation(r);
                    setIsDrawerOpen(true);
                  }}
                />
              ))
            )}
          </div>
        </div>
      </section>

      {/* New Reservation Modal */}
      <NewReservationModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingReservation(null);
        }}
        onSave={handleSaveReservation}
        initialData={editingReservation}
        isEditing={!!editingReservation}
      />

      {/* Reservation Detail Drawer */}
      <ReservationDetailDrawer
        reservation={drawerReservation}
        isOpen={isDrawerOpen}
        onClose={() => {
          setIsDrawerOpen(false);
          setDrawerReservation(null);
        }}
        onAction={handleStatusAction}
        onEdit={(res) => {
          setIsDrawerOpen(false);
          setEditingReservation(res);
          setIsModalOpen(true);
        }}
      />

      {/* Drawer Backdrop */}
      {isDrawerOpen && (
        <div
          onClick={() => {
            setIsDrawerOpen(false);
            setDrawerReservation(null);
          }}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.4)",
            zIndex: 35,
          }}
        />
      )}

      {/* Shimmer animation */}
      <style>{`
        @keyframes shimmer {
          0%, 100% { opacity: 0.3; }
          50% { opacity: 0.6; }
        }
      `}</style>

      {/* Mobile Responsive Styles */}
      <style>{`
        @media (max-width: 900px) {
          .reservations-desktop-table {
            display: none !important;
          }
          .reservations-mobile-cards {
            display: flex !important;
            flex-direction: column;
            gap: 10px;
          }
        }
      `}</style>
    </>
  );
}