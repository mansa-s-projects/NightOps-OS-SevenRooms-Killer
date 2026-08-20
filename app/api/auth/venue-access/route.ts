import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { resolveUserAuthContext } from "@/lib/auth/canonical-resolver";

/**
 * GET /api/auth/venue-access?slug={venueSlug}
 *
 * Check if the current user has access to a specific venue.
 * Used by frontend to determine authorization before navigating.
 *
 * Query parameters:
 * - slug: The venue slug to check access for
 *
 * Returns:
 * - 401: User not authenticated
 * - 400: Missing slug parameter
 * - 200: Access check result
 */
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { authorized: false, reason: "unauthenticated" },
      { status: 401 }
    );
  }

  const slug = request.nextUrl.searchParams.get("slug");
  if (!slug) {
    return NextResponse.json(
      { authorized: false, reason: "missing_slug" },
      { status: 400 }
    );
  }

  // Get user's authorization context
  const context = await resolveUserAuthContext(user.id);

  if (!context) {
    return NextResponse.json(
      { authorized: false, reason: "invalid_context" },
      { status: 500 }
    );
  }

  // Check for suspension
  if (context.suspendedAt) {
    return NextResponse.json(
      { authorized: false, reason: "suspended" },
      { status: 403 }
    );
  }

  // Get venue ID from slug
  const { data: venue } = await supabase
    .from("venues")
    .select("id, organization_id")
    .eq("slug", slug)
    .single();

  if (!venue) {
    return NextResponse.json(
      { authorized: false, reason: "venue_not_found" },
      { status: 404 }
    );
  }

  // Check authorization
  const isAuthorized =
    context.isPlatformOwner ||
    context.venueIds.includes(venue.id) ||
    context.organizationIds.includes(venue.organization_id);

  const role = context.venueRoles[venue.id] || "unknown";
  const permissions = context.permissions;

  return NextResponse.json({
    authorized: isAuthorized,
    role,
    permissions,
    isPlatformOwner: context.isPlatformOwner,
    email: context.email,
    allowedVenueSlugs: context.venueIds.length > 0 ? [slug] : [],
    reason: isAuthorized ? "granted" : "unauthorized",
  });
}