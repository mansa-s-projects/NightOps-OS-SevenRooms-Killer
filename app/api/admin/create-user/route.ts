import { NextRequest, NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/serviceRole";
import { getRateLimitKey, checkRateLimit } from "@/lib/api-helpers";

export const runtime = "nodejs";

/**
 * POST /api/admin/create-user
 * Creates a new Supabase Auth user + inserts a profiles row.
 * Requires service-role privileges — never expose to the browser directly.
 */
export async function POST(req: NextRequest) {
  const key = getRateLimitKey(req);
  if (!checkRateLimit(key, 10, 60_000)) {
    return NextResponse.json({ error: "Rate limit exceeded." }, { status: 429 });
  }

  let body: { email?: string; password?: string; fullName?: string; role?: string; organizationId?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const { email, password, fullName, role, organizationId } = body;

  if (!email || !password) {
    return NextResponse.json({ error: "email and password are required." }, { status: 400 });
  }
  if (!email.includes("@")) {
    return NextResponse.json({ error: "Invalid email format." }, { status: 400 });
  }
  if (password.length < 8) {
    return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
  }

  let supabase;
  try {
    supabase = createServiceRoleClient();
  } catch (err) {
    return NextResponse.json({ error: "Service role client not configured." }, { status: 503 });
  }

  // Create the auth user
  const { data: authData, error: authError } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true, // auto-confirm, no need for email verification for admin creates
  });

  if (authError || !authData.user) {
    return NextResponse.json(
      { error: authError?.message || "Failed to create user." },
      { status: 422 }
    );
  }

  const userId = authData.user.id;

  // Upsert a profile row
  const { error: profileError } = await supabase
    .from("profiles")
    .upsert({
      id: userId,
      email,
      full_name: fullName || null,
      role: role || "staff",
      organization_id: organizationId || null,
      created_at: new Date().toISOString(),
    });

  if (profileError) {
    // User was created but profile failed — still return success with a warning
    console.warn("Profile upsert failed for user", userId, profileError.message);
    return NextResponse.json({
      userId,
      email,
      warning: `Auth user created but profile row failed: ${profileError.message}`,
    });
  }

  return NextResponse.json({ userId, email, fullName, role }, { status: 201 });
}
