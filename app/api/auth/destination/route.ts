import { resolvePostLoginDestination } from "@/lib/auth/canonical-resolver";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

/**
 * GET /api/auth/destination
 *
 * Resolve the canonical post-login destination for the current user.
 * Used by:
 * - Login form to redirect after successful authentication
 * - Session restoration to check if user should remain authenticated
 * - Venue selection to validate and route to role-specific module
 *
 * Returns:
 * - 401: User not authenticated
 * - 403: User suspended
 * - 200: Destination resolved
 */
export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Not authenticated" },
      { status: 401 }
    );
  }

  const result = await resolvePostLoginDestination(user.id);

  if (!result) {
    return NextResponse.json(
      { error: "Could not resolve destination" },
      { status: 500 }
    );
  }

  // Check for suspension
  if (result.destination === "/auth/suspended") {
    return NextResponse.json(
      { error: "Account suspended", destination: result.destination },
      { status: 403 }
    );
  }

  return NextResponse.json({
    destination: result.destination,
    allowedVenueSlugs: result.allowedVenueSlugs,
    primaryVenueSlug: result.primaryVenueSlug,
    canSwitchVenue: result.canSwitchVenue,
  });
}
