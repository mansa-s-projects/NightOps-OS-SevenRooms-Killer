import "server-only";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { resolvePostLoginDestination as canonicalResolver } from "@/lib/auth/canonical-resolver";

export interface AuthedUser {
  id: string;
  email: string;
  isPlatformOwner: boolean;
}

export interface UserMemberships {
  org: { id: string; slug: string; orgRole: string }[];
  venues: { id: string; slug: string; venueRole: string }[];
}

/**
 * Verify the user is authenticated. Throws/redirects to /login on failure.
 */
export async function requireUser(): Promise<AuthedUser> {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    // Dev bypass: in development mode, if there's an auth cookie or DISABLE_AUTH_GATE is true, try to allow access
    if (process.env.NODE_ENV === "development" || process.env.DISABLE_AUTH_GATE === "true") {
      console.log("[requireUser] No valid session, checking for dev bypass...");

      let cookieStr = "";
      try {
        const { cookies } = await import("next/headers");
        const cookieStore = await cookies();
        cookieStr = cookieStore.toString();
      } catch (e) {
        // next/headers might not be available outside of request context
      }

      // Check if DISABLE_AUTH_GATE is true or if there's a Supabase auth token cookie
      if (process.env.DISABLE_AUTH_GATE === "true" || (cookieStr && cookieStr.includes("sb-") && cookieStr.includes("auth-token"))) {
        console.log("[requireUser] Allowing dev bypass access");
        return {
          id: "dev-user-bypass",
          email: "dev@nightops.local",
          isPlatformOwner: true,
        };
      }
    }

    redirect("/auth/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("is_platform_owner,email")
    .eq("id", user.id)
    .single();

  return {
    id: user.id,
    email: profile?.email ?? user.email!,
    isPlatformOwner: !!profile?.is_platform_owner,
  };
}

/**
 * Verify the user is a member of a specific organization. Redirects to /unauthorized on failure.
 */
export async function requireOrganizationMembership(orgId: string) {
  const user = await requireUser();
  const supabase = await createClient();

  if (user.isPlatformOwner) return;

  const { data, error } = await supabase
    .rpc("is_organization_member", { org: orgId })
    .single();

  if (error || !data) {
    redirect("/unauthorized?reason=no_membership");
  }
}

/**
 * Verify the user has a specific permission in an organization.
 */
export async function requireOrganizationPermission(
  orgId: string,
  permissionKey: string
) {
  const user = await requireUser();
  const supabase = await createClient();

  if (user.isPlatformOwner) return;

  const { data, error } = await supabase
    .rpc("has_organization_permission", { org: orgId, perm_key: permissionKey })
    .single();

  if (error || !data) {
    redirect("/unauthorized?reason=forbidden");
  }
}

/**
 * Verify the user is a member of a specific venue. Accepts both venue ID and slug.
 */
export async function requireVenueMembership(venueSlug: string) {
  const user = await requireUser();

  // Dev bypass: allow dev user to access all venues
  if (user.isPlatformOwner || user.id === "dev-user-bypass") return;

  const supabase = await createClient();

  // Resolve slug to venue ID
  const { data: venue, error: venueError } = await supabase
    .from("venues")
    .select("id")
    .eq("slug", venueSlug)
    .single();

  if (venueError || !venue) {
    redirect("/select-venue");
  }

  const { data, error } = await supabase
    .rpc("is_venue_member", { venue: venue.id })
    .single();

  if (error || !data) {
    redirect("/unauthorized?reason=no_membership");
  }
}

/**
 * Verify the user has a specific permission in a venue.
 */
export async function requireVenuePermission(
  venueSlug: string,
  permissionKey: string
) {
  const user = await requireUser();
  const supabase = await createClient();

  if (user.isPlatformOwner) return;

  // Resolve slug to venue ID
  const { data: venue, error: venueError } = await supabase
    .from("venues")
    .select("id")
    .eq("slug", venueSlug)
    .single();

  if (venueError || !venue) {
    redirect("/select-venue");
  }

  const { data, error } = await supabase
    .rpc("has_venue_permission", { venue: venue.id, perm_key: permissionKey })
    .single();

  if (error || !data) {
    redirect("/unauthorized?reason=forbidden");
  }
}

/**
 * Load the user's memberships (organization + venue).
 */
export async function loadUserMemberships(userId: string): Promise<UserMemberships> {
  const supabase = await createClient();

  const { data: orgMemberships } = await supabase
    .from("organization_memberships")
    .select(
      `
      organization_id,
      organizations!inner(slug),
      roles!inner(key)
    `
    )
    .eq("user_id", userId)
    .eq("status", "active");

  const { data: venueMemberships } = await supabase
    .from("venue_memberships")
    .select(
      `
      venue_id,
      venues!inner(slug),
      roles!inner(key)
    `
    )
    .eq("user_id", userId)
    .eq("status", "active");

  return {
    org: (orgMemberships || []).map((m: any) => ({
      id: m.organization_id,
      slug: m.organizations.slug,
      orgRole: m.roles.key,
    })),
    venues: (venueMemberships || []).map((m: any) => ({
      id: m.venue_id,
      slug: m.venues.slug,
      venueRole: m.roles.key,
    })),
  };
}

/**
 * Determine the post-login destination for a user
 * DEPRECATED: Use canonical-resolver.ts instead
 * Kept for backwards compatibility
 */
export async function resolvePostLoginDestination(userId: string): Promise<string> {
  const result = await canonicalResolver(userId);
  return result?.destination || "/auth/login";
}
