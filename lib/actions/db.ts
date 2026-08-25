"use server";

import { requireUser } from "@/lib/auth/guards";
import { resolveUserAuthContext } from "@/lib/auth/canonical-resolver";
import { createServiceRoleClient } from "@/lib/supabase/serviceRole";

/**
 * Checks if the current authenticated user has access to the requested venue.
 * Returns the verified user context and organization/venue IDs.
 */
async function verifyVenueAccess(venueIdOrSlug: string) {
  const user = await requireUser();
  const context = await resolveUserAuthContext(user.id);
  
  if (!context) {
    throw new Error("Unauthorized: Invalid user auth context");
  }

  const supabase = createServiceRoleClient();

  // Look up venue details safely (avoiding casting invalid UUID strings in Postgres .or() filters)
  const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(venueIdOrSlug);
  const query = supabase
    .from("venues")
    .select("id, organization_id, slug");

  const { data: venue, error: venueErr } = await (isUUID
    ? query.eq("id", venueIdOrSlug)
    : query.eq("slug", venueIdOrSlug)
  ).single();

  if (venueErr || !venue) {
    throw new Error(`Unauthorized: Venue not found or inaccessible (${venueIdOrSlug})`);
  }

  // Enforce access boundary
  const hasAccess =
    context.isPlatformOwner ||
    context.venueIds.includes(venue.id) ||
    context.organizationIds.includes(venue.organization_id);

  if (!hasAccess) {
    throw new Error("Unauthorized: Access to this venue is restricted");
  }

  return {
    user,
    context,
    venueId: venue.id,
    venueSlug: venue.slug,
    organizationId: venue.organization_id,
    supabase,
  };
}

// ── RESERVATIONS ACTIONS ──

