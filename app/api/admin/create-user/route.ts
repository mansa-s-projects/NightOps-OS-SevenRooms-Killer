import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/serviceRole";
import { resolveUserAuthContext } from "@/lib/auth/canonical-resolver";
import { getRateLimitKey, checkRateLimit } from "@/lib/api-helpers";

export const runtime = "nodejs";

/** Only a verified platform owner or target-organization owner may provision accounts. */
export async function POST(req: NextRequest) {
  const session = await createClient();
  const { data: { user }, error } = await session.auth.getUser();
  if (error || !user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const context = await resolveUserAuthContext(user.id);
  if (!context || context.suspendedAt || context.userId === "dev-user-bypass") {
    return NextResponse.json({ error: "Administrator authorization required." }, { status: 403 });
  }
  // Reject ordinary members before parsing input or constructing a provisioning client.
  if (!context.isPlatformOwner && !Object.values(context.organizationRoles).includes("organization_owner")) {
    return NextResponse.json({ error: "Administrator authorization required." }, { status: 403 });
  }
  if (!checkRateLimit(getRateLimitKey(req), 10, 60_000)) {
    return NextResponse.json({ error: "Rate limit exceeded." }, { status: 429 });
  }

  let body;
  try { body = await req.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const { email, password, fullName, role = "staff_member", organizationId, venueId } = body;
  if (typeof email !== "string" || !email.includes("@") || typeof password !== "string" || password.length < 8 ||
      (fullName !== undefined && typeof fullName !== "string") || typeof role !== "string" ||
      typeof organizationId !== "string" || !organizationId ||
      (venueId !== undefined && typeof venueId !== "string")) {
    return NextResponse.json({ error: "Valid email, password (8+ characters), and organizationId are required." }, { status: 400 });
  }
  if (!context.isPlatformOwner && context.organizationRoles[organizationId] !== "organization_owner") {
    return NextResponse.json({ error: "Not authorized for this organization." }, { status: 403 });
  }
  // This endpoint cannot grant global ownership, including to an existing platform owner.
  if (role === "platform_owner") {
    return NextResponse.json({ error: "Platform ownership cannot be granted here." }, { status: 403 });
  }
  const db = createServiceRoleClient();
  const { data: org, error: orgError } = await db.from("organizations").select("id").eq("id", organizationId).maybeSingle();
  const { data: targetRole, error: roleError } = await db.from("roles").select("id, key, scope").eq("key", role).maybeSingle();
  if (orgError || roleError || !org || !targetRole || !["organization", "venue"].includes(targetRole.scope)) {
    return NextResponse.json({ error: "Invalid organization or role." }, { status: 400 });
  }
  if (targetRole.scope === "venue") {
    if (!venueId) return NextResponse.json({ error: "venueId is required for venue roles." }, { status: 400 });
    const { data: venue, error: venueError } = await db.from("venues").select("id")
      .eq("id", venueId).eq("organization_id", organizationId).maybeSingle();
    if (venueError || !venue) return NextResponse.json({ error: "Invalid venue for this organization." }, { status: 400 });
  }

  const { data: authData, error: authError } = await db.auth.admin.createUser({ email, password, email_confirm: true });
  if (authError || !authData.user) {
    return NextResponse.json({ error: "Failed to create user." }, { status: 422 });
  }
  const userId = authData.user.id;
  try {
    const { error: profileError } = await db.from("profiles").upsert({
      id: userId, email, full_name: fullName?.trim() || email,
    });
    if (profileError) throw profileError;
    const membership = {
      organization_id: organizationId, user_id: userId, role_id: targetRole.id,
      status: "active", invited_by: user.id,
      ...(targetRole.scope === "venue" ? { venue_id: venueId } : {}),
    };
    const { error: membershipError } = await db.from(targetRole.scope === "venue" ? "venue_memberships" : "organization_memberships").insert(membership);
    if (membershipError) throw membershipError;
  } catch (provisionError) {
    // Compensating rollback: never report a partially provisioned account as success.
    const { error: rollbackError } = await db.auth.admin.deleteUser(userId);
    console.error("[create-user] Provisioning failed", { userId, provisionError, rollbackError });
    return NextResponse.json({ error: "User provisioning failed.", ...(rollbackError ? { recoveryRequired: true, userId } : {}) }, { status: 500 });
  }
  return NextResponse.json({ userId, email, fullName, role }, { status: 201 });
}
