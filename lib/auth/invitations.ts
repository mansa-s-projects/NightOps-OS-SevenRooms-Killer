"use server";

import "server-only";
import { createClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/serviceRole";
import { redirect } from "next/navigation";
import { requireOrganizationPermission, requireUser } from "./guards";
import crypto from "crypto";

export interface CreateInvitationInput {
  email: string;
  organizationRoleId?: string;
  venueGrants?: Array<{ venueId: string; roleId: string }>;
  requireMfa?: boolean;
  welcomeMessage?: string;
}

export interface InvitationLink {
  id: string;
  rawToken: string;
  link: string;
  expiresAt: string;
}

/**
 * Generate a secure invitation token (256-bit random, store only SHA-256 hash).
 */
function generateInviteToken(): {
  rawToken: string;
  tokenHash: string;
} {
  const raw = crypto.randomBytes(32);
  const rawHex = raw.toString("hex");

  const digest = crypto.createHash("sha256").update(raw).digest("hex");

  return {
    rawToken: rawHex,
    tokenHash: digest,
  };
}

/**
 * Create an invitation for a new manager/staff user.
 * Gated by `invitations.manage` permission.
 */
export async function createInvitation(
  organizationId: string,
  input: CreateInvitationInput
): Promise<InvitationLink> {
  const user = await requireUser();

  // Guard: check permission
  const supabase = await createClient();

  const { data: hasPerm } = await supabase
    .rpc("has_organization_permission", {
      org: organizationId,
      perm_key: "invitations.manage",
    })
    .single();

  if (!hasPerm) {
    redirect("/unauthorized?reason=forbidden");
  }

  const { rawToken, tokenHash } = generateInviteToken();

  // Insert invitation
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

  const { data: invitation, error } = await supabase
    .from("manager_invitations")
    .insert({
      organization_id: organizationId,
      email: input.email.toLowerCase(),
      organization_role_id: input.organizationRoleId || null,
      venue_grants: input.venueGrants || [],
      require_mfa: input.requireMfa || false,
      welcome_message: input.welcomeMessage || null,
      token_hash: tokenHash,
      expires_at: expiresAt.toISOString(),
      invited_by: user.id,
      status: "pending",
    })
    .select("id")
    .single();

  if (error || !invitation) {
    throw new Error("Failed to create invitation");
  }

  // Build the invite link (stub: copy-paste UI, no email sent)
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const link = `${baseUrl}/auth/accept-invite?token=${rawToken}&id=${invitation.id}`;

  return {
    id: invitation.id,
    rawToken,
    link,
    expiresAt: expiresAt.toISOString(),
  };
}

/**
 * Resend an invitation (generates new token, invalidates old).
 */
export async function resendInvitation(
  organizationId: string,
  invitationId: string
): Promise<InvitationLink> {
  const user = await requireUser();
  const supabase = await createClient();

  // Guard: check permission
  const { data: hasPerm } = await supabase
    .rpc("has_organization_permission", {
      org: organizationId,
      perm_key: "invitations.manage",
    })
    .single();

  if (!hasPerm) {
    redirect("/unauthorized?reason=forbidden");
  }

  // Fetch existing invitation
  const { data: existing } = await supabase
    .from("manager_invitations")
    .select("email, organization_role_id, venue_grants, require_mfa, welcome_message")
    .eq("id", invitationId)
    .eq("organization_id", organizationId)
    .single();

  if (!existing) {
    throw new Error("Invitation not found");
  }

  // Generate new token
  const { rawToken, tokenHash } = generateInviteToken();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  // Update invitation with new token
  const { error: updateError } = await supabase
    .from("manager_invitations")
    .update({
      token_hash: tokenHash,
      expires_at: expiresAt.toISOString(),
    })
    .eq("id", invitationId);

  if (updateError) {
    throw new Error("Failed to resend invitation");
  }

  // Build the new link
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const link = `${baseUrl}/auth/accept-invite?token=${rawToken}&id=${invitationId}`;

  return {
    id: invitationId,
    rawToken,
    link,
    expiresAt: expiresAt.toISOString(),
  };
}

/**
 * Revoke an invitation (prevents future acceptance).
 */
export async function revokeInvitation(
  organizationId: string,
  invitationId: string
): Promise<void> {
  const user = await requireUser();
  const supabase = await createClient();

  // Guard: check permission
  const { data: hasPerm } = await supabase
    .rpc("has_organization_permission", {
      org: organizationId,
      perm_key: "invitations.manage",
    })
    .single();

  if (!hasPerm) {
    redirect("/unauthorized?reason=forbidden");
  }

  const { error } = await supabase
    .from("manager_invitations")
    .update({
      status: "revoked",
      revoked_at: new Date().toISOString(),
      revoked_by: user.id,
    })
    .eq("id", invitationId)
    .eq("organization_id", organizationId);

  if (error) {
    throw new Error("Failed to revoke invitation");
  }
}

/**
 * List invitations for an organization (for the Access page).
 */
export async function listInvitations(organizationId: string) {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("manager_invitations")
    .select(
      `
      id, email, status, expires_at, invited_by,
      roles(key, label) as organization_role
    `
    )
    .eq("organization_id", organizationId)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error("Failed to fetch invitations");
  }

  return data || [];
}