export async function listReservationsAction(venueIdOrSlug: string, filters: any = {}) {
  const { supabase, venueId } = await verifyVenueAccess(venueIdOrSlug);

  let query = supabase
    .from("reservations")
    .select("*")
    .eq("venue_id", venueId)
    .order("arrival_at", { ascending: false });

  if (filters.status && filters.status !== "all") {
    query = query.eq("status", filters.status);
  }
  if (filters.dateFrom) {
    query = query.gte("arrival_at", `${filters.dateFrom}T00:00:00`);
  }
  if (filters.dateTo) {
    query = query.lte("arrival_at", `${filters.dateTo}T23:59:59`);
  }
  if (filters.search) {
    const searchTerm = `%${filters.search}%`;
    query = query.or(
      `guest_name.ilike.${searchTerm},contact_phone.ilike.${searchTerm},contact_email.ilike.${searchTerm},notes.ilike.${searchTerm},conversation_summary.ilike.${searchTerm}`
    );
  }
  if (filters.tableId) {
    query = query.eq("table_id", filters.tableId);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data || [];
}

export async function createReservationAction(venueIdOrSlug: string, input: any) {
  const { supabase, venueId, organizationId } = await verifyVenueAccess(venueIdOrSlug);

  const record = {
    ...input,
    venue_id: venueId,
    organization_id: organizationId,
    created_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from("reservations")
    .insert([record])
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function updateReservationAction(venueIdOrSlug: string, id: string, input: any) {
  const { supabase, venueId } = await verifyVenueAccess(venueIdOrSlug);

  const { data, error } = await supabase
    .from("reservations")
    .update(input)
    .eq("id", id)
    .eq("venue_id", venueId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function updateReservationStatusAction(venueIdOrSlug: string, id: string, statusUpdate: any) {
  const { supabase, venueId } = await verifyVenueAccess(venueIdOrSlug);

  const record: any = {
    status: statusUpdate.status,
    status_changed_at: statusUpdate.status_changed_at || new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  if (statusUpdate.changed_by) {
    record.status_changed_by = statusUpdate.changed_by;
  }

  const { data, error } = await supabase
    .from("reservations")
    .update(record)
    .eq("id", id)
    .eq("venue_id", venueId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function deleteReservationAction(venueIdOrSlug: string, id: string) {
  const { supabase, venueId } = await verifyVenueAccess(venueIdOrSlug);

  const { error } = await supabase
    .from("reservations")
    .delete()
    .eq("id", id)
    .eq("venue_id", venueId);

  if (error) throw new Error(error.message);
  return { success: true };
}

export async function getReservationSummaryStatsAction(venueIdOrSlug: string) {
  const { supabase, venueId } = await verifyVenueAccess(venueIdOrSlug);

  const { data, error } = await supabase
    .from("reservations")
    .select("status, guest_count, minimum_spend, deposit_amount")
    .eq("venue_id", venueId);

  if (error) throw new Error(error.message);

  const rows = data || [];
  const total = rows.length;
  const pending = rows.filter((r: any) => r.status === "pending").length;
  const confirmed = rows.filter((r: any) => r.status === "confirmed").length;
  const seated = rows.filter((r: any) => ["seated", "arrived"].includes(r.status)).length;
  const cancelled = rows.filter((r: any) => r.status === "cancelled").length;
  const noShow = rows.filter((r: any) => r.status === "no_show").length;
  const paid = rows.filter((r: any) => ["paid", "completed"].includes(r.status)).length;
  const expectedGuests = rows
    .filter((r: any) => !["cancelled", "no_show"].includes(r.status))
    .reduce((sum: number, r: any) => sum + (r.guest_count || 0), 0);
  const estimatedRevenue = rows
    .filter((r: any) => !["cancelled", "no_show"].includes(r.status))
    .reduce((sum: number, r: any) => sum + ((r.minimum_spend || 0) + (r.deposit_amount || 0)), 0);

  return {
    total,
    pending,
    confirmed,
    seated,
    cancelled,
    noShow,
    paid,
    expectedGuests,
    estimatedRevenue,
  };
}

// ── CALENDAR ACTIONS ──

export async function listCalendarEventsAction(venueIdOrSlug: string, dateFrom: string, dateTo: string) {
  const { supabase, venueId } = await verifyVenueAccess(venueIdOrSlug);

  const { data, error } = await supabase
    .from("events")
    .select("*")
    .eq("venue_id", venueId)
    .gte("starts_at", `${dateFrom}T00:00:00`)
    .lte("starts_at", `${dateTo}T23:59:59`);

  if (error) throw new Error(error.message);
  return data || [];
}

export async function listCalendarBookingsAction(venueIdOrSlug: string, dateFrom: string, dateTo: string) {
  const { supabase, venueId } = await verifyVenueAccess(venueIdOrSlug);

  const { data, error } = await supabase
    .from("calendar_bookings")
    .select("*")
    .eq("venue_id", venueId)
    .gte("starts_at", `${dateFrom}T00:00:00`)
    .lte("starts_at", `${dateTo}T23:59:59`);

  if (error) throw new Error(error.message);
  return data || [];
}

export async function listAvailabilitySchedulesAction(venueIdOrSlug: string) {
  const { supabase, venueId } = await verifyVenueAccess(venueIdOrSlug);

  const { data, error } = await supabase
    .from("availability_schedules")
    .select("*")
    .eq("venue_id", venueId);

  if (error) throw new Error(error.message);
  return data || [];
}

export async function listAvailabilityRulesAction(scheduleId: string) {
  // scheduleId is checked via RLS or queries, but since we are service role:
  const user = await requireUser();
  const supabase = createServiceRoleClient();

  const { data, error } = await supabase
    .from("availability_rules")
    .select("*")
    .eq("schedule_id", scheduleId);

  if (error) throw new Error(error.message);
  return data || [];
}

export async function createCalendarBookingAction(venueIdOrSlug: string, input: any) {
  const { supabase, venueId, organizationId } = await verifyVenueAccess(venueIdOrSlug);

  const record = {
    ...input,
    venue_id: venueId,
    organization_id: organizationId,
    created_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from("calendar_bookings")
    .insert([record])
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function updateCalendarBookingAction(venueIdOrSlug: string, id: string, input: any) {
  const { supabase, venueId } = await verifyVenueAccess(venueIdOrSlug);

  const { data, error } = await supabase
    .from("calendar_bookings")
    .update(input)
    .eq("id", id)
    .eq("venue_id", venueId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function createCalendarEventAction(venueIdOrSlug: string, input: any) {
  const { supabase, venueId, organizationId } = await verifyVenueAccess(venueIdOrSlug);

  const record = {
    ...input,
    venue_id: venueId,
    organization_id: organizationId,
    created_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from("events")
    .insert([record])
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function updateAvailabilityScheduleAction(venueIdOrSlug: string, id: string, input: any) {
  const { supabase, venueId } = await verifyVenueAccess(venueIdOrSlug);

  const { data, error } = await supabase
    .from("availability_schedules")
    .update(input)
    .eq("id", id)
    .eq("venue_id", venueId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function createAvailabilityScheduleAction(venueIdOrSlug: string, input: any) {
  const { supabase, venueId, organizationId } = await verifyVenueAccess(venueIdOrSlug);

  const record = {
    ...input,
    venue_id: venueId,
    organization_id: organizationId,
    created_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from("availability_schedules")
    .insert([record])
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function deleteAvailabilityScheduleAction(venueIdOrSlug: string, id: string) {
  const { supabase, venueId } = await verifyVenueAccess(venueIdOrSlug);

  const { error } = await supabase
    .from("availability_schedules")
    .delete()
    .eq("id", id)
    .eq("venue_id", venueId);

  if (error) throw new Error(error.message);
  return { success: true };
}

export async function updateAvailabilityRuleAction(id: string, input: any) {
  const user = await requireUser();
  const supabase = createServiceRoleClient();

  const { data, error } = await supabase
    .from("availability_rules")
    .update(input)
    .eq("id", id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function createAvailabilityRuleAction(input: any) {
  const user = await requireUser();
  const supabase = createServiceRoleClient();

  const { data, error } = await supabase
    .from("availability_rules")
    .insert([input])
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function deleteAvailabilityRuleAction(id: string) {
  const user = await requireUser();
  const supabase = createServiceRoleClient();

  const { error } = await supabase
    .from("availability_rules")
    .delete()
    .eq("id", id);

  if (error) throw new Error(error.message);
  return { success: true };
}

export async function getDashboardDataAction(venueIdOrSlug: string) {
  const { supabase, venueId } = await verifyVenueAccess(venueIdOrSlug);
  const today = new Date().toISOString().split("T")[0];

  // 1. Reservations Today
  const reservationsPromise = supabase
    .from("reservations")
    .select("id, guest_name, party_size, reservation_time, status, guest_count")
    .eq("venue_id", venueId)
    .gte("arrival_at", `${today}T00:00:00`)
    .lte("arrival_at", `${today}T23:59:59`)
    .order("reservation_time", { ascending: true });

  // 2. Floor tables
  const tablesPromise = supabase
    .from("floor_tables")
    .select("id, status")
    .eq("venue_id", venueId);

  // 3. Staff Shifts
  const shiftsPromise = supabase
    .from("shifts")
    .select("id, staff_id, staff_profiles:staff_id(full_name, employment_type), status")
    .eq("venue_id", venueId);

  // 4. Approvals
  const approvalsPromise = supabase
    .from("approvals")
    .select("id, title, requested_by, created_at")
    .eq("venue_id", venueId)
    .eq("status", "pending");

  // 5. Incidents
  const incidentsPromise = supabase
    .from("incidents")
    .select("id, title, severity, location, created_at")
    .eq("venue_id", venueId)
    .eq("status", "open");

  const [resResult, tablesResult, shiftsResult, approvalsResult, incidentsResult] = await Promise.allSettled([
    reservationsPromise,
    tablesPromise,
    shiftsPromise,
    approvalsPromise,
    incidentsPromise,
  ]);

  const result: any = {
    reservations: [],
    reservationsError: null,
    tables: [],
    tablesError: null,
    shifts: [],
    shiftsError: null,
    approvals: [],
    approvalsError: null,
    incidents: [],
    incidentsError: null,
  };

  if (resResult.status === "fulfilled" && !resResult.value.error) {
    result.reservations = resResult.value.data || [];
  } else {
    result.reservationsError = resResult.status === "fulfilled" ? resResult.value.error?.message : "Failed to load reservations";
  }

  if (tablesResult.status === "fulfilled" && !tablesResult.value.error) {
    result.tables = tablesResult.value.data || [];
  } else {
    result.tablesError = tablesResult.status === "fulfilled" ? tablesResult.value.error?.message : "Failed to load tables";
  }

  if (shiftsResult.status === "fulfilled" && !shiftsResult.value.error) {
    result.shifts = shiftsResult.value.data || [];
  } else {
    result.shiftsError = shiftsResult.status === "fulfilled" ? shiftsResult.value.error?.message : "Failed to load shifts";
  }

  if (approvalsResult.status === "fulfilled" && !approvalsResult.value.error) {
    result.approvals = approvalsResult.value.data || [];
  } else {
    result.approvalsError = approvalsResult.status === "fulfilled" ? approvalsResult.value.error?.message : "Failed to load approvals";
  }

  if (incidentsResult.status === "fulfilled" && !incidentsResult.value.error) {
    result.incidents = incidentsResult.value.data || [];
  } else {
    result.incidentsError = incidentsResult.status === "fulfilled" ? incidentsResult.value.error?.message : "Failed to load incidents";
  }

  return result;
}


