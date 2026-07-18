"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useParams } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { PageSkeleton, PageError, PageEmpty } from "@/components/layout/PageStates";
import { FloorTablesRepository } from "@/lib/repositories/floorTables";

interface FloorTable {
  id: string;
  code: string;
  section: string;
  capacity: number;
  minimum_spend: number;
  status: string;
  position: any;
  active: boolean;
  created_at: string;
}

export default function TableInventoryPage() {
  const params = useParams();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";

  const [tables, setTables] = useState<FloorTable[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [sectionFilter, setSectionFilter] = useState<string | null>(null);
  const [venueId, setVenueId] = useState("");
  const [organizationId, setOrganizationId] = useState("");

  // Resolve venue -> organizationId
  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => {
      controller.abort();
      setError("Request timed out");
      setLoading(false);
    }, 10000);

    (async () => {
      try {
        const { data: venue } = await supabase
          .from("venues")
          .select("id, organization_id")
          .eq("slug", venueSlug)
          .single();

        if (venue) {
          setVenueId((venue as any).id);
          setOrganizationId((venue as any).organization_id);
        } else {
          setError("Venue not found");
        }
      } catch (err: any) {
        if (!controller.signal.aborted) {
          setError("Failed to load venue");
        }
      } finally {
        if (!controller.signal.aborted) {
          clearTimeout(timeout);
        }
      }
    })();

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [venueSlug, supabase]);

  // Load tables once venue is resolved
  useEffect(() => {
    if (!venueId || !organizationId) return;

    const controller = new AbortController();
    const timeout = setTimeout(() => {
      controller.abort();
      setError("Request timed out");
      setLoading(false);
    }, 10000);

    (async () => {
      try {
        setLoading(true);
        setError("");
        const data = await FloorTablesRepository.list(supabase, {
          organizationId,
          venueId,
        });
        setTables(data || []);
      } catch (err: any) {
        if (!controller.signal.aborted) {
          setError(err?.message || "Failed to load tables");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
          clearTimeout(timeout);
        }
      }
    })();

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [venueId, organizationId, supabase]);

  // Derived sections for filter
  const sections = useMemo(() => {
    const s = new Set(tables.filter((t) => t.section).map((t) => t.section));
    return Array.from(s).sort();
  }, [tables]);

  // Filtered list
  const filteredTables = useMemo(() => {
    let result = tables;
    if (sectionFilter) {
      result = result.filter((t) => t.section === sectionFilter);
    }
    if (query) {
      const q = query.toLowerCase();
      result = result.filter(
        (t) =>
          t.code?.toLowerCase().includes(q) ||
          t.section?.toLowerCase().includes(q)
      );
    }
    return result;
  }, [tables, query, sectionFilter]);

  if (loading && !error) {
    return (
      <section className="workspace">
        <CommandHeader
          title="Table Inventory"
          subtitle="COMPLETE TABLE MANAGEMENT"
          query={query}
          onQueryChange={setQuery}
          onAlertsClick={() => {}}
          onQuickActionClick={() => {}}
        />
        <PageSkeleton venue={venueSlug} />
      </section>
    );
  }

  if (error) {
    return (
      <section className="workspace">
        <CommandHeader
          title="Table Inventory"
          subtitle="COMPLETE TABLE MANAGEMENT"
          query={query}
          onQueryChange={setQuery}
          onAlertsClick={() => {}}
          onQuickActionClick={() => {}}
        />
        <PageError message={error} onRetry={() => { setError(""); setLoading(true); }} />
      </section>
    );
  }

  return (
    <section className="workspace">
      <CommandHeader
        title="Table Inventory"
        subtitle="COMPLETE TABLE MANAGEMENT"
        query={query}
        onQueryChange={setQuery}
        onAlertsClick={() => {}}
        onQuickActionClick={() => {}}
      />

      <div style={{ padding: "24px 40px", display: "flex", flexDirection: "column", gap: "24px" }}>
        {/* Section filter */}
        {sections.length > 0 && (
          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            <button
              onClick={() => setSectionFilter(null)}
              style={{
                padding: "6px 14px",
                background: sectionFilter === null ? "#eb5b5b" : "#1a1a1a",
                border: "1px solid #333",
                borderRadius: "4px",
                color: sectionFilter === null ? "white" : "#6b7280",
                fontSize: "11px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              All
            </button>
            {sections.map((s) => (
              <button
                key={s}
                onClick={() => setSectionFilter(sectionFilter === s ? null : s)}
                style={{
                  padding: "6px 14px",
                  background: sectionFilter === s ? "#eb5b5b" : "#1a1a1a",
                  border: "1px solid #333",
                  borderRadius: "4px",
                  color: sectionFilter === s ? "white" : "#6b7280",
                  fontSize: "11px",
                  fontWeight: 600,
                  cursor: "pointer",
                  textTransform: "capitalize",
                }}
              >
                {s}
              </button>
            ))}
          </div>
        )}

        {/* Table list */}
        {filteredTables.length === 0 ? (
          <PageEmpty
            message={query || sectionFilter ? "No tables match your filter." : "No tables found in this venue."}
          />
        ) : (
          <div style={{ border: "1px solid #333", borderRadius: "6px", overflow: "hidden", background: "#0f0f0f" }}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "120px 100px 80px 100px 120px auto",
                gap: "0",
                padding: "12px 16px",
                background: "#1a1a1a",
                borderBottom: "1px solid #333",
                fontSize: "11px",
                fontWeight: "600",
                color: "#6b7280",
                textTransform: "uppercase",
                letterSpacing: "0.5px",
              }}
            >
              <div>Code</div>
              <div>Section</div>
              <div>Capacity</div>
              <div>Min Spend</div>
              <div>Status</div>
              <div>Created</div>
            </div>

            {filteredTables.map((table) => (
              <div
                key={table.id}
                style={{
                  display: "grid",
                  gridTemplateColumns: "120px 100px 80px 100px 120px auto",
                  gap: "0",
                  padding: "12px 16px",
                  borderBottom: "1px solid #1a1a1a",
                  alignItems: "center",
                  fontSize: "12px",
                  color: "#ddd",
                }}
              >
                <div style={{ fontWeight: "600", fontFamily: "monospace" }}>{table.code}</div>
                <div style={{ fontSize: "11px", color: "#6b7280", textTransform: "capitalize" }}>
                  {table.section || "—"}
                </div>
                <div>{table.capacity}</div>
                <div style={{ color: "#57c98a", fontWeight: "500" }}>
                  {table.minimum_spend ? `AED ${table.minimum_spend.toLocaleString()}` : "—"}
                </div>
                <div>
                  <span
                    style={{
                      display: "inline-block",
                      padding: "2px 8px",
                      borderRadius: "3px",
                      fontSize: "10px",
                      fontWeight: 600,
                      textTransform: "uppercase",
                      background: table.active ? "#57c98a20" : "#6b728020",
                      color: table.active ? "#57c98a" : "#6b7280",
                    }}
                  >
                    {table.active ? "Active" : "Inactive"}
                  </span>
                </div>
                <div style={{ fontSize: "11px", color: "#6b7280" }}>
                  {table.created_at ? new Date(table.created_at).toLocaleDateString() : "—"}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}