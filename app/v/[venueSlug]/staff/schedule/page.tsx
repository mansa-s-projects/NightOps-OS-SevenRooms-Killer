"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { ShiftsRepository } from "@/lib/repositories/shifts";

import { CommandHeader } from "@/components/layout/CommandHeader";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Table, type TableColumn, type TableRow } from "@/components/theatre/Table";

/** Resolve venue by slug using maybeSingle() with API fallback */
async function resolveVenue(supabase: any, slug: string): Promise<{ id: string; organization_id: string } | null> {
  const { data: venue } = await (supabase as any)
    .from("venues")
    .select("id, organization_id")
    .eq("slug", slug)
    .maybeSingle();

  if (venue) return venue as any;

  try {
    const res = await fetch(`/api/venues?slug=${encodeURIComponent(slug)}`);
    if (res.ok) {
      const body = await res.json();
      if (body?.success && body?.venues?.length > 0) {
        return { id: body.venues[0].id, organization_id: body.venues[0].organization_id };
      }
    }
  } catch {
    // swallow
  }
  return null;
}

type PageState = "loading-venue" | "loading-shifts" | "venue-error" | "shifts-error" | "no-shifts" | "ready";

export default function SchedulePage() {
  const params = useParams();
  const router = useRouter();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";

  const [shifts, setShifts] = useState<any[]>([]);
  const [state, setState] = useState<PageState>("loading-venue");
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [venueId, setVenueId] = useState("");
  const [organizationId, setOrganizationId] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingShift, setEditingShift] = useState<any>(null);
  const [formData, setFormData] = useState({
    staffId: "",
    startsAt: "",
    endsAt: "",
    section: "",
    status: "scheduled",
  });
  const cancelledRef = useRef(false);

  // Resolve venue
  useEffect(() => {
    cancelledRef.current = false;
    const timeout = setTimeout(() => {
      if (!cancelledRef.current) { setState("venue-error"); setError("Request timed out"); }
    }, 15000);

    (async () => {
      try {
        const venue = await resolveVenue(supabase, venueSlug);
        if (cancelledRef.current) return;

        if (venue) {
          setVenueId(venue.id);
          setOrganizationId(venue.organization_id);
          // Transition to shift loading (state updated in the loadShifts effect)
        } else {
          setState("venue-error");
          setError("Venue not found");
        }
      } catch (err) {
        if (!cancelledRef.current) { setState("venue-error"); setError("Failed to load venue"); }
      } finally {
        if (!cancelledRef.current) clearTimeout(timeout);
      }
    })();

    return () => { cancelledRef.current = true; };
  }, [venueSlug, supabase]);

  // Load shifts once venue is resolved
  useEffect(() => {
    if (!venueId || !organizationId) return;
    loadShifts();
  }, [venueId, organizationId]);

  const loadShifts = useCallback(async () => {
    if (!venueId || !organizationId) return;
    const timeout = setTimeout(() => {
      if (!cancelledRef.current) { setState("shifts-error"); setError("Request timed out loading shifts"); }
    }, 15000);

    try {
      setState("loading-shifts");
      const data = await ShiftsRepository.list(supabase, {
        organizationId,
        venueId,
      });
      if (!cancelledRef.current) {
        setShifts(data || []);
        setError("");
        if (!data || data.length === 0) {
          setState("no-shifts");
        } else {
          setState("ready");
        }
      }
    } catch (err) {
      if (!cancelledRef.current) {
        console.error("Failed to load shifts:", err);
        setState("shifts-error");
        setError("Failed to load shifts");
      }
    } finally {
      if (!cancelledRef.current) clearTimeout(timeout);
    }
  }, [supabase, organizationId, venueId]);

  const handleSaveShift = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!formData.staffId || !formData.startsAt) {
        setError("Please fill all required fields");
        return;
      }
      try {
        if (editingShift) {
          await ShiftsRepository.update(supabase, editingShift.id, organizationId, formData);
        } else {
          await ShiftsRepository.create(supabase, {
            organization_id: organizationId,
            venue_id: venueId,
            staff_id: formData.staffId,
            starts_at: formData.startsAt,
            ends_at: formData.endsAt,
            section: formData.section,
            status: formData.status,
          });
        }
        setEditingShift(null);
        setIsModalOpen(false);
        setFormData({ staffId: "", startsAt: "", endsAt: "", section: "", status: "scheduled" });
        loadShifts();
      } catch (err) {
        setError("Failed to save shift");
      }
    },
    [editingShift, organizationId, venueId, formData, supabase, loadShifts]
  );

  const handleDelete = useCallback(
    async (id: string) => {
      if (!confirm("Delete shift?")) return;
      try {
        await ShiftsRepository.delete(supabase, id, organizationId);
        loadShifts();
      } catch (err) {
        setError("Failed to delete shift");
      }
    },
    [supabase, organizationId, loadShifts]
  );

  const filteredShifts = useMemo(() => {
    if (!query) return shifts;
    return shifts.filter((s) => {
      const staffName = s.staff_profiles?.profile?.full_name || "";
      return staffName.toLowerCase().includes(query.toLowerCase());
    });
  }, [shifts, query]);

  const columns: TableColumn[] = [
    { key: "staffName", label: "STAFF NAME", width: "180px" },
    { key: "startTime", label: "START", width: "140px" },
    { key: "endTime", label: "END", width: "140px" },
    { key: "section", label: "SECTION", width: "120px" },
    { key: "status", label: "STATUS", width: "100px", align: "center" },
    { key: "actions", label: "", width: "80px", align: "center" },
  ];

  const renderCell = (row: TableRow, col: TableColumn) => {
    const shift = shifts.find((s) => s.id === row.id);
    if (!shift) return "—";

    if (col.key === "staffName") {
      return <span className="font-semibold text-white">{shift.staff_profiles?.profile?.full_name || "—"}</span>;
    }
    if (col.key === "startTime") {
      return new Date(shift.starts_at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
    }
    if (col.key === "endTime") {
      return new Date(shift.ends_at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
    }
    if (col.key === "status") {
      const colors: Record<string, string> = {
        scheduled: "#3b82f6",
        confirmed: "#57c98a",
        cancelled: "#ef4444",
      };
      return (
        <span
          className="px-2 py-0.5 rounded text-[10px] font-bold uppercase"
          style={{ backgroundColor: `${colors[shift.status] || colors.scheduled}20`, color: colors[shift.status] || colors.scheduled }}
        >
          {shift.status}
        </span>
      );
    }
    if (col.key === "actions") {
      return (
        <div className="flex gap-2">
          <button
            onClick={() => {
              setEditingShift(shift);
              setFormData({
                staffId: shift.staff_id,
                startsAt: shift.starts_at?.split("T")[0],
                endsAt: shift.ends_at?.split("T")[0],
                section: shift.section || "",
                status: shift.status,
              });
              setIsModalOpen(true);
            }}
            className="text-gray-400 hover:text-blue-400 text-sm"
          >
            ✎
          </button>
          <button
            onClick={() => handleDelete(shift.id)}
            className="text-gray-400 hover:text-red-400 text-sm"
          >
            ✕
          </button>
        </div>
      );
    }
    return row[col.key] || "—";
  };

  const tableRows = filteredShifts.map((s) => ({
    id: s.id,
    staffName: s.staff_profiles?.profile?.full_name || "—",
    startTime: s.starts_at,
    endTime: s.ends_at,
    section: s.section || "—",
    status: s.status,
  }));

  return (
    <>
      <section className="workspace">
        <CommandHeader
          title="Shift Schedule"
          subtitle="STAFF SCHEDULING"
          query={query}
          onQueryChange={setQuery}
          onAlertsClick={() => {}}
          onQuickActionClick={() => {
            setEditingShift(null);
            setFormData({ staffId: "", startsAt: "", endsAt: "", section: "", status: "scheduled" });
            setIsModalOpen(true);
          }}
        />

        <PageWrapper style={{ padding: "40px", display: "flex", flexDirection: "column", gap: "24px" }}>
          {/* Error banner — shown for venue or shift errors */}
          {(state === "venue-error" || state === "shifts-error") && error && (
            <div className="p-4 bg-red-500/20 border border-red-500/50 rounded text-red-300 text-sm">
              {error}
              <button onClick={() => window.location.reload()} className="ml-4 underline">Retry</button>
            </div>
          )}

          {/* Loading venue */}
          {state === "loading-venue" && (
            <div className="text-center py-12 text-gray-400">Loading venue...</div>
          )}

          {/* Loading shifts */}
          {state === "loading-shifts" && (
            <div className="text-center py-12 text-gray-400">Loading shifts...</div>
          )}

          {/* No shifts — only show when venue resolved but no shifts */}
          {state === "no-shifts" && (
            <div className="text-center py-12 bg-[#1a1a1a] border border-[#333] rounded text-gray-400">
              No shifts found
            </div>
          )}

          {/* Ready — show table */}
          {state === "ready" && tableRows.length > 0 && (
            <div className="bg-[#1a1a1a] border border-[#333] rounded-lg overflow-hidden shadow-2xl">
              <Table columns={columns} rows={tableRows as any} renderCell={renderCell} striped />
            </div>
          )}
        </PageWrapper>
      </section>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-[#1a1a1a] rounded-lg shadow-xl border border-[#333] p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-white">{editingShift ? "Edit Shift" : "New Shift"}</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleSaveShift} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Staff Member *</label>
                <select
                  value={formData.staffId}
                  onChange={(e) => setFormData({ ...formData, staffId: e.target.value })}
                  className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                  required
                >
                  <option value="">Select staff</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Start Date *</label>
                  <input
                    type="date"
                    value={formData.startsAt}
                    onChange={(e) => setFormData({ ...formData, startsAt: e.target.value })}
                    className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">End Date</label>
                  <input
                    type="date"
                    value={formData.endsAt}
                    onChange={(e) => setFormData({ ...formData, endsAt: e.target.value })}
                    className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                  />
                </div>
              </div>
              <input
                type="text"
                placeholder="Section"
                value={formData.section}
                onChange={(e) => setFormData({ ...formData, section: e.target.value })}
                className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
              />
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
              >
                <option value="scheduled">Scheduled</option>
                <option value="confirmed">Confirmed</option>
                <option value="cancelled">Cancelled</option>
              </select>

              <div className="flex gap-3 justify-end pt-4 border-t border-[#333]">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-sm text-gray-300 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm rounded bg-[#3b82f6] text-white font-medium hover:bg-[#4b92ff]"
                >
                  {editingShift ? "Update" : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}