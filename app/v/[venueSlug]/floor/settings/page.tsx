"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useParams } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { PageSkeleton, PageError } from "@/components/layout/PageStates";

interface VenueSettings {
  default_capacity?: number;
  currency?: string;
  [key: string]: any;
}

interface VenueRecord {
  id: string;
  name: string;
  slug: string;
  organization_id: string;
  settings: VenueSettings | null;
}

/** Resolve venue by slug using maybeSingle() with API fallback */
async function resolveVenue(supabase: any, slug: string): Promise<VenueRecord | null> {
  const { data: venue } = await (supabase as any)
    .from("venues")
    .select("id, name, slug, organization_id, settings")
    .eq("slug", slug)
    .maybeSingle();

  if (venue) return venue as any;

  try {
    const res = await fetch(`/api/venues?slug=${encodeURIComponent(slug)}`);
    if (res.ok) {
      const body = await res.json();
      if (body?.success && body?.venues?.length > 0) {
        return body.venues[0] as VenueRecord;
      }
    }
  } catch {
    // swallow
  }
  return null;
}

export default function FloorSettingsPage() {
  const params = useParams();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [venue, setVenue] = useState<VenueRecord | null>(null);

  const [defaultCapacity, setDefaultCapacity] = useState(6);
  const [currency, setCurrency] = useState("AED");
  const cancelledRef = useRef(false);

  useEffect(() => {
    cancelledRef.current = false;
    const timeout = setTimeout(() => {
      if (!cancelledRef.current) { setError("Request timed out"); setLoading(false); }
    }, 15000);

    (async () => {
      try {
        const venueData = await resolveVenue(supabase, venueSlug);
        if (cancelledRef.current) return;

        if (venueData) {
          setVenue(venueData);
          const s = venueData.settings || {};
          setDefaultCapacity((s as VenueSettings).default_capacity ?? 6);
          setCurrency((s as VenueSettings).currency ?? "AED");
        } else {
          setError("Venue not found");
        }
      } catch (err: any) {
        if (!cancelledRef.current) setError("Failed to load venue");
      } finally {
        if (!cancelledRef.current) { setLoading(false); clearTimeout(timeout); }
      }
    })();

    return () => { cancelledRef.current = true; };
  }, [venueSlug, supabase]);

  const handleSave = useCallback(async () => {
    if (!venue) return;
    setSaving(true);
    setFeedback(null);

    try {
      const currentSettings = venue.settings || {};
      const updatedSettings: VenueSettings = {
        ...currentSettings,
        default_capacity: defaultCapacity,
        currency,
        updated_at: new Date().toISOString(),
      };

      const { error: updateError } = await (supabase as any)
        .from("venues")
        .update({ settings: updatedSettings })
        .eq("id", venue.id);

      if (updateError) throw updateError;

      setVenue({ ...venue, settings: updatedSettings });
      setFeedback({ type: "success", message: "Settings saved successfully" });
    } catch (err: any) {
      setFeedback({ type: "error", message: err?.message || "Failed to save settings" });
    } finally {
      setSaving(false);
    }
  }, [venue, defaultCapacity, currency, supabase]);

  const handleReset = useCallback(() => {
    const s = venue?.settings || {};
    setDefaultCapacity((s as VenueSettings).default_capacity ?? 6);
    setCurrency((s as VenueSettings).currency ?? "AED");
    setFeedback({ type: "success", message: "Reset to saved values" });
  }, [venue]);

  if (loading) {
    return (
      <section className="workspace">
        <CommandHeader title="Floor Settings" subtitle="FLOOR PLATFORM CONFIGURATION" query="" onQueryChange={() => {}} onAlertsClick={() => {}} onQuickActionClick={() => {}} />
        <PageSkeleton venue={venueSlug} />
      </section>
    );
  }

  if (error) {
    return (
      <section className="workspace">
        <CommandHeader title="Floor Settings" subtitle="FLOOR PLATFORM CONFIGURATION" query="" onQueryChange={() => {}} onAlertsClick={() => {}} onQuickActionClick={() => {}} />
        <PageError message={error} onRetry={() => window.location.reload()} />
      </section>
    );
  }

  return (
    <section className="workspace">
      <CommandHeader title="Floor Settings" subtitle="FLOOR PLATFORM CONFIGURATION" query="" onQueryChange={() => {}} onAlertsClick={() => {}} onQuickActionClick={() => {}} />

      <div style={{ padding: "24px 40px", display: "flex", flexDirection: "column", gap: "24px", maxWidth: "640px" }}>
        {/* Feedback Banner */}
        {feedback && (
          <div
            style={{
              padding: "12px 16px",
              background: feedback.type === "success" ? "#57c98a20" : "#ef444420",
              border: `1px solid ${feedback.type === "success" ? "#57c98a" : "#ef4444"}`,
              borderRadius: "4px",
              color: feedback.type === "success" ? "#57c98a" : "#ef4444",
              fontSize: "12px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <span>{feedback.message}</span>
            <button onClick={() => setFeedback(null)} style={{ background: "none", border: "none", color: "inherit", cursor: "pointer", fontSize: "14px", padding: "0 4px" }}>✕</button>
          </div>
        )}

        {/* Venue Info */}
        <div
          style={{
            padding: "20px",
            background: "#1a1a1a",
            border: "1px solid #333",
            borderRadius: "6px",
            display: "flex",
            flexDirection: "column",
            gap: "12px",
          }}
        >
          <h3
            style={{
              fontSize: "13px",
              fontWeight: 600,
              color: "#eb5b5b",
              textTransform: "uppercase",
              letterSpacing: "0.5px",
              margin: 0,
            }}
          >
            Venue
          </h3>
          <div style={{ display: "grid", gridTemplateColumns: "120px 1fr", gap: "8px 16px", fontSize: "13px" }}>
            <span style={{ color: "#6b7280" }}>Name</span>
            <span style={{ color: "#ddd", fontWeight: 500 }}>{venue?.name || venueSlug}</span>
            <span style={{ color: "#6b7280" }}>Slug</span>
            <span style={{ color: "#ddd", fontFamily: "monospace", fontSize: "12px" }}>{venueSlug}</span>
          </div>
        </div>

        {/* Floor Config */}
        <div
          style={{
            padding: "20px",
            background: "#1a1a1a",
            border: "1px solid #333",
            borderRadius: "6px",
            display: "flex",
            flexDirection: "column",
            gap: "16px",
          }}
        >
          <h3
            style={{
              fontSize: "13px",
              fontWeight: 600,
              color: "#eb5b5b",
              textTransform: "uppercase",
              letterSpacing: "0.5px",
              margin: 0,
            }}
          >
            Floor Configuration
          </h3>

          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "11px",
                  fontWeight: 600,
                  color: "#6b7280",
                  marginBottom: "6px",
                  textTransform: "uppercase",
                }}
              >
                Default Capacity
              </label>
              <input
                type="number"
                value={defaultCapacity}
                onChange={(e) => setDefaultCapacity(parseInt(e.target.value) || 1)}
                min={1}
                max={20}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  background: "#222",
                  border: "1px solid #444",
                  borderRadius: "4px",
                  color: "white",
                  fontSize: "13px",
                }}
              />
              <p style={{ fontSize: "10px", color: "#5d6463", margin: "4px 0 0" }}>
                Default seating capacity applied when adding new tables to the floor
              </p>
            </div>

            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "11px",
                  fontWeight: 600,
                  color: "#6b7280",
                  marginBottom: "6px",
                  textTransform: "uppercase",
                }}
              >
                Currency
              </label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  background: "#222",
                  border: "1px solid #444",
                  borderRadius: "4px",
                  color: "white",
                  fontSize: "13px",
                }}
              >
                <option value="AED">AED (د.إ)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
              </select>
              <p style={{ fontSize: "10px", color: "#5d6463", margin: "4px 0 0" }}>
                Default currency used for minimum spend and revenue display
              </p>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div
          style={{
            display: "flex",
            gap: "12px",
            justifyContent: "flex-end",
            padding: "16px 0",
          }}
        >
          <button
            onClick={handleReset}
            style={{
              padding: "8px 20px",
              background: "transparent",
              border: "1px solid #333",
              borderRadius: "4px",
              color: "#6b7280",
              fontSize: "12px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Reset
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            style={{
              padding: "8px 20px",
              background: saving ? "#eb5b5b80" : "#eb5b5b",
              border: "none",
              borderRadius: "4px",
              color: "white",
              fontSize: "12px",
              fontWeight: 600,
              cursor: saving ? "not-allowed" : "pointer",
            }}
          >
            {saving ? "Saving..." : "Save Settings"}
          </button>
        </div>
      </div>
    </section>
  );
}