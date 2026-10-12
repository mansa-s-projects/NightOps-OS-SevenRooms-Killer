import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/guards";
import { resolveUserAuthContext } from "@/lib/auth/canonical-resolver";
import { createServiceRoleClient } from "@/lib/supabase/serviceRole";

/**
 * /api/incidents — server-side incidents API.
 *
 * Uses the service-role client on the backend so pages work regardless of
 * client-side PostgREST grants, while AUTHORIZATION is enforced server-side
 * against the real membership system (resolveUserAuthContext). RLS remains
 * enabled; the service role is the trusted backend authority, and every
 * response is org/venue-scoped.
 *
 * GET   ?venueSlug=&status=&severity=  → venue-scoped incident list
 * POST  {venueSlug, category, severity, location, description} → create
 * PATCH {id, venueSlug, status?, assigned_to?, resolution?} → update
 */

type AuthedUser = Awaited<ReturnType<typeof requireUser>>;

async function authorize(venueSlug: string, user: AuthedUser) {
  const serviceRole = createServiceRoleClient();

  const { data: venue } = await serviceRole
    .from("venues")
    .select("id, organization_id")
    .eq("slug", venueSlug)
    .maybeSingle();

  if (!venue) return { authorized: false as const, reason: "venue_not_found", venue: null };

  // Platform owner (incl. dev bypass) has global access.
  if (user.isPlatformOwner || user.id === "dev-user-bypass") {
    return { authorized: true as const, reason: "platform_owner", venue };
  }

  const context = await resolveUserAuthContext(user.id);
  if (!context) return { authorized: false as const, reason: "no_context", venue };

  const orgRoleAllowed =
    (context.organizationRoles[venue.organization_id as string] as string) === "organization_owner" ||
    (context.organizationRoles[venue.organization_id as string] as string) === "group_executive";

  if (
    context.venueIds.includes(venue.id as string) ||
    context.organizationIds.includes(venue.organization_id as string) ||
    orgRoleAllowed
  ) {
    return { authorized: true as const, reason: "member", venue };
  }

  return { authorized: false as const, reason: "forbidden", venue };
}

async function enrichIncidents(serviceRole: any, incidents: any[]) {
  const reporterIds = Array.from(new Set(incidents.map((i: any) => i.reported_by).filter(Boolean))) as string[];
  if (reporterIds.length === 0) return incidents.map((i: any) => ({ ...i, profiles: null }));

  const { data: profiles } = await serviceRole
    .from("profiles")
    .select("id, full_name, email")
    .in("id", reporterIds);

  const byId = new Map((profiles || []).map((p: any) => [p.id, p]));
  return incidents.map((i: any) => ({ ...i, profiles: byId.get(i.reported_by) || null }));
}

export async function GET(request: NextRequest) {
  try {
    const user = await requireUser();
    const venueSlug = request.nextUrl.searchParams.get("venueSlug");
    if (!venueSlug) {
      return NextResponse.json({ error: "venueSlug is required" }, { status: 400 });
    }

    const auth = await authorize(venueSlug, user);
    if (!auth.authorized) {
      const code = auth.reason === "venue_not_found" ? 404 : 403;
      return NextResponse.json({ error: "Not authorized for this venue", code: auth.reason }, { status: code });
    }

    const serviceRole = createServiceRoleClient();
    const status = request.nextUrl.searchParams.get("status") || null;
    const severity = request.nextUrl.searchParams.get("severity") || null;
    const dateFrom = request.nextUrl.searchParams.get("from") || null;
    const dateTo = request.nextUrl.searchParams.get("to") || null;

    let query: any = serviceRole
      .from("incidents")
      .select("id, organization_id, venue_id, reported_by, category, severity, location, description, status, assigned_to, resolution, created_at, resolved_at")
      .eq("organization_id", auth.venue.organization_id)
      .eq("venue_id", auth.venue.id)
      .order("created_at", { ascending: false });

    if (status) query = query.eq("status", status);
    if (severity) query = query.eq("severity", severity);
    if (dateFrom) query = query.gte("created_at", `${dateFrom}T00:00:00`);
    if (dateTo) query = query.lte("created_at", `${dateTo}T23:59:59`);

    const { data, error } = await query;
    if (error) throw error;

    const enriched = await enrichIncidents(serviceRole, data || []);
    return NextResponse.json({ incidents: enriched, venue: auth.venue });
  } catch (err) {
    console.error("[api/incidents] GET failed:", err);
    return NextResponse.json({ error: "Failed to load incidents" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireUser();
    const body = await request.json();
    const { venueSlug, category, severity, location, description } = body || {};

    if (!venueSlug || !description || !category || !severity) {
      return NextResponse.json({ error: "venueSlug, description, category and severity are required" }, { status: 400 });
    }

    const auth = await authorize(venueSlug, user);
    if (!auth.authorized) {
      return NextResponse.json({ error: "Not authorized for this venue" }, { status: 403 });
    }

    const serviceRole = createServiceRoleClient();

    // The dev-bypass pseudo user is not a UUID; resolve the development
    // profile whose email is dev@nightops.local when present.
    let reportedBy: string | null = user.id;
    if (user.id === "dev-user-bypass") {
      const { data: devProfile } = await serviceRole
        .from("profiles")
        .select("id")
        .eq("email", "dev@nightops.local")
        .maybeSingle();
      reportedBy = devProfile?.id || null;
    }

    const { data, error } = await serviceRole
      .from("incidents")
      .insert({
        organization_id: auth.venue.organization_id,
        venue_id: auth.venue.id,
        reported_by: reportedBy,
        category,
        severity,
        location: location || null,
        description,
        status: "open",
      })
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json({ incident: { ...data, profiles: null } }, { status: 201 });
  } catch (err) {
    console.error("[api/incidents] POST failed:", err);
    return NextResponse.json({ error: "Failed to create incident" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const user = await requireUser();
    const body = await request.json();
    const { id, venueSlug, status, assigned_to, resolution } = body || {};

    if (!id || !venueSlug) {
      return NextResponse.json({ error: "id and venueSlug are required" }, { status: 400 });
    }

    const auth = await authorize(venueSlug, user);
    if (!auth.authorized) {
      return NextResponse.json({ error: "Not authorized for this venue" }, { status: 403 });
    }

    const patch: Record<string, unknown> = {};
    if (status !== undefined) {
      const allowedStatuses = ["open", "under_review", "investigating", "resolved", "closed"];
      if (!allowedStatuses.includes(status)) {
        return NextResponse.json({ error: `Invalid status: ${status}` }, { status: 400 });
      }
      patch.status = status;
    }
    if (assigned_to !== undefined) patch.assigned_to = assigned_to || null;
    if (resolution !== undefined) patch.resolution = resolution || null;
    if (status === "resolved") patch.resolved_at = new Date().toISOString();

    if (Object.keys(patch).length === 0) {
      return NextResponse.json({ error: "No valid fields to update" }, { status: 400 });
    }

    const serviceRole = createServiceRoleClient();
    const { data, error } = await serviceRole
      .from("incidents")
      .update(patch)
      .eq("id", id)
      .eq("organization_id", auth.venue.organization_id)
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json({ incident: { ...data, profiles: null } });
  } catch (err) {
    console.error("[api/incidents] PATCH failed:", err);
    return NextResponse.json({ error: "Failed to update incident" }, { status: 500 });
  }
}