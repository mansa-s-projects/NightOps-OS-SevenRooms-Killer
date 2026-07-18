import "server-only";
import { createClient } from "@/lib/supabase/server";

export interface UserAccess {
  authenticated: boolean;
  isPlatformOwner: boolean;
  venueSlugs: string[];
  orgIds: string[];
  hasOrganizationAccess: boolean;
  hasVenueAccess(slug: string): boolean;
}

/**
 * Centralized server-side access resolver.
 * Checks every path a user might have venue access through:
 *  1. platform_owner flag on profiles
 *  2. active venue_memberships
 *  3. active staff_venue_assignments (via staff_profiles)
 *  4. active organization_memberships
 */
export async function getUserAccess(userId: string): Promise<UserAccess> {
  const supabase = await createClient();

  // 1. Profile — platform owner?
  const { data: profile } = await supabase
    .from("profiles")
    .select("is_platform_owner")
    .eq("id", userId)
    .single();

  const isPlatformOwner = !!profile?.is_platform_owner;

  // 2. Venue memberships (direct user → venue)
  const { data: venueMemberships } = await supabase
    .from("venue_memberships")
    .select("venue_id, venues!inner(slug)")
    .eq("user_id", userId)
    .eq("status", "active");

  const venueSlugsFromMemberships: string[] = (
    venueMemberships || []
  ).map((m: any) => {
    const venue = m.venues as unknown as { slug: string } | { slug: string }[];
    return Array.isArray(venue) ? venue[0]?.slug : venue?.slug;
  }).filter(Boolean);

  // 3. Staff venue assignments (via staff_profiles → profile_id)
  const { data: staffProfiles } = await supabase
    .from("staff_profiles")
    .select("id")
    .eq("profile_id", userId);

  const staffProfileIds = (staffProfiles || []).map((sp: any) => sp.id);

  let venueSlugsFromStaff: string[] = [];
  if (staffProfileIds.length > 0) {
    const { data: staffAssignments } = await supabase
      .from("staff_venue_assignments")
      .select("venue_id, venues!inner(slug)")
      .in("staff_id", staffProfileIds);

    venueSlugsFromStaff = (staffAssignments || []).map((a: any) => {
      const venue = a.venues as unknown as { slug: string } | { slug: string }[];
      return Array.isArray(venue) ? venue[0]?.slug : venue?.slug;
    }).filter(Boolean);
  }

  // 4. Organization memberships
  const { data: orgMemberships } = await supabase
    .from("organization_memberships")
    .select("organization_id")
    .eq("user_id", userId)
    .eq("status", "active");

  const orgIds = (orgMemberships || []).map((m: any) => m.organization_id);

  // Combine all venue slugs
  const allVenueSlugs = [
    ...new Set([...venueSlugsFromMemberships, ...venueSlugsFromStaff]),
  ] as string[];

  return {
    authenticated: true,
    isPlatformOwner,
    venueSlugs: allVenueSlugs,
    orgIds,
    hasOrganizationAccess: orgIds.length > 0,
    hasVenueAccess(slug: string): boolean {
      if (isPlatformOwner) return true;
      if (allVenueSlugs.includes(slug)) return true;
      return false;
    },
  };
}