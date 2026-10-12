import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/serviceRole";
import { requireUser } from "@/lib/auth/guards";

/**
 * GET /api/auth/me
 *
 * Resolves the current user's dynamic identity for the sidebar account panel:
 *  - Real authenticated session (profile, role, memberships)
 *  - Development bypass identity (explicitly flagged isDevBypass)
 *
 * Response shape:
 * {
 *   authenticated: boolean,
 *   isDevBypass: boolean,
 *   user: { id, email } | null,
 *   profile: { full_name, email, phone, avatar_url } | null,
 *   isPlatformOwner: boolean,
 *   venueRole: string | null,  // role label scoped to ?venueSlug
 *   orgRole: string | null,    // org-wide role label
 *   venueSlugs: string[]       // slugs the user can access
 * }
 */
export async function GET(request: NextRequest) {
  const venueSlug = request.nextUrl.searchParams.get("venueSlug") || null;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // ── Real authenticated session ───────────────────────────────────────
  if (user) {
    const serviceRole = createServiceRoleClient();

    const { data: profile } = await serviceRole
      .from("profiles")
      .select("full_name, email, phone, avatar_url, is_platform_owner")
      .eq("id", user.id)
      .maybeSingle();

    // Resolve venue role label (venue_memberships → roles)
    let venueRole: string | null = null;
    let venueRoleKey: string | null = null;
    if (venueSlug) {
      const { data: venue } = await serviceRole
        .from("venues")
        .select("id, organization_id")
        .eq("slug", venueSlug)
        .maybeSingle();

      if (venue) {
        const { data: vm } = await serviceRole
          .from("venue_memberships")
          .select("roles(key, label)")
          .eq("user_id", user.id)
          .eq("venue_id", venue.id)
          .eq("status", "active")
          .maybeSingle();

        if (vm?.roles) {
          venueRole = (vm.roles as any).label ?? (vm.roles as any).key ?? null;
          venueRoleKey = (vm.roles as any).key ?? null;
        }
      }
    }

    // Org-wide role (fallback when not venue-scoped)
    const { data: orgMembership } = await serviceRole
      .from("organization_memberships")
      .select("organizations(slug, name), roles(key, label)")
      .eq("user_id", user.id)
      .eq("status", "active")
      .limit(5);

    let orgRole: string | null = null;
    let orgRoleKey: string | null = null;
    const orgMembershipRows = (orgMembership || []) as any[];
    const primaryOrg = orgMembershipRows[0];
    if (primaryOrg) {
      orgRole = primaryOrg.roles?.label ?? primaryOrg.roles?.key ?? null;
      orgRoleKey = primaryOrg.roles?.key ?? null;
    }

    // Allowed venue slugs via venue_memberships
    const { data: venueMemberships } = await serviceRole
      .from("venue_memberships")
      .select("venues(slug)")
      .eq("user_id", user.id)
      .eq("status", "active");

    const venueSlugs: string[] = [
      ...(orgMembershipRows || []).map((m: any) => {
        const o = m.organizations as any;
        return Array.isArray(o) ? o[0]?.slug : o?.slug;
      }).filter(Boolean),
      ...(venueMemberships || []).map((vm: any) => {
        const v = vm.venues as any;
        return Array.isArray(v) ? v[0]?.slug : v?.slug;
      }).filter(Boolean),
    ];

    return NextResponse.json({
      authenticated: true,
      isDevBypass: false,
      user: { id: user.id, email: user.email || "" },
      profile: {
        full_name: profile?.full_name || null,
        email: profile?.email || user.email || "",
        phone: profile?.phone || null,
        avatar_url: profile?.avatar_url || null,
      },
      isPlatformOwner: !!profile?.is_platform_owner,
      venueRole,
      venueRoleKey,
      orgRole,
      orgRoleKey,
      venueSlugs: Array.from(new Set(venueSlugs)),
    });
  }

  // ── Development bypass identity ───────────────────────────────────────
  // requireUser() handles both real sessions and the dev bypass path.
  if (isDevBypassConfigured()) {
    try {
      const devUser = await requireUser();
      const serviceRole = createServiceRoleClient();

      const { data: profile } = await serviceRole
        .from("profiles")
        .select("full_name, email, phone, avatar_url, is_platform_owner")
        .eq("id", devUser.id)
        .maybeSingle();

      // Resolve org role for the dev identity
      let orgRole: string | null = null;
      let orgRoleKey: string | null = null;
      const { data: orgMembership } = await serviceRole
        .from("organization_memberships")
        .select("roles(key, label)")
        .eq("user_id", devUser.id)
        .eq("status", "active")
        .limit(1);
      const orgRow = (orgMembership || [])[0] as any;
      if (orgRow?.roles) {
        orgRole = orgRow.roles.label ?? orgRow.roles.key ?? null;
        orgRoleKey = orgRow.roles.key ?? null;
      }

      // Dev bypass: full venue directory via service role
      const { data: venues } = await serviceRole.from("venues").select("slug");
      const venueSlugs = (venues || []).map((v: any) => v.slug);

      return NextResponse.json({
        authenticated: true,
        isDevBypass: true,
        user: { id: devUser.id, email: profile?.email || devUser.email },
        profile: {
          full_name: profile?.full_name || "Development User",
          email: profile?.email || devUser.email,
          phone: profile?.phone || null,
          avatar_url: profile?.avatar_url || null,
        },
        isPlatformOwner: !!profile?.is_platform_owner || devUser.isPlatformOwner,
        venueRole: null,
        venueRoleKey: null,
        orgRole,
        orgRoleKey,
        venueSlugs,
      });
    } catch {
      // fall through to unauthenticated
    }
  }

  return NextResponse.json({
    authenticated: false,
    isDevBypass: false,
    user: null,
    profile: null,
    isPlatformOwner: false,
    venueRole: null,
    venueRoleKey: null,
    orgRole: null,
    orgRoleKey: null,
    venueSlugs: [],
  });
}
function isDevBypassConfigured(): boolean {
  if (process.env.NEXT_PUBLIC_ENABLE_DEV_BYPASS === "true") return true;
  if (process.env.DISABLE_AUTH_GATE === "true") return true;
  return process.env.NODE_ENV !== "production";
}

/**
 * PATCH /api/auth/me
 *
 * Updates the authenticated user's profile (full_name, phone).
 * Requires a real session (dev bypass identity cannot update).
 */
export async function PATCH(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();
    if (authErr || !user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const fullName = typeof body?.full_name === "string" ? body.full_name.trim() : undefined;
    const phone = typeof body?.phone === "string" ? body.phone.trim() : undefined;

    const patch: Record<string, string | null> = {};
    if (fullName !== undefined) {
      if (!fullName) return NextResponse.json({ success: false, error: "Name cannot be empty" }, { status: 400 });
      patch.full_name = fullName;
    }
    if (phone !== undefined) patch.phone = phone || null;

    if (Object.keys(patch).length === 0) {
      return NextResponse.json({ success: false, error: "No valid fields to update" }, { status: 400 });
    }

    const { error } = await supabase
      .from("profiles")
      .update(patch)
      .eq("id", user.id);

    if (error) {
      console.error("[api/auth/me] profile update failed:", error);
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[api/auth/me] PATCH failed:", err);
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Unexpected server error" },
      { status: 500 }
    );
  }
}