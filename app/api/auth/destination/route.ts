import { resolvePostLoginDestination } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ destination: "/auth/login" }, { status: 401 });
  }

  const destination = await resolvePostLoginDestination(user.id);
  return NextResponse.json({ destination });
}
