"use client";
import { useState, useEffect, useMemo, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { GuestsRepository } from "@/lib/repositories/guests";

import { CommandHeader } from "@/components/layout/CommandHeader";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { PageSkeleton, PageError, PageEmpty } from "@/components/layout/PageStates";
import { Table, type TableColumn, type TableRow } from "@/components/theatre/Table";

const TAG_COLORS: Record<string, string> = {
  vip: "#a555d8",
  premium: "#d8aa55",
  regular: "#57c98a",
};

export default function GuestDirectoryPage() {
  const params = useParams();
  const router = useRouter();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";

  const [guests, setGuests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [organizationId, setOrganizationId] = useState("");
  const [formData, setFormData] = useState({
    full_name: "",
    phone: "",
    email: "",
    birthday: "",
    vip_tier: "",
  });

  // Safety timeout — if loading takes >15s, show error
  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(false);
      setError("Request timed out. Please check your connection and try again.");
    }, 15000);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    loadVenueInfo();
  }, [venueSlug]);

  useEffect(() => {
    if (organizationId) {
      loadGuests();
    }
  }, [organizationId]);

  const resolveVenue = useCallback(async (): Promise<string | null> => {
    // Try direct Supabase query first with maybeSingle (returns null instead of error for no/multiple results)
    const { data: venues } = await (supabase as any)
      .from("venues")
      .select("id, organization_id")
      .eq("slug", venueSlug)
      .maybeSingle();

    if (venues) {
      return (venues as any).organization_id;
    }

    // Fallback: try the API route
    try {
      const res = await fetch(`/api/venues?slug=${encodeURIComponent(venueSlug)}`);
      if (res.ok) {
        const body = await res.json();
        if (body?.success && body?.venues?.length > 0) {
          return body.venues[0].organization_id;
        }
      }
    } catch {
      // API fallback failed, that's ok
    }

    return null;
  }, [venueSlug, supabase]);

  const loadVenueInfo = async () => {
    try {
      const orgId = await resolveVenue();
      if (orgId) {
        setOrganizationId(orgId);
      } else {
        setError("Venue not found");
        setLoading(false);
      }
    } catch (err: any) {
      setError(err?.message || "Failed to load venue info");
      setLoading(false);
    }
  };

  const loadGuests = useCallback(async () => {
    if (!organizationId) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setError("");
      const data = await GuestsRepository.list(supabase, {
        organizationId,
        search: query || undefined,
      });
      setGuests(data || []);
      if (!data || data.length === 0) {
        // Not an error — just empty
      }
    } catch (err: any) {
      console.error("Failed to load guests:", err);
      setError(err?.message || "Failed to load guests");
    } finally {
      setLoading(false);
    }
  }, [supabase, organizationId, query]);

  const handleCreateGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.full_name || !formData.phone) {
      setError("Name and phone required");
      return;
    }

    try {
      await GuestsRepository.create(supabase, {
        organization_id: organizationId,
        ...formData,
      });
      setFormData({ full_name: "", phone: "", email: "", birthday: "", vip_tier: "" });
      setIsCreateOpen(false);
      loadGuests();
    } catch (err) {
      setError("Failed to create guest");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete guest?")) return;
    try {
      await GuestsRepository.delete(supabase, id, organizationId);
      loadGuests();
    } catch (err) {
      setError("Failed to delete guest");
    }
  };

  const columns: TableColumn[] = [
    { key: "name", label: "GUEST NAME", width: "200px" },
    { key: "phone", label: "PHONE", width: "150px" },
    { key: "email", label: "EMAIL", width: "200px" },
    { key: "vipTier", label: "TIER", width: "100px", align: "center" },
    { key: "lifetimeValue", label: "LTV", width: "120px", align: "right" },
    { key: "actions", label: "", width: "60px", align: "center" },
  ];

  const renderCell = (row: TableRow, col: TableColumn) => {
    if (col.key === "vipTier") {
      if (!row.vipTier) return <span className="text-gray-500">—</span>;
      const color = TAG_COLORS[row.vipTier as string] || "#788080";
      return (
        <span
          className="px-2 py-0.5 rounded text-[10px] font-bold uppercase"
          style={{ backgroundColor: `${color}20`, borderColor: `${color}40`, color }}
        >
          {row.vipTier}
        </span>
      );
    }
    if (col.key === "lifetimeValue") {
      return <span className="font-mono text-[#57c98a]">AED {row.lifetimeValue ? row.lifetimeValue.toLocaleString() : "0"}</span>;
    }
    if (col.key === "actions") {
      return (
        <button
          onClick={() => handleDelete(row.id)}
          className="text-gray-400 hover:text-red-400 transition-colors"
        >
          ✕
        </button>
      );
    }
    if (col.key === "name") {
      return <span className="font-semibold text-white">{row.name}</span>;
    }
    return row[col.key] || "—";
  };

  const filteredGuests = useMemo(() => {
    if (!query) return guests;
    return guests.filter((g) => {
      const searchStr = `${g.full_name} ${g.phone} ${g.email || ""}`.toLowerCase();
      return searchStr.includes(query.toLowerCase());
    });
  }, [guests, query]);

  const tableRows = filteredGuests.map((g) => ({
    id: g.id,
    name: g.full_name,
    phone: g.phone,
    email: g.email || "—",
    vipTier: g.vip_tier,
    lifetimeValue: g.lifetime_value || 0,
  }));

  const handleRowClick = (row: TableRow) => {
    router.push(`/v/${venueSlug}/guests/${row.id}`);
  };

  return (
    <>
      <section className="workspace">
        <CommandHeader
          title="Guest Directory"
          subtitle="CRM & VIP MANAGEMENT"
          query={query}
          onQueryChange={setQuery}
          onAlertsClick={() => {}}
          onQuickActionClick={() => setIsCreateOpen(true)}
        />

        <PageWrapper style={{ padding: "40px", display: "flex", flexDirection: "column", gap: "24px" }}>
          {error && !loading && (
            <PageError message={error} onRetry={() => window.location.reload()} />
          )}

          {!error && (
            <>
              <div className="flex justify-between items-center">
                <div className="flex gap-4 items-center">
                  <h1 className="text-2xl font-bold text-white">Guest Database</h1>
                  <span className="px-3 py-1 bg-[#222] rounded-full text-xs text-gray-400 font-mono">
                    {filteredGuests.length} of {guests.length}
                  </span>
                </div>
                <button
                  onClick={() => setIsCreateOpen(true)}
                  className="px-4 py-2 bg-[#d8aa55] text-black font-semibold rounded hover:bg-[#e8ba65] transition-colors text-sm"
                >
                  + Add Guest
                </button>
              </div>

              {loading ? (
                <PageSkeleton lines={6} />
              ) : tableRows.length === 0 ? (
                <PageEmpty message="No guests found. Add a guest to get started." actionLabel="+ Add Guest" action={() => setIsCreateOpen(true)} />
              ) : (
                <div className="bg-[#1a1a1a] border border-[#333] rounded-lg overflow-hidden shadow-2xl">
                  <Table
                    columns={columns}
                    rows={tableRows as any}
                    renderCell={renderCell}
                    striped
                    onRowClick={handleRowClick}
                  />
                </div>
              )}
            </>
          )}
        </PageWrapper>
      </section>

      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-[#1a1a1a] rounded-lg shadow-xl border border-[#333] p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-white">New Guest Profile</h2>
              <button onClick={() => setIsCreateOpen(false)} className="text-gray-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleCreateGuest} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Full Name *</label>
                <input
                  type="text"
                  value={formData.full_name}
                  onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Phone *</label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Email</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                  />
                </div>
              </div>
              <select
                value={formData.vip_tier}
                onChange={(e) => setFormData({ ...formData, vip_tier: e.target.value })}
                className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
              >
                <option value="">No VIP Tier</option>
                <option value="regular">Regular</option>
                <option value="premium">Premium</option>
                <option value="vip">VIP</option>
              </select>

              <div className="flex gap-3 justify-end pt-4 border-t border-[#333]">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 text-sm text-gray-300 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm rounded bg-[#d8aa55] text-black font-medium hover:bg-[#e8ba65]"
                >
                  Create Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}