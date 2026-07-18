import { createClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/serviceRole";
import { apiResponse, apiError, checkMethod } from "@/lib/api-helpers";

export async function GET(req: Request) {
  const methodError = checkMethod(req, ["GET"]);
  if (methodError) return methodError;

  try {
    const supabase = await createClient();
    const url = new URL(req.url);
    const slug = url.searchParams.get("slug");
    const allowAll = process.env.DISABLE_AUTH_GATE === "true";

    if (!allowAll) {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) {
        return apiError("Unauthorized", 401);
      }
    }

    let venueDirectory;
        try {
          venueDirectory = createServiceRoleClient();
        } catch {
          venueDirectory = await createClient();
        }
        let query = venueDirectory
      .from("venues")
      .select("id, name, slug, organization_id, branding")
      .order("name");

    if (slug) {
      query = query.eq("slug", slug);
    }

    const { data: venues, error } = await query;

    if (error) {
      console.error("Supabase error:", error);
      return apiError("Failed to fetch venues", 500);
    }

    return apiResponse({
      success: true,
      venues: venues || [],
      count: (venues || []).length,
    });
  } catch (err: unknown) {
    console.error("API error:", err);
    return apiError(err instanceof Error ? err.message : "Unexpected server error", 500);
  }
}

export async function POST(req: Request) {
  const methodError = checkMethod(req, ["POST"]);
  if (methodError) return methodError;

  try {
    const supabase = await createClient();

    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return apiError("Unauthorized", 401);
    }

    const body = await req.json() as Record<string, unknown>;
    const { name, slug, accent_color } = body;

    if (!name || !slug) {
      return apiError("Missing required fields: name, slug", 400);
    }

    const { data: venue, error } = await supabase
      .from("venues")
      .insert([{
        name: name as string,
        slug: slug as string,
        accent_color: (accent_color as string) || "#d8aa55",
        status: "active",
      }])
      .select()
      .single();

    if (error) {
      console.error("Supabase error:", error);
      return apiError("Failed to create venue", 500);
    }

    return apiResponse({ success: true, venue }, 201);
  } catch (err: unknown) {
    console.error("API error:", err);
    return apiError(err instanceof Error ? err.message : "Unexpected server error", 500);
  }
}