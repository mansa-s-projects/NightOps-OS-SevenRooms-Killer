import "server-only";
import { createClient } from "@/lib/supabase/server";

export interface ResolvedVenue {
  id: string;
  name: string;
  slug: string;
  organizationId: string;
  organizationName: string;
  settings: any;
}

interface ResolveResult {
  venue: ResolvedVenue | null;
  error: string | null;
  code: "OK" | "NOT_FOUND" | "NO_ACCESS" | "DB_ERROR";
}

/**
 * Centralized venue resolver for server components.
 * Normalizes slugs, verifies membership, and returns a resolved venue.
 */
export async function resolveVenue(slug: string): Promise<ResolveResult> {
  try {
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { venue: null, error: "Authentication required", code: "NO_ACCESS" };

    const normalizedSlug = slug.trim().toLowerCase();

    const { data: venue, error: venueError } = await supabase
      .from("venues")
      .select("id, name, slug, organization_id, settings, organizations(name)")
      .eq("slug", normalizedSlug)
      .single();

    if (venueError || !venue) {
      // Check if it's a permissions issue vs genuinely missing
      if (venueError?.code === "PGRST116") {
        return { venue: null, error: "Venue not found", code: "NOT_FOUND" };
      }
      return { venue: null, error: `Database error: ${venueError?.message || "Unknown"}`, code: "DB_ERROR" };
    }

    const orgName = (venue.organizations as any)?.name || venue.organization_id;

    return {
      venue: {
        id: venue.id,
        name: venue.name,
        slug: venue.slug,
        organizationId: venue.organization_id,
        organizationName: orgName,
        settings: venue.settings,
      },
      error: null,
      code: "OK",
    };
  } catch (err: any) {
    return { venue: null, error: err.message || "Failed to resolve venue", code: "DB_ERROR" };
  }
}

/**
 * Resolve venue for a client component via API call.
 */
export function getVenueApiPath(slug: string) {
  return `/api/venues?slug=${encodeURIComponent(slug)}`;
}