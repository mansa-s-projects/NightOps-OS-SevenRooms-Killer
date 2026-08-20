import { NextRequest, NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/serviceRole";

/**
 * DEV-ONLY: Complete dev bypass for local testing
 * Creates a temporary W&W Owner development identity with full access
 *
 * When clicked in UI:
 * /auth/login → Dev Bypass → W&W Owner identity → /owner/gateway
 * → Access to ORA, Avenue, Black Tape venues
 *
 * Only works when NODE_ENV=development or DISABLE_AUTH_GATE=true
 */
export async function POST(request: NextRequest) {
  // Security: Only allow in development
  if (process.env.NODE_ENV !== "development" && process.env.DISABLE_AUTH_GATE !== "true") {
    return NextResponse.json(
      { error: "Dev bypass only available in development mode" },
      { status: 403 }
    );
  }

  try {
    const serviceRole = createServiceRoleClient();

    // Fixed dev user ID for consistency
    const DEV_USER_ID = "110e7400-e29b-41d4-a706-426655440000";
    const DEV_EMAIL = "dev@nightops.local";

    // 1. Ensure W&W organization exists
    const { data: org, error: orgError } = await serviceRole
      .from("organizations")
      .select("id")
      .eq("slug", "w-and-w")
      .single();

    if (orgError || !org) {
      throw new Error("W&W organization not found. Run seed.sql first.");
    }

    // 2. Get all W&W venues
    const { data: venues, error: venuesError } = await serviceRole
      .from("venues")
      .select("id, slug")
      .eq("organization_id", org.id);

    if (venuesError || !venues || venues.length === 0) {
      throw new Error("W&W venues not found. Run seed.sql first.");
    }

    // 3. Get organization_owner role
    const { data: ownerRole, error: roleError } = await serviceRole
      .from("roles")
      .select("id")
      .eq("key", "organization_owner")
      .single();

    if (roleError || !ownerRole) {
      throw new Error("organization_owner role not found. Run seed.sql first.");
    }

    // 4. Ensure profile exists and is marked as organization owner
    const { error: profileError } = await serviceRole
      .from("profiles")
      .upsert(
        {
          id: DEV_USER_ID,
          email: DEV_EMAIL,
          is_platform_owner: false,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      );

    if (profileError) {
      console.error("Profile upsert error:", profileError);
      throw new Error(`Failed to create profile: ${profileError.message}`);
    }

    // 5. Create organization membership (organization_owner)
    const { error: orgMemberError } = await serviceRole
      .from("organization_memberships")
      .upsert(
        {
          user_id: DEV_USER_ID,
          organization_id: org.id,
          role_id: ownerRole.id,
          status: "active",
          invited_by: DEV_USER_ID,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id,organization_id" }
      );

    if (orgMemberError) {
      console.error("Org membership error:", orgMemberError);
      throw new Error(`Failed to create org membership: ${orgMemberError.message}`);
    }

    // 6. Get general_manager role for venues
    const { data: gmRole, error: gmRoleError } = await serviceRole
      .from("roles")
      .select("id")
      .eq("key", "general_manager")
      .single();

    if (gmRoleError || !gmRole) {
      throw new Error("general_manager role not found. Run seed.sql first.");
    }

    // 7. Create venue memberships (general_manager for all venues)
    for (const venue of venues) {
      const { error: venueMemberError } = await serviceRole
        .from("venue_memberships")
        .upsert(
          {
            user_id: DEV_USER_ID,
            venue_id: venue.id,
            role_id: gmRole.id,
            status: "active",
            invited_by: DEV_USER_ID,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id,venue_id" }
        );

      if (venueMemberError) {
        console.error(`Venue membership error for ${venue.slug}:`, venueMemberError);
        throw new Error(
          `Failed to create venue membership for ${venue.slug}: ${venueMemberError.message}`
        );
      }
    }

    // 8. Create/update Supabase auth user with admin API
    const { data: existingAuth } = await serviceRole.auth.admin.getUserById(DEV_USER_ID);

    if (!existingAuth?.user) {
      const { error: createAuthError } = await serviceRole.auth.admin.createUser({
        email: DEV_EMAIL,
        password: "dev-bypass-local-development",
        email_confirm: true,
        user_metadata: {
          dev_bypass: true,
          created_via: "dev_bypass_api",
        },
      });

      if (createAuthError && !createAuthError.message?.includes("already exists")) {
        throw new Error(`Failed to create auth user: ${createAuthError.message}`);
      }
    }

    // 9. Generate a magic link to get a valid session token
    const { data: linkData, error: linkError } = await serviceRole.auth.admin.generateLink({
      type: "magiclink",
      email: DEV_EMAIL,
    });

    if (linkError || !linkData?.properties?.action_link) {
      throw new Error(`Failed to generate session link: ${linkError?.message || "Unknown error"}`);
    }

    // Extract the token from the magic link
    const actionUrl = new URL(linkData.properties.action_link);
    const token = actionUrl.searchParams.get("token");

    if (!token) {
      throw new Error("Failed to extract session token from magic link");
    }

    // 10. Create response with dev identity info
    const response = NextResponse.json(
      {
        success: true,
        message: "Dev bypass: W&W Owner identity created",
        user: {
          id: DEV_USER_ID,
          email: DEV_EMAIL,
          role: "organization_owner",
          organization: { id: org.id, slug: "w-and-w" },
          venues: venues.map((v) => ({ id: v.id, slug: v.slug })),
        },
        nextUrl: "/auth/complete",
      },
      { status: 200 }
    );

    // 11. Set Supabase session cookies (following SSR pattern)
    // The magic link token can be used as the session token
    const expiresIn = 7 * 24 * 60 * 60; // 7 days
    const expiresAt = new Date(Date.now() + expiresIn * 1000);

    // Set access token cookie
    response.cookies.set({
      name: "sb-auth-token",
      value: token,
      path: "/",
      expires: expiresAt,
      sameSite: "lax",
    });

    return response;
  } catch (error) {
    console.error("Dev bypass error:", error);
    return NextResponse.json(
      {
        error: "Dev bypass failed",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}

/**
 * GET: Show dev bypass status and instructions
 */
export async function GET() {
  if (process.env.NODE_ENV !== "development" && process.env.DISABLE_AUTH_GATE !== "true") {
    return NextResponse.json(
      { error: "Dev bypass only available in development mode" },
      { status: 403 }
    );
  }

  return NextResponse.json({
    status: "ready",
    message: "Dev Bypass ready for local development",
    usage: {
      method: "POST /api/auth/dev-bypass",
      from: "Click Dev Bypass button on /auth/login",
      result: "Creates W&W Owner identity with access to all venues",
    },
    dev_user: {
      id: "110e7400-e29b-41d4-a706-426655440000",
      email: "dev@nightops.local",
      role: "organization_owner",
      organization: "W&W Lounge (w-and-w)",
      venues: ["ORA Club Dubai", "Avenue Club", "Black Tape"],
      destination: "/owner/gateway",
    },
    features: [
      "Access /owner/gateway (W&W Command dashboard)",
      "See all three venues (ORA, Avenue, Black Tape)",
      "Full general_manager permissions in each venue",
      "Access staff management, finance, reservations, etc.",
      "Switch between venues (multi-venue capability)",
    ],
    requirements: {
      "NODE_ENV": "development or DISABLE_AUTH_GATE=true",
      "Supabase local": "Optional - will create dev identity in database",
      "Seed data": "Must run 'npm run seed' or equivalent first",
    },
  });
}