/**
 * Accept an invitation (server action for unauthenticated user).
 * Service-role only: creates auth user + provisions memberships.
 */
export async function acceptInvitation(
  invitationId: string,
  rawToken: string,
  password: string
): Promise<void> {
  const serviceRole = createServiceRoleClient();

  // Fetch the invitation
  const { data: invitation, error: fetchError } = await serviceRole
    .from("manager_invitations")
    .select(
      "id, email, organization_id, organization_role_id, venue_grants, require_mfa, status, expires_at, token_hash"
    )
    .eq("id", invitationId)
    .eq("status", "pending")
    .single();

  if (fetchError || !invitation) {
    throw new Error("Invitation not found or expired");
  }

  // Validate expiry
  if (new Date(invitation.expires_at) < new Date()) {
    throw new Error("Invitation has expired");
  }

  // Constant-time hash comparison
  const rawHash = crypto.createHash("sha256").update(rawToken).digest("hex");
  const hashMatch = crypto.timingSafeEqual(
    Buffer.from(rawHash),
    Buffer.from(invitation.token_hash)
  );

  if (!hashMatch) {
    throw new Error("Invalid invitation token");
  }

  // Create or update the auth user
  const { data: authUser, error: authError } = await serviceRole.auth.admin.createUser({
    email: invitation.email,
    password,
    email_confirm: true,
  });

  if (authError) {
    // User might already exist; try to update password instead
    // (This is a simplified flow — production would handle this more carefully)
    throw new Error("Failed to create user account");
  }

  const userId = authUser.user.id;

  // Create profile
  const { error: profileError } = await serviceRole
    .from("profiles")
    .upsert({
      id: userId,
      full_name: invitation.email.split("@")[0],
      email: invitation.email,
      is_platform_owner: false,
    })
    .single();

  if (profileError) {
    throw new Error("Failed to create user profile");
  }

  // Create organization membership (if org_role_id provided)
  if (invitation.organization_role_id) {
    const { error: orgError } = await serviceRole
      .from("organization_memberships")
      .insert({
        organization_id: invitation.organization_id,
        user_id: userId,
        role_id: invitation.organization_role_id,
        status: "active",
        invited_by: null, // Original inviter is in the invitation record
      });

    if (orgError) {
      throw new Error("Failed to create organization membership");
    }
  }

  // Create venue memberships (if venue_grants provided)
  if (invitation.venue_grants && invitation.venue_grants.length > 0) {
    for (const grant of invitation.venue_grants) {
      const { error: venueError } = await serviceRole
        .from("venue_memberships")
        .insert({
          organization_id: invitation.organization_id,
          venue_id: grant.venueId,
          user_id: userId,
          role_id: grant.roleId,
          status: "active",
          invited_by: null,
        });

      if (venueError) {
        throw new Error(`Failed to create venue membership for ${grant.venueId}`);
      }
    }
  }

  // Set MFA requirement if needed
  if (invitation.require_mfa) {
    const { error: mfaError } = await serviceRole
      .from("user_security_settings")
      .upsert({
        user_id: userId,
        mfa_required: true,
      });

    if (mfaError) {
      throw new Error("Failed to set MFA requirement");
    }
  }

  // Mark invitation as accepted
  const { error: acceptError } = await serviceRole
    .from("manager_invitations")
    .update({
      status: "accepted",
      accepted_at: new Date().toISOString(),
      accepted_user_id: userId,
    })
    .eq("id", invitationId);

  if (acceptError) {
    throw new Error("Failed to mark invitation as accepted");
  }

  // Audit log
  const { error: auditError } = await serviceRole
    .from("audit_logs")
    .insert({
      organization_id: invitation.organization_id,
      actor_id: userId,
      action: "invitation.accepted",
      entity_type: "manager_invitations",
      entity_id: invitationId,
      metadata: {
        email: invitation.email,
      },
    });

  // Audit errors are non-fatal
  if (auditError) {
    console.warn("Failed to write audit log for invitation acceptance", auditError);
  }
}
