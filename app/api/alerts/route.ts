import { createClient } from "@/lib/supabase/server";
import { apiResponse, apiError, checkMethod } from "@/lib/api-helpers";

export async function GET(req: Request) {
  const methodError = checkMethod(req, ["GET"]);
  if (methodError) return methodError;

  try {
    const supabase = await createClient();

    // Verify user is authenticated
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return apiError("Unauthorized", 401);
    }

    const { searchParams } = new URL(req.url);
    const venueId = searchParams.get("venueId");

    let query = supabase
      .from("alerts")
      .select("*")
      .eq("resolved", false)
      .order("priority", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(20);

    if (venueId) {
      query = query.eq("venue_id", venueId);
    }

    const { data: alerts, error } = await query;

    if (error) {
      console.error("Supabase error:", error);
      // The alerts table may not be provisioned yet (PGRST205). Degrade
      // gracefully so the dashboard renders instead of returning a 500.
      if (error.code === "PGRST205" || error.code === "42P01") {
        return apiResponse({ success: true, alerts: [], count: 0, degraded: true });
      }
      return apiError("Failed to fetch alerts", 500);
    }

    return apiResponse({
      success: true,
      alerts: alerts || [],
      count: (alerts || []).length,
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

    // Verify user is authenticated
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return apiError("Unauthorized", 401);
    }

    const body = await req.json();
    const { venueId, title, message, priority } = body;

    if (!title || !message) {
      return apiError("Missing required fields: title, message", 400);
    }

    const { data: alert, error } = await supabase
      .from("alerts")
      .insert([{
        venue_id: venueId || null,
        title,
        message,
        priority: priority || "info",
        resolved: false,
      }])
      .select()
      .single();

    if (error) {
      console.error("Supabase error:", error);
      return apiError("Failed to create alert", 500);
    }

    return apiResponse({ success: true, alert }, 201);
  } catch (err: unknown) {
    console.error("API error:", err);
    return apiError(err instanceof Error ? err.message : "Unexpected server error", 500);
  }
}
