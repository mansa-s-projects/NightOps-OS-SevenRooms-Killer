import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/serviceRole";

/**
 * POST /api/invitations/create
 *
 * Create a new staff invitation.
 * Only organization owners and managers with team.invite permission can create invitations.
 *
 * Request body:
 * {
 *   organizationId: string,
 *   staffName: string,
 *   staffEmail: string,
 *   roleId: string,
 *   venueIds: string[],
 *   expiresInDays?: number (default: 7)
 * }
 *
 * Returns:
 * - 401: User not authenticated
 * - 403: User lacks permission
 * - 400: Invalid input
 * - 409: Invitation already exists
 * - 500: Server error
 * - 201: Invitation created
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "Not authenticated" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const {
      organizationId,
      staffName,
      staffEmail,
      roleId,
      venueIds = [],
      expiresInDays = 7,
    } = body;

    // Validate input
    if (!organizationId || !staffName || !staffEmail || !roleId) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(staffEmail)) {
      return NextResponse.json(
        { error: "Invalid email format" },
        { status: 400 }
      );
    }

    // Check if user has permission to create invitations
    const { data: hasPerm } = await supabase.rpc(
      "has_organization_permission",
      {
        org: organizationId,
        perm_key: "team.invite",
      }
    );

    if (!hasPerm) {
      return NextResponse.json(
        { error: "You do not have permission to create invitations" },
        { status: 403 }
      );
    }

    // Check if invitation already exists
    const { data: existing } = await supabase
      .from("staff_invitations")
      .select("id")
      .eq("organization_id", organizationId)
      .eq("staff_email", staffEmail.toLowerCase())
      .eq("status", "pending")
      .single();

    if (existing) {
      return NextResponse.json(
        { error: "A pending invitation already exists for this email" },
        { status: 409 }
      );
    }

    // Use service role to create invitation
    const serviceSupabase = await createServiceRoleClient();

    // Create the invitation
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + expiresInDays);

    // Generate secure token
    const crypto = await import("crypto");
    const token = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    const { data: invitation, error: createError } = await serviceSupabase
      .from("staff_invitations")
      .insert({
        organization_id: organizationId,
        staff_name: staffName,
        staff_email: staffEmail.toLowerCase(),
        role_id: roleId,
        venue_ids: venueIds,
        invited_by: user.id,
        invitation_token_hash: tokenHash,
        expires_at: expiresAt.toISOString(),
      })
      .select()
      .single();

    if (createError || !invitation) {
      console.error("Create invitation error:", createError);
      return NextResponse.json(
        { error: "Failed to create invitation" },
        { status: 500 }
      );
    }

    // Generate invitation link
    const invitationUrl = `${request.nextUrl.origin}/invitations/accept?token=${token}`;

    // TODO: Send email with invitation link
    // For now, just return the link in the response (remove this in production!)

    return NextResponse.json(
      {
        success: true,
        invitation: {
          id: invitation.id,
          email: invitation.staff_email,
          expiresAt: invitation.expires_at,
        },
        // REMOVE IN PRODUCTION: Only for testing/demo
        invitationLink: invitationUrl,
        invitationToken: token,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create invitation error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

/**
 * GET /api/invitations/create
 *
 * Get organization roles for the create invitation form.
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "Not authenticated" },
        { status: 401 }
      );
    }

    const organizationId = request.nextUrl.searchParams.get(
      "organizationId"
    );

    if (!organizationId) {
      return NextResponse.json(
        { error: "Missing organizationId parameter" },
        { status: 400 }
      );
    }

    // Get all roles
    const { data: roles } = await supabase
      .from("roles")
      .select("id, key, label, scope")
      .eq("scope", "venue") // Only venue roles for staff
      .order("label");

    // Get venues for the organization
    const { data: venues } = await supabase
      .from("venues")
      .select("id, slug, name")
      .eq("organization_id", organizationId)
      .order("name");

    return NextResponse.json({
      roles: roles || [],
      venues: venues || [],
    });
  } catch (error) {
    console.error("Get invitation data error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
