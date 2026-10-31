import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/guards";
import { createServiceRoleClient } from "@/lib/supabase/serviceRole";
import { resolveUserAuthContext } from "@/lib/auth/canonical-resolver";

/**
 * Venue Root: /v/{venueSlug}
 *
 * This is the entry point for accessing a venue.
 *
 * Rules:
 * 1. Unauthenticated → redirect to W&W login (/auth/login)
 * 2. Authenticated but unauthorized → redirect to /select-venue
 * 3. Authorized → redirect to role-specific venue module
 *
 * Uses requireUser() as the single canonical auth gate (handles dev bypass).
 * Uses createServiceRoleClient() for data queries (bypasses RLS).
 */
export default async function VenueRootPage({
  params,
}: {
  params: Promise<{ venueSlug: string }>;
}) {
  const { venueSlug } = await params;

  // Step 1: Canonical auth gate (handles real auth + dev bypass)
  const user = await requireUser();
  const userId = user.id;

  // Step 2: Get user's authorization context
  const context = await resolveUserAuthContext(userId);

  if (!context) {
    redirect("/auth/login");
  }

  // Rule 2a: Suspended users cannot access any venue
  if (context.suspendedAt) {
    redirect("/auth/suspended");
  }

  // Step 3: Get the venue ID using service role (bypasses RLS)
  const serviceRole = createServiceRoleClient();
  const { data: venue } = await serviceRole
    .from("venues")
    .select("id")
    .eq("slug", venueSlug)
    .single();

  if (!venue) {
    redirect("/select-venue");
  }

  // Step 4: Check authorization
  const isAuthorized =
    context.isPlatformOwner ||
    context.venueIds.includes(venue.id) ||
    context.organizationIds.some((orgId) => {
      return (
        context.organizationRoles[orgId] === "organization_owner" ||
        context.organizationRoles[orgId] === "group_executive"
      );
    });

  // Rule 2b: Unauthorized users go to /select-venue
  if (!isAuthorized) {
    redirect("/select-venue");
  }

  // Rule 3: Authorized users go to their role-specific destination
  const role = context.venueRoles[venue.id];

  const roleDestinationMap: Record<string, string> = {
    general_manager: `/v/${venueSlug}/command`,
    operations_manager: `/v/${venueSlug}/command`,
    reservations_manager: `/v/${venueSlug}/reservations`,
    reservations_agent: `/v/${venueSlug}/reservations`,
    finance_manager: `/v/${venueSlug}/finance`,
    accountant: `/v/${venueSlug}/finance`,
    host: `/v/${venueSlug}/reservations`,
    door: `/v/${venueSlug}/reservations`,
    security: `/v/${venueSlug}/incidents`,
  };

  const destination = roleDestinationMap[role] || `/v/${venueSlug}/command`;
  redirect(destination);
}