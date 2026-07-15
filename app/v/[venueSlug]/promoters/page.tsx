"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { PromotersRepository } from "@/lib/repositories/promoters";
import { CommandSidebar } from "@/components/layout/CommandSidebar";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Table, type TableColumn, type TableRow } from "@/components/theatre/Table";

export default function PromotersPage() {
  const params = useParams();
  const router = useRouter();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";

  const [promoters, setPromoters] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [venueId, setVenueId] = useState("");
  const [organizationId, setOrganizationId] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPromoter, setEditingPromoter] = useState<any>(null);
  const [formData, setFormData] = useState({
    full_name: "",
    phone: "",
    email: "",
    status: "active",
    commission_rate: 10,
  });

  useEffect(() => {
    (async () => {
      try {
        const { data: venues } = await (supabase as any)
          .from("venues")
          .select("id, organization_id")
          .eq("slug", venueSlug)
          .single();
        if (venues) {
          setVenueId((venues as any).id);
          setOrganizationId((venues as any).organization_id);
        }
      } catch (err) {
        setError("Failed to load venue");
      }
    })();
  }, [venueSlug]);

  useEffect(() => {
    if (venueId && organizationId) {
      loadPromoters();
    }
  }, [venueId, organizationId]);

  const loadPromoters = useCallback(async () => {
    if (!venueId || !organizationId) return;
    try {
      setLoading(true);
      const data = await PromotersRepository.list(supabase, {
        organizationId,
        venueId,
      });
      setPromoters(data || []);
      setError("");
    } catch (err) {
      console.error("Failed to load promoters:", err);
      setError("Failed to load promoters");
    } finally {
      setLoading(false);
    }
  }, [supabase, organizationId, venueId]);

  const handleSavePromoter = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!formData.full_name || !formData.phone) {
        setError("Please fill required fields");
        return;
      }
      try {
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
        setFormData({ full_name: "", phone: "", email: "", status: "active", commission_rate: 10 });
        loadPromoters();
      } catch (err) {
        setError("Failed to save promoter");
      }
    },
    [editingPromoter, organizationId, venueId, formData, supabase, loadPromoters]
  );

  const handleDelete = useCallback(
    async (id: string) => {
      if (!confirm("Delete promoter?")) return;
      try {
        await PromotersRepository.delete(supabase, id, organizationId);
        loadPromoters();
      } catch (err) {
        setError("Failed to delete promoter");
      }
    },
    [supabase, organizationId, loadPromoters]
  );

  const filteredPromoters = useMemo(() => {
    if (!query) return promoters;
    return promoters.filter((p) => {
      const name = p.full_name || "";
      const phone = p.phone || "";
      return name.toLowerCase().includes(query.toLowerCase()) || phone.includes(query);
    });
  }, [promoters, query]);

  const columns: TableColumn[] = [
    { key: "name", label: "PROMOTER NAME", width: "200px" },
    { key: "phone", label: "PHONE", width: "150px" },
    { key: "email", label: "EMAIL", width: "200px" },
    { key: "commission", label: "COMMISSION %", width: "120px", align: "right" },
    { key: "status", label: "STATUS", width: "100px", align: "center" },
    { key: "actions", label: "", width: "80px", align: "center" },
  ];

  const renderCell = (row: TableRow, col: TableColumn) => {
    const promoter = promoters.find((p) => p.id === row.id);
    if (!promoter) return "—";

    if (col.key === "status") {
      const colors: Record<string, string> = { active: "#57c98a", inactive: "#6b7280" };
      return (
        <span
          className="px-2 py-0.5 rounded text-[10px] font-bold uppercase"
          style={{ backgroundColor: `${colors[promoter.status] || colors.inactive}20`, color: colors[promoter.status] || colors.inactive }}
        >
          {promoter.status}
        </span>
      );
    }
    if (col.key === "actions") {
      return (
        <div className="flex gap-2">
          <button
            onClick={() => {
              setEditingPromoter(promoter);
              setFormData({
                full_name: promoter.full_name,
                phone: promoter.phone,
                email: promoter.email || "",
                status: promoter.status,
                commission_rate: promoter.commission_rate || 10,
              });
              setIsModalOpen(true);
            }}
            className="text-gray-400 hover:text-blue-400 text-sm"
          >
            ✎
          </button>
          <button
            onClick={() => handleDelete(promoter.id)}
            className="text-gray-400 hover:text-red-400 text-sm"
          >
            ✕
          </button>
        </div>
      );
    }
    return row[col.key] || "—";
  };

  const tableRows = filteredPromoters.map((p) => ({
    id: p.id,
    name: p.full_name || "—",
    phone: p.phone || "—",
    email: p.email || "—",
    commission: p.commission_rate || 0,
    status: p.status,
  }));

  return (
    <main className="app-shell" style={{ "--accent": "#a555d8" } as React.CSSProperties}>
      <CommandSidebar
        venue={venueSlug}
        onVenueChange={(v) => router.push(`/v/${v}/promoters`)}
        active="promoters"
        onNavChange={() => {}}
      />
      <section className="workspace">
        <CommandHeader
          title="Promoters"
          subtitle="GUEST ACQUISITION & COMMISSION"
          query={query}
          onQueryChange={setQuery}
          onAlertsClick={() => {}}
          onQuickActionClick={() => {
            setEditingPromoter(null);
            setFormData({ full_name: "", phone: "", email: "", status: "active", commission_rate: 10 });
            setIsModalOpen(true);
          }}
        />

        <PageWrapper style={{ padding: "40px", display: "flex", flexDirection: "column", gap: "24px" }}>
          {error && (
            <div className="p-4 bg-red-500/20 border border-red-500/50 rounded text-red-300 text-sm">
              {error}
              <button onClick={() => setError("")} className="ml-4">Dismiss</button>
            </div>
          )}

          {loading ? (
            <div className="text-center py-12 text-gray-400">Loading promoters...</div>
          ) : tableRows.length === 0 ? (
            <div className="text-center py-12 bg-[#1a1a1a] border border-[#333] rounded text-gray-400">
              No promoters found
            </div>
          ) : (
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
              <h2 className="text-xl font-bold text-white">{editingPromoter ? "Edit Promoter" : "New Promoter"}</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleSavePromoter} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Full Name *</label>
                <input
                  type="text"
                  value={formData.full_name}
                  onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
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
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                    required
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
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Commission Rate %</label>
                  <input
                    type="number"
                    value={formData.commission_rate}
                    onChange={(e) => setFormData({ ...formData, commission_rate: parseFloat(e.target.value) })}
                    className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                    min="0"
                    max="100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>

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
                  className="px-4 py-2 text-sm rounded bg-[#a555d8] text-white font-medium hover:bg-[#b565e8]"
                >
                  {editingPromoter ? "Update" : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
