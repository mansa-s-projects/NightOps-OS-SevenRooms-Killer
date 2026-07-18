"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { PageSkeleton, PageError, PageEmpty } from "@/components/layout/PageStates";

interface FloorPlanVersion {
  id: string;
  organization_id: string;
  venue_id: string;
  name: string;
  description: string;
  status: "draft" | "in_review" | "approved" | "published" | "archived";
  is_active: boolean;
  version_number: number;
  change_notes: string;
  created_at: string;
  updated_at: string;
  created_by: string;
  published_at: string | null;
  published_by: string | null;
}

const STATUS_COLORS: Record<string, string> = {
  draft: "#6b7280",
  in_review: "#f59e0b",
  approved: "#3b82f6",
  published: "#57c98a",
  archived: "#ef4444",
};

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

type PageState = "loading-venue" | "loading-versions" | "venue-error" | "versions-error" | "no-versions" | "ready";

export default function PlanVersionsPage() {
  const params = useParams();
  const router = useRouter();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";

  const [versions, setVersions] = useState<FloorPlanVersion[]>([]);
  const [state, setState] = useState<PageState>("loading-venue");
  const [error, setError] = useState("");
  const [venueId, setVenueId] = useState("");
  const [organizationId, setOrganizationId] = useState("");
  const [toast, setToast] = useState("");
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
        } else {
          setState("venue-error");
          setError("Venue not found");
        }
      } catch (err: any) {
        if (!cancelledRef.current) { setState("venue-error"); setError("Failed to load venue"); }
      } finally {
        if (!cancelledRef.current) clearTimeout(timeout);
      }
    })();

    return () => { cancelledRef.current = true; };
  }, [venueSlug, supabase]);

  // Load versions once venue is resolved
  const loadVersions = useCallback(async () => {
    if (!venueId || !organizationId) return;
    cancelledRef.current = false;
    const timeout = setTimeout(() => {
      if (!cancelledRef.current) { setState("versions-error"); setError("Request timed out"); }
    }, 15000);

    try {
      setState("loading-versions");
      setError("");

      const { data, error: queryError } = await (supabase as any)
        .from("floor_plan_versions")
        .select("*")
        .eq("organization_id", organizationId)
        .eq("venue_id", venueId)
        .order("version_number", { ascending: false });

      if (cancelledRef.current) return;

      if (queryError) {
        // If table doesn't exist, show empty state gracefully
        if (queryError?.code === "PGRST116" || queryError?.message?.includes("does not exist") || queryError?.message?.includes("relation")) {
          setVersions([]);
          setState("no-versions");
        } else {
          throw queryError;
        }
      } else {
        setVersions(data || []);
        if (!data || data.length === 0) {
          setState("no-versions");
        } else {
          setState("ready");
        }
      }
    } catch (err: any) {
      if (!cancelledRef.current) {
        setError(err?.message || "Failed to load versions");
        setState("versions-error");
      }
    } finally {
      if (!cancelledRef.current) clearTimeout(timeout);
    }
  }, [venueId, organizationId, supabase]);

  useEffect(() => {
    if (venueId && organizationId) {
      loadVersions();
    }
  }, [venueId, organizationId, loadVersions]);

  const handlePublish = useCallback(
    async (version: FloorPlanVersion) => {
      try {
        const { error: pubError } = await (supabase as any)
                  .from("floor_plan_versions")
                  .update({
                    status: "published",
                    published_at: new Date().toISOString(),
                    published_by: "current_user",
                    is_active: true,
                  })
                  .eq("id", version.id)
                  .eq("organization_id", organizationId);

        if (pubError) throw pubError;

        // Unpublish other versions
        await (supabase as any)
                  .from("floor_plan_versions")
                  .update({ is_active: false })
                  .eq("organization_id", organizationId)
                  .eq("venue_id", venueId)
                  .neq("id", version.id);

        setToast("Version published successfully");
        loadVersions();
      } catch (err: any) {
        setToast(`Failed to publish: ${err?.message || "Unknown error"}`);
      }
    },
    [supabase, organizationId, venueId, loadVersions]
  );

  const handleArchive = useCallback(
    async (version: FloorPlanVersion) => {
      if (!confirm(`Archive version ${version.version_number} "${version.name}"?`)) return;
      try {
        const { error: archError } = await (supabase as any)
          .from("floor_plan_versions")
          .update({
            status: "archived",
            is_active: false,
          })
          .eq("id", version.id)
          .eq("organization_id", organizationId);

        if (archError) throw archError;
        setToast("Version archived");
        loadVersions();
      } catch (err: any) {
        setToast(`Failed to archive: ${err?.message || "Unknown error"}`);
      }
    },
    [supabase, organizationId, loadVersions]
  );

  const handleDuplicate = useCallback(
    async (version: FloorPlanVersion) => {
      try {
        const { data: newVersion, error: dupError } = await (supabase as any)
          .from("floor_plan_versions")
          .insert({
            organization_id: organizationId,
            venue_id: venueId,
            name: `${version.name} (copy)`,
            description: version.description,
            status: "draft",
            is_active: false,
            version_number: Math.max(...versions.map((v) => v.version_number), 0) + 1,
            change_notes: `Duplicated from v${version.version_number}`,
            created_by: "current_user",
          })
          .select()
          .single();

        if (dupError) throw dupError;
        setToast("Version duplicated");
        loadVersions();
      } catch (err: any) {
        setToast(`Failed to duplicate: ${err?.message || "Unknown error"}`);
      }
    },
    [supabase, organizationId, venueId, versions, loadVersions]
  );

  // Loading venue
  if (state === "loading-venue" || state === "loading-versions") {
    return (
      <section className="workspace">
        <CommandHeader title="Plan Versions" subtitle="FLOOR PLAN HISTORY" query="" onQueryChange={() => {}} onAlertsClick={() => {}} onQuickActionClick={() => {}} />
        <PageSkeleton venue={venueSlug} />
      </section>
    );
  }

  // Error — venue or versions
  if (state === "venue-error" || state === "versions-error") {
    return (
      <section className="workspace">
        <CommandHeader title="Plan Versions" subtitle="FLOOR PLAN HISTORY" query="" onQueryChange={() => {}} onAlertsClick={() => {}} onQuickActionClick={() => {}} />
        <PageError message={error} onRetry={() => { setError(""); loadVersions(); }} />
      </section>
    );
  }

  return (
    <section className="workspace">
      <CommandHeader
        title="Plan Versions"
        subtitle="FLOOR PLAN HISTORY"
        query=""
        onQueryChange={() => {}}
        onAlertsClick={() => {}}
        onQuickActionClick={() => {}}
      />

      <div style={{ padding: "24px 40px", display: "flex", flexDirection: "column", gap: "24px" }}>
        {toast && (
          <div
            style={{
              padding: "12px 16px",
              background: toast.startsWith("Failed") ? "#ef444420" : "#57c98a20",
              border: `1px solid ${toast.startsWith("Failed") ? "#ef4444" : "#57c98a"}`,
              borderRadius: "4px",
              color: toast.startsWith("Failed") ? "#ef4444" : "#57c98a",
              fontSize: "12px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <span>{toast}</span>
            <button onClick={() => setToast("")} style={{ background: "none", border: "none", color: "inherit", cursor: "pointer", fontSize: "14px", padding: "0 4px" }}>✕</button>
          </div>
        )}

        {state === "no-versions" ? (
          <PageEmpty
            message="No floor plan versions yet. Use the floor editor to create your first layout."
            actionLabel="Open Floor Editor"
            action={() => router.push(`/v/${venueSlug}/floor/editor`)}
          />
        ) : (
          <div style={{ border: "1px solid #333", borderRadius: "6px", overflow: "hidden", background: "#0f0f0f" }}>
            {/* Header */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "80px 1fr 100px 120px 140px auto",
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
              <div>Version</div>
              <div>Name</div>
              <div>Status</div>
              <div>Created</div>
              <div>Creator</div>
              <div>Actions</div>
            </div>

            {/* Rows */}
            {versions.map((version) => {
              const statusColor = STATUS_COLORS[version.status] || "#6b7280";
              return (
                <div
                  key={version.id}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "80px 1fr 100px 120px 140px auto",
                    gap: "0",
                    padding: "14px 16px",
                    borderBottom: "1px solid #1a1a1a",
                    alignItems: "center",
                    fontSize: "12px",
                    color: "#ddd",
                    background: version.is_active ? "rgba(87, 201, 138, 0.03)" : "transparent",
                  }}
                >
                  <div style={{ fontWeight: 700, fontFamily: "monospace", fontSize: "13px", color: "#d4a94d" }}>
                    v{version.version_number}
                  </div>

                  <div>
                    <div style={{ fontWeight: 600, color: "white" }}>{version.name}</div>
                    {version.description && (
                      <div style={{ fontSize: "11px", color: "#6b7280", marginTop: "2px" }}>{version.description}</div>
                    )}
                    {version.is_active && (
                      <span
                        style={{
                          display: "inline-block",
                          marginTop: "4px",
                          padding: "1px 6px",
                          borderRadius: "3px",
                          fontSize: "9px",
                          fontWeight: 700,
                          textTransform: "uppercase",
                          background: "#57c98a20",
                          color: "#57c98a",
                        }}
                      >
                        Active
                      </span>
                    )}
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
                        background: `${statusColor}20`,
                        color: statusColor,
                      }}
                    >
                      {version.status === "in_review" ? "In Review" : version.status}
                    </span>
                  </div>

                  <div style={{ fontSize: "11px", color: "#6b7280" }}>
                    {version.created_at ? new Date(version.created_at).toLocaleDateString() : "—"}
                  </div>

                  <div style={{ fontSize: "11px", color: "#6b7280" }}>
                    {version.created_by || "—"}
                  </div>

                  <div style={{ display: "flex", gap: "6px" }}>
                    {version.status !== "published" && (
                      <button
                        onClick={() => handlePublish(version)}
                        style={{
                          padding: "4px 10px",
                          background: "transparent",
                          border: "1px solid #57c98a",
                          color: "#57c98a",
                          borderRadius: "3px",
                          fontSize: "10px",
                          fontWeight: 600,
                          cursor: "pointer",
                          transition: "all 0.2s",
                        }}
                        onMouseEnter={(e) => { (e.target as HTMLButtonElement).style.background = "#57c98a20"; }}
                        onMouseLeave={(e) => { (e.target as HTMLButtonElement).style.background = "transparent"; }}
                        title="Publish this version"
                      >
                        Publish
                      </button>
                    )}
                    <button
                      onClick={() => handleDuplicate(version)}
                      style={{
                        padding: "4px 10px",
                        background: "transparent",
                        border: "1px solid #333",
                        color: "#6b7280",
                        borderRadius: "3px",
                        fontSize: "10px",
                        fontWeight: 600,
                        cursor: "pointer",
                        transition: "all 0.2s",
                      }}
                      onMouseEnter={(e) => { (e.target as HTMLButtonElement).style.borderColor = "#d4a94d"; (e.target as HTMLButtonElement).style.color = "#d4a94d"; }}
                      onMouseLeave={(e) => { (e.target as HTMLButtonElement).style.borderColor = "#333"; (e.target as HTMLButtonElement).style.color = "#6b7280"; }}
                      title="Duplicate this version"
                    >
                      Duplicate
                    </button>
                    {version.status !== "archived" && (
                      <button
                        onClick={() => handleArchive(version)}
                        style={{
                          padding: "4px 10px",
                          background: "transparent",
                          border: "1px solid #333",
                          color: "#6b7280",
                          borderRadius: "3px",
                          fontSize: "10px",
                          fontWeight: 600,
                          cursor: "pointer",
                          transition: "all 0.2s",
                        }}
                        onMouseEnter={(e) => { (e.target as HTMLButtonElement).style.borderColor = "#ef4444"; (e.target as HTMLButtonElement).style.color = "#ef4444"; }}
                        onMouseLeave={(e) => { (e.target as HTMLButtonElement).style.borderColor = "#333"; (e.target as HTMLButtonElement).style.color = "#6b7280"; }}
                        title="Archive this version"
                      >
                        Archive
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}