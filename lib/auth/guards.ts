import "server-only";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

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
  const supabase = await createClient();

  if (user.isPlatformOwner) return;

  // Resolve slug to venue ID
  const { data: venue, error: venueError } = await supabase
    .from("venues")
    .select("id")
    .eq("slug", venueSlug)
    .single();

  if (venueError || !venue) {
    redirect("/no-access");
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
    redirect("/no-access");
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
 * Determine the post-login destination for a user (rules A–G from the spec).
 */
export async function resolvePostLoginDestination(userId: string): Promise<string> {
  const supabase = await createClient();

  // Get user profile
  const { data: profile } = await supabase
    .from("profiles")
    .select("is_platform_owner")
    .eq("id", userId)
    .single();

  if (profile?.is_platform_owner) {
    return "/owner/gateway";
  }

  // Check for suspension
  const { data: orgMemberships } = await supabase
    .from("organization_memberships")
    .select("status")
    .eq("user_id", userId);

  const { data: venueMemberships } = await supabase
    .from("venue_memberships")
    .select("status")
    .eq("user_id", userId);

  const isSuspended =
    (orgMemberships || []).some((m: any) => m.status === "suspended") ||
    (venueMemberships || []).some((m: any) => m.status === "suspended");

  if (isSuspended) {
    // The caller is responsible for signing out before redirecting
    return "/unauthorized?reason=suspended";
  }

  // Check for MFA requirement
  const { data: securitySettings } = await supabase
    .from("user_security_settings")
    .select("mfa_required")
    .eq("user_id", userId)
    .single();

  if (securitySettings?.mfa_required) {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (session && (session as { aal?: string }).aal === "aal1") {
      return "/auth/mfa/verify";
    }
  }

  // Check org membership (owner/executive = gateway)
  const { data: orgMembershipRoles } = await supabase
    .from("organization_memberships")
    .select(
      `
      organization_id,
      roles!inner(key)
    `
    )
    .eq("user_id", userId)
    .eq("status", "active");

  const hasOrgRole = (orgMembershipRoles || []).some((m: any) =>
    ["organization_owner", "group_executive"].includes(m.roles.key)
  );

  if (hasOrgRole) {
    return "/owner/gateway";
  }

  // Check venue memberships
  const { data: venueMembersInfo } = await supabase
    .from("venue_memberships")
    .select("venue_id, venues!inner(slug)")
    .eq("user_id", userId)
    .eq("status", "active");

  const activeVenues = venueMembersInfo || [];

  if (activeVenues.length === 0) {
    return "/select-venue";
  }

  if (activeVenues.length === 1) {
    const venue = activeVenues[0].venues as unknown as { slug: string } | { slug: string }[];
    const venueSlug = Array.isArray(venue) ? venue[0]?.slug : venue?.slug;
    return `/v/${venueSlug}/command`;
  }

  return "/select-venue";
}
