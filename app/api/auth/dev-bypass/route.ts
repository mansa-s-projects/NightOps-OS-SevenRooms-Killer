import { NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/serviceRole";

/**
 * DEV-ONLY: Complete dev bypass for local testing
 * Creates a temporary W&W Owner development identity with full access
 *
 * When clicked in UI:
 * /auth/login → Dev Bypass → W&W Owner identity → /owner/gateway
 * → Access to ORA, Avenue, Black Tape venues
 *
 * Only active when the environment EXPLICITLY opts in:
 * - NEXT_PUBLIC_ENABLE_DEV_BYPASS === "true", AND
 * - NOT production, OR DISABLE_AUTH_GATE === "true"
 * This prevents accidental exposure of a service-role-powered owner session
 * on production deployments.
 */
function isDevBypassAllowed(): boolean {
  const enabled = process.env.NEXT_PUBLIC_ENABLE_DEV_BYPASS === "true";
  if (!enabled) return false;
  if (process.env.NODE_ENV !== "production") return true;
  return process.env.DISABLE_AUTH_GATE === "true";
}

export async function POST() {
  if (!isDevBypassAllowed()) {
    console.warn(
      "[dev-bypass] Rejected: dev bypass is not enabled in this environment",
      { nodeEnv: process.env.NODE_ENV }
    );
    return NextResponse.json(
      {
        success: false,
        error: "Dev bypass is not enabled in this environment",
      },
      { status: 403 }
    );
  }

  try {
    const serviceRole = createServiceRoleClient();

    // Fixed dev user ID for consistency
    const DEV_USER_ID = "110e7400-e29b-41d4-a706-426655440000";
    const DEV_EMAIL = "dev@nightops.local";

    console.log("[dev-bypass] Starting bypass for user:", DEV_USER_ID);

    // 1. Ensure W&W organization exists
    console.log("[dev-bypass] Looking for W&W organization...");
    const { data: org, error: orgError } = await serviceRole
      .from("organizations")
      .select("id")
      .eq("slug", "w-and-w")
      .single();

    if (orgError) {
      console.error("[dev-bypass] Organization lookup error:", orgError);
      throw new Error(`Organization lookup failed: ${orgError.message}`);
    }

    if (!org) {
      console.error("[dev-bypass] W&W organization not found");
      throw new Error("W&W organization not found. Run 'npm run seed' first.");
    }

    console.log("[dev-bypass] Found W&W org:", org.id);

    // 2. Get all W&W venues
    console.log("[dev-bypass] Looking for W&W venues...");
    const { data: venues, error: venuesError } = await serviceRole
      .from("venues")
      .select("id, slug")
      .eq("organization_id", org.id);

    if (venuesError) {
      console.error("[dev-bypass] Venues lookup error:", venuesError);
      throw new Error(`Venues lookup failed: ${venuesError.message}`);
    }

    if (!venues || venues.length === 0) {
      console.error("[dev-bypass] No venues found for org", org.id);
      throw new Error("No W&W venues found. Run 'npm run seed' first.");
    }

    console.log("[dev-bypass] Found venues:", venues.map(v => v.slug));

    // 3. Get organization_owner role
    console.log("[dev-bypass] Looking for organization_owner role...");
    const { data: ownerRole, error: roleError } = await serviceRole
      .from("roles")
      .select("id")
      .eq("key", "organization_owner")
      .single();

    if (roleError) {
      console.error("[dev-bypass] Role lookup error:", roleError);
      throw new Error(`Organization owner role lookup failed: ${roleError.message}`);
    }

    if (!ownerRole) {
      console.error("[dev-bypass] Organization owner role not found");
      throw new Error("organization_owner role not found. Run 'npm run seed' first.");
    }

    console.log("[dev-bypass] Found org_owner role:", ownerRole.id);

    // 4. Create auth user FIRST (profiles has FK to auth.users)
    console.log("[dev-bypass] Creating auth user...");
    let actualUserId = DEV_USER_ID;

    // Check if user already exists by ID
    const { data: existingAuth } = await serviceRole.auth.admin.getUserById(DEV_USER_ID);

    if (!existingAuth?.user) {
      // Try to create new auth user (will generate its own ID)
      const { data: newAuthData, error: createAuthError } = await serviceRole.auth.admin.createUser({
        email: DEV_EMAIL,
        password: "dev-bypass-local-development",
        email_confirm: true,
        user_metadata: {
          dev_bypass: true,
          created_via: "dev_bypass_api",
        },
      });

      if (createAuthError) {
        // If user already exists, get them by email
        const isAlreadyExists = createAuthError.message?.toLowerCase().includes("already") ||
                                createAuthError.message?.toLowerCase().includes("registered") ||
                                createAuthError.message?.toLowerCase().includes("exists");

        if (isAlreadyExists) {
          console.log("[dev-bypass] User already exists, searching by email...");
          const { data: listData } = await serviceRole.auth.admin.listUsers();
          const existingUser = listData?.users?.find(u => u.email === DEV_EMAIL);
          if (existingUser) {
            actualUserId = existingUser.id;
            console.log("[dev-bypass] Found existing auth user by email:", actualUserId);
          } else {
            throw new Error(`User email exists but not found in admin list`);
          }
        } else {
          throw new Error(`Failed to create auth user: ${createAuthError.message}`);
        }
      } else if (newAuthData?.user?.id) {
        actualUserId = newAuthData.user.id;
        console.log("[dev-bypass] Created new auth user with ID:", actualUserId);
      }
    } else {
      actualUserId = existingAuth.user.id;
      console.log("[dev-bypass] Using existing auth user (by ID):", actualUserId);
    }

    // 5. Create profile (now auth user exists)
    console.log("[dev-bypass] Creating profile for user:", actualUserId);
    const { error: profileError } = await serviceRole
      .from("profiles")
      .upsert(
        {
          id: actualUserId,
          full_name: "Dev Bypass Owner",
          phone: "+971-dev-bypass",
          email: DEV_EMAIL,
          is_platform_owner: true,
        },
        { onConflict: "id" }
      );

    if (profileError) {
      console.error("Profile upsert error:", profileError);
      throw new Error(`Failed to create profile: ${profileError.message}`);
    }

    // 6. Create organization membership (organization_owner)
    console.log("[dev-bypass] Creating org membership...");
    const { error: orgMemberError } = await serviceRole
      .from("organization_memberships")
      .upsert(
        {
          user_id: actualUserId,
          organization_id: org.id,
          role_id: ownerRole.id,
          status: "active",
          invited_by: actualUserId,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id,organization_id" }
      );

    if (orgMemberError) {
      console.error("Org membership error:", orgMemberError);
      throw new Error(`Failed to create org membership: ${orgMemberError.message}`);
    }

    // 7. Get general_manager role for venues
    console.log("[dev-bypass] Looking for general_manager role...");
    const { data: gmRole, error: gmRoleError } = await serviceRole
      .from("roles")
      .select("id")
      .eq("key", "general_manager")
      .single();

    if (gmRoleError || !gmRole) {
      throw new Error("general_manager role not found. Run seed.sql first.");
    }

    // 8. Create venue memberships (general_manager for all venues)
    console.log("[dev-bypass] Creating venue memberships...");
    for (const venue of venues) {
      const { error: venueMemberError } = await serviceRole
        .from("venue_memberships")
        .upsert(
          {
            user_id: actualUserId,
            venue_id: venue.id,
            organization_id: org.id,
            role_id: gmRole.id,
            status: "active",
            invited_by: actualUserId,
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

    // 9. Create a proper Supabase session for the user
    console.log("[dev-bypass] Creating session for user:", actualUserId);

    // Use password sign-in to get tokens
    console.log("[dev-bypass] Creating session via password sign-in...");
    const { data: signInData, error: signInError } = await serviceRole.auth.signInWithPassword({
      email: DEV_EMAIL,
      password: "dev-bypass-local-development",
    });

    if (signInError || !signInData?.session?.access_token) {
      console.error("[dev-bypass] Sign-in error:", signInError);
      throw new Error(`Failed to create session: ${signInError?.message || "Unknown error"}`);
    }

    const accessToken = signInData.session.access_token;
    const refreshToken = signInData.session.refresh_token;
    const expiresIn = signInData.session.expires_in || 3600;

    console.log("[dev-bypass] Session created successfully for user:", actualUserId);

    // 10. Create response with dev identity info
    console.log("[dev-bypass] Dev bypass completed successfully!");
    const response = NextResponse.json(
      {
        success: true,
        message: "Dev bypass: W&W Owner identity created",
        user: {
          id: actualUserId,
          email: DEV_EMAIL,
          role: "organization_owner",
          organization: { id: org.id, slug: "w-and-w" },
          venues: venues.map((v) => ({ id: v.id, slug: v.slug })),
        },
        nextUrl: "/owner/gateway",
      },
      { status: 200 }
    );

    // 11. Set proper Supabase session cookies
    // Format: sb-{project}-auth-token for access token
    const projectRef = process.env.NEXT_PUBLIC_SUPABASE_URL?.split(".")[0].split("//")[1] || "supabase";

    console.log("[dev-bypass] Setting session cookies with project ref:", projectRef);
    console.log("[dev-bypass] Cookie: sb-" + projectRef + "-auth-token");
    console.log("[dev-bypass] Cookie: sb-" + projectRef + "-auth-token-code-verifier");

    // Set access token cookie in Supabase SSR format
    response.cookies.set({
      name: `sb-${projectRef}-auth-token`,
      value: accessToken,
      path: "/",
      maxAge: expiresIn || 3600,
      sameSite: "lax",
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
    });

    // Set refresh token cookie (even if short, the Supabase client might need it)
    if (refreshToken) {
      response.cookies.set({
        name: `sb-${projectRef}-auth-token-code-verifier`,
        value: refreshToken,
        path: "/",
        maxAge: 604800, // 7 days
        sameSite: "lax",
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
      });
      console.log("[dev-bypass] Refresh token cookie set (length:", refreshToken.length, ")");
    } else {
      console.log("[dev-bypass] WARNING: No refresh token!");
    }

    console.log("[dev-bypass] Session cookies set, ready to redirect");
    return response;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    const errorStack = error instanceof Error ? error.stack : undefined;

    console.error("[dev-bypass] FAILED:", errorMessage);
    if (errorStack) {
      console.error("[dev-bypass] Stack:", errorStack);
    }

    return NextResponse.json(
      {
        success: false,
        error: "Dev bypass failed",
        details: errorMessage,
        // Include helpful debugging info
        checks: {
          nodeEnv: process.env.NODE_ENV,
          vercelEnv: process.env.VERCEL_ENV,
          hasServiceRoleKey: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
          hasSupabaseUrl: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
        },
        help: "Check server logs for full error details. Make sure 'npm run seed' was executed.",
      },
      { status: 500 }
    );
  }
}

/**
 * GET: Show dev bypass status and instructions (only when enabled)
 */
export async function GET() {
  if (!isDevBypassAllowed()) {
    return NextResponse.json({
      status: "disabled",
      message: "Dev bypass is not enabled in this environment",
    });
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
