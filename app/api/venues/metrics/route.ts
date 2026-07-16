import { createClient } from "@/lib/supabase/server";
import { apiResponse, apiError, checkMethod } from "@/lib/api-helpers";

export async function GET(req: Request) {
  const methodError = checkMethod(req, ["GET"]);
  if (methodError) return methodError;

  try {
    const supabase = await createClient();
    const { searchParams } = new URL(req.url);
    const venueId = searchParams.get("venueId");

    if (!venueId) {
      return apiError("Missing venueId", 400);
    }

    // Fetch latest metrics for venue
    const { data: metrics, error } = await supabase
      .from("venue_metrics")
      .select("*")
      .eq("venue_id", venueId)
      .order("created_at", { ascending: false })
      .limit(1)
      .single();

    if (error && error.code !== "PGRST116") {
      console.error("Supabase error:", error);
      return apiError("Failed to fetch metrics", 500);
    }

    return apiResponse({
      success: true,
      metrics: metrics || {
        occupancy_percent: 0,
        revenue_aed: 0,
        tables_active: 0,
        staff_active: 0,
      },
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
    const body = await req.json();
    const { venueId, occupancy_percent, revenue_aed, tables_active, tables_total, staff_active, staff_total } = body;

    if (!venueId) {
      return apiError("Missing venueId", 400);
    }

    const { data: metrics, error } = await supabase
      .from("venue_metrics")
      .insert([{
        venue_id: venueId,
        occupancy_percent: occupancy_percent || 0,
        revenue_aed: revenue_aed || 0,
        tables_active: tables_active || 0,
        tables_total: tables_total || 0,
        staff_active: staff_active || 0,
        staff_total: staff_total || 0,
      }])
      .select()
      .single();

    if (error) {
      console.error("Supabase error:", error);
      return apiError("Failed to create metrics", 500);
    }

    return apiResponse({ success: true, metrics }, 201);
  } catch (err: unknown) {
    console.error("API error:", err);
    return apiError(err instanceof Error ? err.message : "Unexpected server error", 500);
  }
}
