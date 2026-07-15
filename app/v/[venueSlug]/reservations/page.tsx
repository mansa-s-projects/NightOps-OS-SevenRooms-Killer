"use client";
import { useState, useEffect, useMemo, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { ReservationsRepository } from "@/lib/repositories/reservations";
import { CommandSidebar } from "@/components/layout/CommandSidebar";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { Table, type TableColumn, type TableRow } from "@/components/theatre/Table";
import { ReservationModal } from "@/components/reservations/ReservationModal";

const STATUS_COLORS: Record<string, string> = {
  pending: "#e4a94d",
  deposit_pending: "#f59e0b",
  confirmed: "#57c98a",
  arriving: "#3b82f6",
  seated: "#a555d8",
  active: "#8b5cf6",
  payment_requested: "#f97316",
  paid: "#22c55e",
  cancelled: "#eb5b5b",
  no_show: "#788080",
};

export default function ReservationsPage() {
  const params = useParams();
  const router = useRouter();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";

  // State management
  const [active, setActive] = useState("reservations");
  const [query, setQuery] = useState("");
  const [activeStatus, setActiveStatus] = useState("all");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingReservation, setEditingReservation] = useState<any>(null);
  const [reservations, setReservations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Get venue and org info from URL or session
  const [venueId, setVenueId] = useState("");
  const [organizationId, setOrganizationId] = useState("");

  useEffect(() => {
    loadVenueInfo();
  }, [venueSlug]);

  useEffect(() => {
    if (venueId && organizationId) {
      loadReservations();
    }
  }, [venueId, organizationId, activeStatus]);

  const loadVenueInfo = async () => {
    try {
      const { data: venues, error: venueError } = await (supabase as any)
        .from("venues")
        .select("id, organization_id")
        .eq("slug", venueSlug)
        .single();

      if (venueError) throw venueError;
      if (venues) {
        setVenueId((venues as any).id);
        setOrganizationId((venues as any).organization_id);
      }
    } catch (err) {
      console.error("Failed to load venue info:", err);
      setError("Failed to load venue information");
    }
  };

  const loadReservations = useCallback(async () => {
    if (!venueId || !organizationId) return;

    try {
      setLoading(true);
      const data = await ReservationsRepository.list(supabase, {
        venueId,
        organizationId,
        status: activeStatus === "all" ? undefined : activeStatus,
      });
      setReservations(data || []);
      setError("");
    } catch (err) {
      console.error("Failed to load reservations:", err);
      setError("Failed to load reservations");
    } finally {
      setLoading(false);
    }
  }, [venueId, organizationId, activeStatus, supabase]);

  const handleSaveReservation = useCallback(
    async (data: any) => {
      try {
        if (editingReservation) {
          await ReservationsRepository.update(
            supabase,
            editingReservation.id,
            organizationId,
            data
          );
        } else {
          const { data: authData } = await (supabase as any).auth.getUser();
          await ReservationsRepository.create(supabase, {
            ...data,
            created_by: (authData?.user as any)?.id,
          });
        }
        setEditingReservation(null);
        loadReservations();
      } catch (err) {
        console.error("Failed to save reservation:", err);
        throw err;
      }
    },
    [supabase, editingReservation, organizationId, loadReservations]
  );

  const handleDeleteReservation = useCallback(
    async (id: string) => {
      if (!window.confirm("Are you sure you want to delete this reservation?")) {
        return;
      }

      try {
        await ReservationsRepository.delete(supabase, id, organizationId);
        loadReservations();
      } catch (err) {
        console.error("Failed to delete reservation:", err);
        setError("Failed to delete reservation");
      }
    },
    [supabase, organizationId, loadReservations]
  );

  const filteredReservations = useMemo(() => {
    return reservations.filter((r) => {
      const guestName = r.guest_profiles?.full_name || "";
      const tableCode = r.floor_tables?.code || "";
      const matchesSearch =
        guestName.toLowerCase().includes(query.toLowerCase()) ||
        tableCode.toLowerCase().includes(query.toLowerCase());
      return matchesSearch;
    });
  }, [query, reservations]);

  const formatTime = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });
    } catch {
      return "-";
    }
  };

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
    } catch {
      return "-";
    }
  };

  const columns: TableColumn[] = [
    { key: "guest", label: "GUEST", width: "180px" },
    { key: "party", label: "PARTY", width: "70px", align: "center" },
    { key: "arrival", label: "ARRIVAL", width: "140px" },
    { key: "table", label: "TABLE", width: "100px", align: "center" },
    { key: "spend", label: "MIN SPEND", width: "110px", align: "right" },
    { key: "deposit", label: "DEPOSIT", width: "100px", align: "right" },
    { key: "status", label: "STATUS", width: "120px", align: "center" },
    { key: "actions", label: "", width: "80px", align: "center" },
  ];

  const renderCell = (row: TableRow, column: TableColumn) => {
    const res = row as any;

    if (column.key === "guest") {
      return <span className="text-gray-200">{res.guest_profiles?.full_name || "-"}</span>;
    }

    if (column.key === "party") {
      return <span className="text-gray-300 font-mono">{res.party_size}</span>;
    }

    if (column.key === "arrival") {
      return (
        <div className="text-sm">
          <div className="text-gray-300">{formatDate(res.arrival_at)}</div>
          <div className="text-gray-500 text-xs">{formatTime(res.arrival_at)}</div>
        </div>
      );
    }

    if (column.key === "table") {
      return res.floor_tables ? (
        <span className="font-mono text-[#d8aa55]">{res.floor_tables.code}</span>
      ) : (
        <span className="text-gray-500 text-xs">Unassigned</span>
      );
    }

    if (column.key === "spend") {
      return <span className="text-right text-gray-300">{res.minimum_spend ? `AED ${res.minimum_spend.toLocaleString()}` : "-"}</span>;
    }

    if (column.key === "deposit") {
      return <span className="text-right text-gray-300">{res.deposit_amount ? `AED ${res.deposit_amount.toLocaleString()}` : "-"}</span>;
    }

    if (column.key === "status") {
      const color = STATUS_COLORS[res.status] || "#788080";
      return (
        <span
          className="px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider border"
          style={{
            backgroundColor: `${color}20`,
            borderColor: `${color}40`,
            color,
          }}
        >
          {res.status}
        </span>
      );
    }

    if (column.key === "actions") {
      return (
        <div className="flex gap-1">
          <button
            onClick={() => {
              setEditingReservation(res);
              setIsModalOpen(true);
            }}
            className="text-gray-400 hover:text-blue-400 transition-colors text-sm"
            title="Edit"
          >
            ✎
          </button>
          <button
            onClick={() => handleDeleteReservation(res.id)}
            className="text-gray-400 hover:text-red-400 transition-colors text-sm"
            title="Delete"
          >
            ✕
          </button>
        </div>
      );
    }

    return "-";
  };

  const STATUSES = [
    { id: "all", label: "All", count: reservations.length },
    { id: "pending", label: "Pending", count: reservations.filter((r) => r.status === "pending").length },
    { id: "confirmed", label: "Confirmed", count: reservations.filter((r) => r.status === "confirmed").length },
    { id: "seated", label: "Seated", count: reservations.filter((r) => r.status === "seated").length },
    { id: "paid", label: "Paid", count: reservations.filter((r) => r.status === "paid").length },
  ];

  return (
    <main
      className="app-shell"
      style={{ "--accent": "#57c98a" } as React.CSSProperties}
    >
      <CommandSidebar
        venue={venueSlug}
        onVenueChange={(v) => router.push("/v/" + v + "/reservations")}
        active={active}
        onNavChange={(n) => setActive(n)}
      />
      <section className="workspace">
        <CommandHeader
          title="Reservations"
          subtitle="TABLE MANAGEMENT"
          query={query}
          onQueryChange={setQuery}
          onAlertsClick={() => {}}
          onQuickActionClick={() => {}}
        />

        <div
          className="page"
          style={{
            padding: "40px",
            display: "flex",
            flexDirection: "column",
            gap: "24px",
          }}
        >
          {/* Error Alert */}
          {error && (
            <div className="p-4 bg-red-500/20 border border-red-500/50 rounded text-red-300 text-sm">
              {error}
              <button
                onClick={() => setError("")}
                className="ml-4 text-red-300 hover:text-red-200"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Controls */}
          <div className="flex justify-between items-center gap-4">
            <div className="flex gap-2 bg-[#1a1a1a] p-1 rounded-lg border border-[#333] flex-wrap">
              {STATUSES.map((status) => (
                <button
                  key={status.id}
                  onClick={() => setActiveStatus(status.id)}
                  className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
                    activeStatus === status.id
                      ? "bg-[#333] text-white shadow-sm"
                      : "text-gray-400 hover:text-gray-200"
                  }`}
                >
                  {status.label}
                  <span className="ml-2 opacity-50 text-xs">({status.count})</span>
                </button>
              ))}
            </div>

            <div className="flex gap-3">
              <button className="px-4 py-2 bg-[#1a1a1a] border border-[#333] rounded text-white hover:bg-[#222] transition-colors text-sm font-medium">
                CSV Export
              </button>
              <button
                onClick={() => {
                  setEditingReservation(null);
                  setIsModalOpen(true);
                }}
                className="px-4 py-2 bg-[#57c98a] text-black font-semibold rounded hover:bg-[#68d99b] transition-colors text-sm"
              >
                + New Reservation
              </button>
            </div>
          </div>

          {/* Table */}
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-gray-400">Loading reservations...</div>
            </div>
          ) : filteredReservations.length === 0 ? (
            <div className="flex items-center justify-center py-12 bg-[#1a1a1a] border border-[#333] rounded-lg">
              <div className="text-center">
                <div className="text-gray-400 mb-2">No reservations found</div>
                <button
                  onClick={() => {
                    setEditingReservation(null);
                    setIsModalOpen(true);
                  }}
                  className="text-[#57c98a] hover:text-[#68d99b] text-sm"
                >
                  Create your first reservation
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-[#1a1a1a] border border-[#333] rounded-lg overflow-hidden shadow-2xl">
              <Table
                columns={columns}
                rows={filteredReservations}
                renderCell={renderCell}
                striped
              />
            </div>
          )}
        </div>
      </section>

      {/* Reservation Modal */}
      <ReservationModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingReservation(null);
        }}
        onSave={handleSaveReservation}
        initialData={editingReservation}
        isEditing={!!editingReservation}
        venueId={venueId}
        organizationId={organizationId}
      />
    </main>
  );
}
