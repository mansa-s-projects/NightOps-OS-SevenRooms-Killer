import { createClient } from "@/lib/supabase/server";
import { apiResponse, apiError, checkMethod } from "@/lib/api-helpers";

export async function GET(req: Request) {
  // Check method
  const methodError = checkMethod(req, ["GET"]);
  if (methodError) return methodError;

  try {
    const supabase = await createClient();

    // Get current user
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return apiError("Unauthorized", 401);
    }

    // Fetch venues for this user's group
    const { data: venues, error } = await supabase
      .from("venues")
      .select("id, name, slug, accent_color, status")
      .order("name");

    if (error) {
      console.error("Supabase error:", error);
      return apiError("Failed to fetch venues", 500);
    }

    return apiResponse({
      success: true,
      venues: venues || [],
      count: (venues || []).length,
    });
  } catch (err: any) {
    console.error("API error:", err);
    return apiError(err.message, 500);
  }
}

export async function POST(req: Request) {
  const methodError = checkMethod(req, ["POST"]);
  if (methodError) return methodError;

  try {
    const supabase = await createClient();

    // Check auth
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return apiError("Unauthorized", 401);
    }

    // Parse body
    const body = await req.json();
    const { name, slug, accent_color } = body;

    if (!name || !slug) {
      return apiError("Missing required fields: name, slug", 400);
    }

    const { data: venue, error } = await supabase
      .from("venues")
      .insert([{
        name,
        slug,
        accent_color: accent_color || "#d8aa55",
        status: "active",
      }])
      .select()
      .single();

    if (error) {
      console.error("Supabase error:", error);
      return apiError("Failed to create venue", 500);
    }

    return apiResponse({ success: true, venue }, 201);
  } catch (err: any) {
    console.error("API error:", err);
    return apiError(err.message, 500);
  }
}
