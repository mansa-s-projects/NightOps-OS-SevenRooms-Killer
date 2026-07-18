/**
 * resolveVenueContext — one authoritative venue context resolver.
 *
 * Every page should use this instead of inlining supabase venue queries.
 * Handles: auth check, venue lookup, organization membership, platform owner bypass.
 *
 * Returns structured result — never throws, never redirects.
 */

import { createClient } from "@/lib/supabase/server";

export interface VenueContext {
  /** Unique error code for programmatic handling */
  code: "OK" | "UNAUTHENTICATED" | "VENUE_NOT_FOUND" | "VENUE_ACCESS_DENIED" | "DB_ERROR";
  /** Human-safe message */
  message: string | null;
  /** Internal diagnostic detail (not for end users) */
  detail: string | null;

  user: { id: string; email: string } | null;
  profile: { is_platform_owner: boolean } | null;
  venue: {
    id: string;
    name: string;
    slug: string;
    organization_id: string;
  } | null;
  organization: { id: string; name: string; slug: string } | null;
  isPlatformOwner: boolean;
}

const ERROR_CODES = {
  UNAUTHENTICATED: "UNAUTHENTICATED",
  VENUE_NOT_FOUND: "VENUE_NOT_FOUND",
  VENUE_ACCESS_DENIED: "VENUE_ACCESS_DENIED",
  DB_ERROR: "DB_ERROR",
} as const;

export async function resolveVenueContext(
  venueSlug: string,
  caller?: string
): Promise<VenueContext> {
  const logTag = caller ? `[resolveVenueContext:${caller}]` : "[resolveVenueContext]";

  try {
    const supabase = await createClient();

    // 1. Authenticate
    const { data: { user }, error: authErr } = await supabase.auth.getUser();
    if (authErr || !user) {
      console.warn(`${logTag} unauthenticated`);
      return {
        code: "UNAUTHENTICATED", message: "Authentication required", detail: authErr?.message || "No session",
        user: null, profile: null, venue: null, organization: null, isPlatformOwner: false,
      };
    }

    // 2. Profile / platform-owner check
    const { data: profile } = await supabase
      .from("profiles")
      .select("is_platform_owner")
      .eq("id", user.id)
      .maybeSingle();

    const isPlatformOwner = !!profile?.is_platform_owner;

    // 3. Resolve venue
    const slug = venueSlug.trim().toLowerCase();
    const { data: venue, error: venueErr } = await supabase
      .from("venues")
      .select("id, name, slug, organization_id")
      .eq("slug", slug)
      .maybeSingle();

    if (venueErr) {
      console.error(`${logTag} venue query error`, venueErr);
      return {
        code: "DB_ERROR", message: "Unable to verify venue access", detail: `Supabase error: ${venueErr.message} (${venueErr.code})`,
        user: { id: user.id, email: user.email || "" }, profile, venue: null, organization: null, isPlatformOwner,
      };
    }

    if (!venue) {
      console.warn(`${logTag} venue not found for slug="${slug}"`);
      return {
        code: "VENUE_NOT_FOUND", message: `${slug} was not found. It may no longer be available.`, detail: `No venues row with slug="${slug}"`,
        user: { id: user.id, email: user.email || "" }, profile, venue: null, organization: null, isPlatformOwner,
      };
    }

    // 4. Resolve organization
    const { data: org } = await supabase
      .from("organizations")
      .select("id, name, slug")
      .eq("id", venue.organization_id)
      .maybeSingle();

    // 5. Permission check (platform owner bypass)
    if (!isPlatformOwner) {
      // Normal membership check
      const { data: membership } = await supabase
        .rpc("is_venue_member", { venue: venue.id })
        .maybeSingle();

      if (!membership) {
        console.warn(`${logTag} access denied for user=${user.id} venue=${venue.slug}`);
        return {
          code: "VENUE_ACCESS_DENIED", message: `You do not have access to ${venue.name}.`, detail: `is_venue_member returned false for venue=${venue.id}`,
          user: { id: user.id, email: user.email || "" }, profile, venue, organization: org || null, isPlatformOwner,
        };
      }
    }

    return {
      code: "OK", message: null, detail: null,
      user: { id: user.id, email: user.email || "" },
      profile,
      venue: { id: venue.id, name: venue.name, slug: venue.slug, organization_id: venue.organization_id },
      organization: org ? { id: org.id, name: org.name, slug: org.slug } : null,
      isPlatformOwner,
    };
  } catch (err: any) {
    console.error(`${logTag} unexpected error`, err);
    return {
      code: "DB_ERROR", message: "An unexpected error occurred while resolving venue context.", detail: err?.message || "Unknown error",
      user: null, profile: null, venue: null, organization: null, isPlatformOwner: false,
    };
  }
}

export { ERROR_CODES };