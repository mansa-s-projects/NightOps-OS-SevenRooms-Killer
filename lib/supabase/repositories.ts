import { createClient } from "./server";

/**
 * Fetch all venues for the authenticated user's group
 */
export async function getVenues() {
  const supabase = await createClient();
  const { data: venues, error } = await supabase
    .from("venues")
    .select("id, name, slug, accent_color, status")
    .order("name");

  if (error) {
    console.error("Error fetching venues:", error);
    throw error;
  }

  return venues || [];
}

/**
 * Fetch venue by slug
 */
export async function getVenueBySlug(slug: string) {
  const supabase = await createClient();
  const { data: venue, error } = await supabase
    .from("venues")
    .select("*")
    .eq("slug", slug)
    .single();

  if (error) {
    console.error("Error fetching venue:", error);
    throw error;
  }

  return venue;
}

/**
 * Fetch live metrics for a venue
 */
export async function getVenueMetrics(venueId: string) {
  const supabase = await createClient();
  const { data: metrics, error } = await supabase
    .from("venue_metrics")
    .select("*")
    .eq("venue_id", venueId)
    .order("created_at", { ascending: false })
    .limit(1)
    .single();

  if (error) {
    console.error("Error fetching metrics:", error);
    return null;
  }

  return metrics;
}

/**
 * Fetch active reservations (live flat schema, option B).
 * Live table has no venue_id/status=active/arrival_time — return the most
 * recent records and let the caller filter. Falls back to demo on error.
 */
export async function getReservations(venueId?: string) {
  const supabase = await createClient();
  const { data: reservations, error } = await supabase
    .from("reservations")
    .select("id, reservation_date, guest_count, contact_phone, conversation_summary, status, created_at")
    .order("reservation_date", { ascending: false })
    .limit(100);

  if (error) {
    console.error("Error fetching reservations:", error);
    throw error;
  }

  return reservations || [];
}

/**
 * Fetch staff for a venue
 */
export async function getStaff(venueId: string) {
  const supabase = await createClient();
  const { data: staff, error } = await supabase
    .from("staff")
    .select("id, name, role, status, position")
    .eq("venue_id", venueId)
    .eq("status", "active");

  if (error) {
    console.error("Error fetching staff:", error);
    throw error;
  }

  return staff || [];
}

/**
 * Fetch alerts/incidents for a venue
 */
export async function getAlerts(venueId?: string) {
  const supabase = await createClient();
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
    console.error("Error fetching alerts:", error);
    throw error;
  }

  return alerts || [];
}

/**
 * Fetch current user's profile
 */
export async function getCurrentUser() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  // Fetch user profile from custom table
  const { data: profile, error: profileError } = await supabase
    .from("user_profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (profileError) {
    return null;
  }

  return { ...user, profile };
}

/**
 * Create or update a venue
 */
export async function upsertVenue(venue: any) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("venues")
    .upsert([venue], { onConflict: "id" })
    .select()
    .single();

  if (error) {
    console.error("Error upserting venue:", error);
    throw error;
  }

  return data;
}

/**
 * Log an activity/audit trail
 */
export async function logActivity(
  userId: string,
  venueId: string,
  action: string,
  details: any
) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("audit_logs")
    .insert([
      {
        user_id: userId,
        venue_id: venueId,
        action,
        details,
        created_at: new Date().toISOString(),
      },
    ])
    .select()
    .single();

  if (error) {
    console.error("Error logging activity:", error);
  }

  return data;
}
