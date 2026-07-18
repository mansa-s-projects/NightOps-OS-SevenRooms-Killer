import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getUserAccess } from "@/lib/auth/getUserAccess";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ authorized: false, reason: "unauthenticated" }, { status: 401 });
  }

  const slug = request.nextUrl.searchParams.get("slug");
  if (!slug) {
    return NextResponse.json({ authorized: false, reason: "missing_slug" }, { status: 400 });
  }

  const access = await getUserAccess(user.id);
  const authorized = access.hasVenueAccess(slug);

  return NextResponse.json({
    authorized,
    isPlatformOwner: access.isPlatformOwner,
    hasOrganizationAccess: access.hasOrganizationAccess,
    venueSlugs: access.venueSlugs,
    reason: authorized ? "granted" : "no_access",
  });
}