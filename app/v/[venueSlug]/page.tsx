import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { resolveUserAuthContext } from "@/lib/auth/canonical-resolver";

/**
 * Venue Root: /v/{venueSlug}
 *
 * This is the entry point for accessing a venue.
 *
 * Rules:
 * 1. Unauthenticated → redirect to W&W login (/auth/login)
 * 2. Authenticated but unauthorized → redirect to /no-access
 * 3. Authorized → redirect to role-specific venue module
 */
export default async function VenueRootPage({
  params,
}: {
  params: Promise<{ venueSlug: string }>;
}) {
  const { venueSlug } = await params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Dev bypass: allow access if auth cookies present in dev mode
  let userId = user?.id;
  if (!userId && process.env.NODE_ENV === "development") {
    const { cookies } = await import("next/headers");
    const cookieStore = await cookies();
    const cookieStr = cookieStore.toString();
    if (cookieStr.includes("sb-") && cookieStr.includes("auth-token")) {
      userId = "dev-user-bypass";
    }
  }

  // Rule 1: Unauthenticated users go to W&W login
  if (!userId) {
    redirect("/auth/login");
  }

  // Get user's authorization context
  const context = await resolveUserAuthContext(userId);

  if (!context) {
    // No auth context = invalid user
    redirect("/auth/login");
  }

  // Rule 2a: Suspended users cannot access any venue
  if (context.suspendedAt) {
    redirect("/auth/suspended");
  }

  // Get the venue ID
  const { data: venue } = await supabase
    .from("venues")
    .select("id")
    .eq("slug", venueSlug)
    .single();

  if (!venue) {
    redirect("/no-access");
  }

  // Check authorization
  const isAuthorized =
    context.isPlatformOwner ||
    context.venueIds.includes(venue.id) ||
    context.organizationIds.some((orgId) => {
      return (
        context.organizationRoles[orgId] === "organization_owner" ||
        context.organizationRoles[orgId] === "group_executive"
      );
    });

  // Rule 2b: Unauthorized users go to /no-access (not venue login)
  if (!isAuthorized) {
    redirect("/no-access");
  }

  // Rule 3: Authorized users go to their role-specific destination
  const role = context.venueRoles[venue.id];

  // Map role to destination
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