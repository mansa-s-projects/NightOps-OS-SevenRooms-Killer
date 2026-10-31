import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/serviceRole";

/**
 * POST /api/invitations/accept
 *
 * Accept a staff invitation and create the user account.
 *
 * Request body:
 * {
 *   token: string,         // Invitation token from email link
 *   password: string,      // New password for the account
 *   firstName?: string,    // First name (optional, used from invitation if not provided)
 *   lastName?: string      // Last name (optional, used from invitation if not provided)
 * }
 *
 * Returns:
 * - 400: Invalid or expired token
 * - 409: Account already exists
 * - 500: Server error
 * - 200: Account created and logged in
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { token, password, firstName, lastName } = body;

    if (!token || !password) {
      return NextResponse.json(
        { error: "Missing required fields: token, password" },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters" },
        { status: 400 }
      );
    }

    // Hash the token
    const crypto = await import("crypto");
    const tokenHash = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    // Get service role client for privileged operations
    const serviceSupabase = await createServiceRoleClient();

    // Get the invitation
    const { data: invitation, error: inviteError } = await serviceSupabase
      .from("staff_invitations")
      .select("*")
      .eq("invitation_token_hash", tokenHash)
      .eq("status", "pending")
      .single();

    if (inviteError || !invitation) {
      return NextResponse.json(
        { error: "Invalid or expired invitation" },
        { status: 400 }
      );
    }

    // Check expiry
    if (new Date(invitation.expires_at) < new Date()) {
      return NextResponse.json(
        { error: "Invitation has expired" },
        { status: 400 }
      );
    }

    // Check if user already exists
    const { data: existingUser } = await serviceSupabase
      .from("profiles")
      .select("id")
      .eq("email", invitation.staff_email)
      .single();

    if (existingUser) {
      return NextResponse.json(
        { error: "An account already exists for this email" },
        { status: 409 }
      );
    }

    // Create the user account
    const { data: authData, error: authError } = await serviceSupabase.auth.admin.createUser({
      email: invitation.staff_email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: `${firstName || invitation.staff_name}`.trim(),
      },
    });

    if (authError || !authData?.user) {
      console.error("Auth error:", authError);
      return NextResponse.json(
        { error: "Failed to create account" },
        { status: 500 }
      );
    }

    // Create profile
    const { error: profileError } = await serviceSupabase
      .from("profiles")
      .insert({
        id: authData.user.id,
        email: invitation.staff_email,
        full_name: `${firstName || invitation.staff_name}`.trim(),
      });

    if (profileError) {
      console.error("Profile error:", profileError);
      return NextResponse.json(
        { error: "Failed to create profile" },
        { status: 500 }
      );
    }

    // Create organization membership
    const { error: orgMemberError } = await serviceSupabase
      .from("organization_memberships")
      .insert({
        user_id: authData.user.id,
        organization_id: invitation.organization_id,
        role_id: invitation.role_id,
        status: "active",
        invited_by: invitation.invited_by,
      });

    if (orgMemberError) {
      console.error("Org member error:", orgMemberError);
      return NextResponse.json(
        { error: "Failed to create organization membership" },
        { status: 500 }
      );
    }

    // Create venue memberships
    if (invitation.venue_ids && invitation.venue_ids.length > 0) {
      const venueMemberships = invitation.venue_ids.map((venueId: string) => ({
        user_id: authData.user.id,
        venue_id: venueId,
        organization_id: invitation.organization_id,
        role_id: invitation.role_id,
        status: "active",
        invited_by: invitation.invited_by,
      }));

      const { error: venueMemberError } = await serviceSupabase
        .from("venue_memberships")
        .insert(venueMemberships);

      if (venueMemberError) {
        console.error("Venue member error:", venueMemberError);
        return NextResponse.json(
          { error: "Failed to create venue memberships" },
          { status: 500 }
        );
      }
    }

    // Mark invitation as accepted
    const { error: updateError } = await serviceSupabase
      .from("staff_invitations")
      .update({
        status: "accepted",
        accepted_by: authData.user.id,
        accepted_at: new Date().toISOString(),
      })
      .eq("id", invitation.id);

    if (updateError) {
      console.error("Update error:", updateError);
      return NextResponse.json(
        { error: "Failed to update invitation status" },
        { status: 500 }
      );
    }

    // Log acceptance
    const ipAddress = request.headers.get("x-forwarded-for") ||
      request.headers.get("x-real-ip") ||
      undefined;

    await serviceSupabase.from("invitation_acceptance_logs").insert({
      invitation_id: invitation.id,
      user_id: authData.user.id,
      ip_address: ipAddress ? (ipAddress as any) : null,
      user_agent: request.headers.get("user-agent") || undefined,
    });

    // Sign in the user
    const clientSupabase = await createClient();
    const { error: signInError } = await clientSupabase.auth.signInWithPassword({
      email: invitation.staff_email,
      password,
    });

    if (signInError) {
      console.error("Sign in error:", signInError);
      return NextResponse.json(
        { error: "Account created but automatic sign-in failed. Please sign in manually." },
        { status: 200 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Account created successfully",
      user: {
        id: authData.user.id,
        email: authData.user.email,
      },
    });
  } catch (error) {
    console.error("Invitation acceptance error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

/**
 * GET /api/invitations/accept?token={token}
 *
 * Validate an invitation token without accepting it.
 * Used to check if an invitation is valid before showing the acceptance form.
 */
export async function GET(request: NextRequest) {
  try {
    const token = request.nextUrl.searchParams.get("token");

    if (!token) {
      return NextResponse.json(
        { error: "Missing token parameter" },
        { status: 400 }
      );
    }

    // Hash the token
    const crypto = await import("crypto");
    const tokenHash = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    // Get service role client for privileged operations
    const serviceSupabase = await createServiceRoleClient();

    // Get the invitation
    const { data: invitation, error: inviteError } = await serviceSupabase
      .from("staff_invitations")
      .select("staff_name, staff_email, expires_at, status")
      .eq("invitation_token_hash", tokenHash)
      .single();

    if (inviteError || !invitation) {
      return NextResponse.json(
        { error: "Invalid token" },
        { status: 400 }
      );
    }

    const isExpired = new Date(invitation.expires_at) < new Date();
    const isAccepted = invitation.status === "accepted";
    const isRevoked = invitation.status === "revoked";

    if (isExpired) {
      return NextResponse.json(
        { error: "Invitation has expired" },
        { status: 400 }
      );
    }

    if (isAccepted) {
      return NextResponse.json(
        { error: "This invitation has already been accepted" },
        { status: 400 }
      );
    }

    if (isRevoked) {
      return NextResponse.json(
        { error: "This invitation has been revoked" },
        { status: 400 }
      );
    }

    return NextResponse.json({
      valid: true,
      staffName: invitation.staff_name,
      staffEmail: invitation.staff_email,
    });
  } catch (error) {
    console.error("Invitation validation error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
