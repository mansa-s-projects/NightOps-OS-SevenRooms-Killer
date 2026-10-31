"use server";

import { assertScopedPermission } from "@/lib/auth/scoped-permissions";
import { requireUser } from "@/lib/auth/guards";
import { resolveUserAuthContext } from "@/lib/auth/canonical-resolver";
import { createServiceRoleClient } from "@/lib/supabase/serviceRole";

/**
 * Checks if the current authenticated user has access to the requested venue.
 * Returns the verified user context and organization/venue IDs.
 */
async function verifyVenueAccess(venueIdOrSlug: string, permission?: string) {
  const user = await requireUser();
  const context = await resolveUserAuthContext(user.id);
  
  if (!context || context.suspendedAt) {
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

  if (permission) await assertScopedPermission(context, venue.organization_id, venue.id, permission);

  return {
    user,
    context,
    venueId: venue.id,
    venueSlug: venue.slug,
    organizationId: venue.organization_id,
    supabase,
  };
}

/**
 * Enforces that an authenticated user's auth context grants access to a given
 * organization (and optionally venue). Throws a safe "Unauthorized" error when
 * access is denied. All server actions fall back to this because the
 * service-role client bypasses RLS and therefore provides NO row-level net.
 */
function assertOrgAccess(
  context: Awaited<ReturnType<typeof resolveUserAuthContext>>,
  organizationId: string,
  venueId?: string
) {
  if (!context || context.suspendedAt) {
    throw new Error("Unauthorized: Invalid user auth context");
  }
  const hasAccess =
    context.isPlatformOwner ||
    context.organizationIds.includes(organizationId) ||
    (!!venueId && context.venueIds.includes(venueId));

  if (!hasAccess) {
    throw new Error("Unauthorized: Access to this resource is restricted");
  }
}

/**
 * Loads the availability schedule a rule belongs to, then enforces org/venue
 * access before returning the schedule's org context. Used by the availability
 * rules actions below because availability_rules has no direct org/venue
 * columns (ownership is derived via availability_schedules).
 */
async function resolveScheduleAccess(scheduleId: string, permission = "floor.read") {
  const user = await requireUser();
  const context = await resolveUserAuthContext(user.id);
  if (!context || context.suspendedAt) {
    throw new Error("Unauthorized: Invalid user auth context");
  }

  const supabase = createServiceRoleClient();
  const { data: schedule, error } = await supabase
    .from("availability_schedules")
    .select("id, organization_id, venue_id")
    .eq("id", scheduleId)
    .single();

  if (error || !schedule) {
    throw new Error("Availability schedule not found");
  }

  assertOrgAccess(context, schedule.organization_id, schedule.venue_id);
  await assertScopedPermission(context, schedule.organization_id, schedule.venue_id, permission);
  return { supabase, schedule };
}


function mutableFields(input: Record<string, any>) {
  const protectedKeys = new Set(["id", "organization_id", "venue_id", "schedule_id", "created_by", "created_at"]);
  return Object.fromEntries(Object.entries(input || {}).filter(([key]) => !protectedKeys.has(key)));
}

// ── RESERVATIONS: LIVE DB SHAPE ADAPTER ──
// The live `reservations` table is guest-FK shaped (guest_id -> guest_profiles),
// while the UI consumes a flat shape (guest_name, contact_phone, guest_count...).
// These helpers translate between the two so the modules work on the real DB.

const RESERVATIONS_DB_COLUMNS = new Set([
  "id", "organization_id", "venue_id", "night_session_id", "guest_id", "table_id",
  "source", "source_ref", "party_size", "arrival_at", "minimum_spend",
  "deposit_amount", "status", "notes", "created_by", "created_at",
]);

/** Picks only real columns of `reservations` from an arbitrary input object. */
function sanitizeReservationInput(input: Record<string, any>): Record<string, any> {
  const record: Record<string, any> = {};
  for (const key of Object.keys(input || {})) {
    if (RESERVATIONS_DB_COLUMNS.has(key)) record[key] = input[key];
  }
  if (record.party_size == null) {
    record.party_size = Number(input?.guest_count) || 1; // party_size NOT NULL
  }
  if (record.source == null) {
    record.source = input?.source || "staff"; // source NOT NULL
  }
  return record;
}

/** Maps a remote reservation row (with embedded guest_profiles) to the flat UI shape. */
function mapReservationRow(row: any) {
  const g = row?.guest_profiles ?? null;
  const arrival = row?.arrival_at ? new Date(row.arrival_at) : null;
  return {
    ...row,
    guest_name: g?.full_name ?? null,
    contact_phone: g?.phone ?? null,
    contact_email: g?.email ?? null,
    guest_count: row?.party_size ?? null,
    reservation_time: arrival
      ? arrival.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      : null,
  };
}

/** Finds an org-scoped guest by phone/email, or creates one (best-effort). */
async function resolveOrCreateGuest(
  supabase: any,
  organizationId: string,
  input: Record<string, any>
): Promise<string> {
  const guestName = String(input?.guest_name || "Guest").trim();
  const phone = input?.contact_phone || null;
  const email = input?.contact_email || null;

  if (input?.guest_id) {
    const { data: guest, error } = await supabase.from("guest_profiles").select("id")
      .eq("id", input.guest_id).eq("organization_id", organizationId).maybeSingle();
    if (error || !guest) throw new Error("Unauthorized: Guest does not belong to this organization");
    return guest.id;
  }

  if (phone || email) {
    let q = supabase
      .from("guest_profiles")
      .select("id")
      .eq("organization_id", organizationId);
    if (phone) q = q.eq("phone", phone);
    else if (email) q = q.eq("email", email);
    const { data: existing } = await q.maybeSingle();
    if (existing?.id) return existing.id;
  }

  const { data: created, error } = await supabase
    .from("guest_profiles")
    .insert({
      organization_id: organizationId,
      full_name: guestName,
      phone: phone || null,
      email: email || null,
    })
    .select("id")
    .single();

  if (error || !created) {
    throw new Error("Failed to create guest profile");
  }
  return created.id;
}

// ── RESERVATIONS ACTIONS ──

export async function listReservationsAction(venueIdOrSlug: string, filters: any = {}) {
  const { supabase, venueId } = await verifyVenueAccess(venueIdOrSlug, "reservations.read");

  let query = supabase
    .from("reservations")
    .select(`*, guest_profiles:guest_id (id, full_name, phone, email)`)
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
  if (filters.tableId) {
    query = query.eq("table_id", filters.tableId);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  let rows = (data || []).map(mapReservationRow);

  // Search applied in-memory over the joined guest columns (the live schema has
  // no flat guest_name/contact_phone columns to OR over server-side).
  if (filters.search) {
    const term = String(filters.search).toLowerCase();
    rows = rows.filter((r: any) =>
      [r.guest_name, r.contact_phone, r.contact_email, r.notes, r.source_ref].some(
        (v) => typeof v === "string" && v.toLowerCase().includes(term)
      )
    );
  }

  return rows;
}

export async function createReservationAction(venueIdOrSlug: string, input: any) {
  const { supabase, venueId, organizationId } = await verifyVenueAccess(venueIdOrSlug, "reservations.write");

  const guestId = await resolveOrCreateGuest(supabase, organizationId, input);

  const record: any = {
    ...sanitizeReservationInput(input),
    guest_id: guestId,
    venue_id: venueId,
    organization_id: organizationId,
    created_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from("reservations")
    .insert([record])
    .select(`*, guest_profiles:guest_id (full_name, phone, email)`)
    .single();

  if (error) throw new Error(error.message);
  return mapReservationRow(data);
}

export async function updateReservationAction(venueIdOrSlug: string, id: string, input: any) {
  const { supabase, venueId, organizationId } = await verifyVenueAccess(venueIdOrSlug, "reservations.write");

  const hasGuestFields =
    input?.guest_name || input?.contact_phone || input?.contact_email || input?.guest_id;

  const record: any = mutableFields(sanitizeReservationInput(input));
  if (hasGuestFields) {
    record.guest_id = await resolveOrCreateGuest(supabase, organizationId, input);
  }

  const { data, error } = await supabase
    .from("reservations")
    .update(record)
    .eq("id", id)
    .eq("venue_id", venueId)
    .select(`*, guest_profiles:guest_id (full_name, phone, email)`)
    .single();

  if (error) throw new Error(error.message);
  return mapReservationRow(data);
}

export async function updateReservationStatusAction(venueIdOrSlug: string, id: string, statusUpdate: any) {
  const { supabase, venueId } = await verifyVenueAccess(venueIdOrSlug, "reservations.write");

  // The live table only has a `status` column (no status_changed_at/updated_at).
  const record: any = { status: statusUpdate.status };

  const { data, error } = await supabase
    .from("reservations")
    .update(record)
    .eq("id", id)
    .eq("venue_id", venueId)
    .select(`*, guest_profiles:guest_id (full_name, phone, email)`)
    .single();

  if (error) throw new Error(error.message);
  return mapReservationRow(data);
}

export async function deleteReservationAction(venueIdOrSlug: string, id: string) {
  const { supabase, venueId } = await verifyVenueAccess(venueIdOrSlug, "reservations.write");

  const { error } = await supabase
    .from("reservations")
    .delete()
    .eq("id", id)
    .eq("venue_id", venueId);

  if (error) throw new Error(error.message);
  return { success: true };
}

export async function getReservationSummaryStatsAction(venueIdOrSlug: string) {
  const { supabase, venueId } = await verifyVenueAccess(venueIdOrSlug, "reservations.read");

  const { data, error } = await supabase
    .from("reservations")
    .select("status, party_size, minimum_spend, deposit_amount")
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
    .reduce((sum: number, r: any) => sum + (r.party_size || r.guest_count || 0), 0);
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
  const { supabase, venueId } = await verifyVenueAccess(venueIdOrSlug, "floor.read");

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
  const { supabase, venueId } = await verifyVenueAccess(venueIdOrSlug, "floor.read");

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
  const { supabase, venueId } = await verifyVenueAccess(venueIdOrSlug, "floor.read");

  const { data, error } = await supabase
    .from("availability_schedules")
    .select("*")
    .eq("venue_id", venueId);

  if (error) throw new Error(error.message);
  return data || [];
}

export async function listAvailabilityRulesAction(scheduleId: string) {
  // Service-role client bypasses RLS, so org/venue access is enforced explicitly
  const { supabase } = await resolveScheduleAccess(scheduleId);

  const { data, error } = await supabase
    .from("availability_rules")
    .select("*")
    .eq("schedule_id", scheduleId);

  if (error) throw new Error(error.message);
  return data || [];
}

export async function createCalendarBookingAction(venueIdOrSlug: string, input: any) {
  const { supabase, venueId, organizationId } = await verifyVenueAccess(venueIdOrSlug, "floor.write");

  const record = {
    ...mutableFields(input),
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
  const { supabase, venueId } = await verifyVenueAccess(venueIdOrSlug, "floor.write");

  const { data, error } = await supabase
    .from("calendar_bookings")
    .update(mutableFields(input))
    .eq("id", id)
    .eq("venue_id", venueId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function createCalendarEventAction(venueIdOrSlug: string, input: any) {
  const { supabase, venueId, organizationId } = await verifyVenueAccess(venueIdOrSlug, "floor.write");

  const record = {
    ...mutableFields(input),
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
  const { supabase, venueId } = await verifyVenueAccess(venueIdOrSlug, "floor.write");

  const { data, error } = await supabase
    .from("availability_schedules")
    .update(mutableFields(input))
    .eq("id", id)
    .eq("venue_id", venueId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function createAvailabilityScheduleAction(venueIdOrSlug: string, input: any) {
  const { supabase, venueId, organizationId } = await verifyVenueAccess(venueIdOrSlug, "floor.write");

  const record = {
    ...mutableFields(input),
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
  const { supabase, venueId } = await verifyVenueAccess(venueIdOrSlug, "floor.write");

  const { error } = await supabase
    .from("availability_schedules")
    .delete()
    .eq("id", id)
    .eq("venue_id", venueId);

  if (error) throw new Error(error.message);
  return { success: true };
}

export async function updateAvailabilityRuleAction(id: string, input: any) {
  // Prevent IDOR: resolve the schedule the rule belongs to and enforce access
  const { supabase, schedule } = await resolveScheduleAccessFromRule(id, "floor.write");

  const { data, error } = await supabase
    .from("availability_rules")
    .update(mutableFields(input))
    .eq("id", id)
    .eq("schedule_id", schedule.id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function createAvailabilityRuleAction(input: any) {
  // Prevent cross-org writes: the rule must belong to a schedule the user can access
  const scheduleId = input?.schedule_id;
  if (!scheduleId) throw new Error("schedule_id is required");

  const { supabase } = await resolveScheduleAccess(scheduleId, "floor.write");

  const { data, error } = await supabase
    .from("availability_rules")
    .insert([input])
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function deleteAvailabilityRuleAction(id: string) {
  // Prevent IDOR: resolve the schedule the rule belongs to and enforce access
  const { supabase, schedule } = await resolveScheduleAccessFromRule(id, "floor.write");

  const { error } = await supabase
    .from("availability_rules")
    .delete()
    .eq("id", id)
    .eq("schedule_id", schedule.id);

  if (error) throw new Error(error.message);
  return { success: true };
}

/**
 * Resolves the availability schedule for a rule id, enforcing org/venue access.
 */
async function resolveScheduleAccessFromRule(ruleId: string, permission: string) {
  const user = await requireUser();
  const context = await resolveUserAuthContext(user.id);
  if (!context || context.suspendedAt) {
    throw new Error("Unauthorized: Invalid user auth context");
  }

  const supabase = createServiceRoleClient();
  const { data: rule, error: ruleErr } = await supabase
    .from("availability_rules")
    .select("schedule_id")
    .eq("id", ruleId)
    .single();

  if (ruleErr || !rule) {
    throw new Error("Availability rule not found");
  }

  const { schedule } = await resolveScheduleAccess(rule.schedule_id, permission);
  return { supabase, schedule };
}

export async function getDashboardDataAction(venueIdOrSlug: string) {
  const { supabase, venueId } = await verifyVenueAccess(venueIdOrSlug);
  const today = new Date().toISOString().split("T")[0];

  // 1. Reservations Today (guest-FK table, embedded guest data, mapped to flat shape)
  const reservationsPromise = supabase
    .from("reservations")
    .select(`id, guest_id, party_size, arrival_at, status, guest_profiles:guest_id (full_name, phone, email)`)
    .eq("venue_id", venueId)
    .gte("arrival_at", `${today}T00:00:00`)
    .lte("arrival_at", `${today}T23:59:59`)
    .order("arrival_at", { ascending: true });

  // 2. Floor tables (live table has no status column; count only)
  const tablesPromise = supabase
    .from("floor_tables")
    .select("id")
    .eq("venue_id", venueId);

  // 3. Staff Shifts (embed profile -> full_name; live table has employment_status)
  const shiftsPromise = supabase
    .from("shifts")
    .select(`id, staff_id, status, staff_profiles:staff_id (profile:profile_id (full_name), employment_status)`)
    .eq("venue_id", venueId);

  // 4. Approvals (live table is approval_requests; requester via profiles)
  const approvalsPromise = supabase
    .from("approval_requests")
    .select(`id, request_type, requester_id, created_at, profiles:requester_id (full_name)`)
    .eq("venue_id", venueId)
    .eq("status", "pending");

  // 5. Incidents (live table has no title column; use category)
  const incidentsPromise = supabase
    .from("incidents")
    .select("id, category, severity, location, status, created_at")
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
    result.reservations = (resResult.value.data || []).map(mapReservationRow);
  } else {
    result.reservationsError = resResult.status === "fulfilled" ? resResult.value.error?.message : "Failed to load reservations";
  }

  if (tablesResult.status === "fulfilled" && !tablesResult.value.error) {
    result.tables = tablesResult.value.data || [];
  } else {
    result.tablesError = tablesResult.status === "fulfilled" ? tablesResult.value.error?.message : "Failed to load tables";
  }

  if (shiftsResult.status === "fulfilled" && !shiftsResult.value.error) {
    result.shifts = (shiftsResult.value.data || []).map((s: any) => ({
      ...s,
      // Dashboard + UI read `staff_profiles.full_name` / `employment_type`
      staff_profiles: {
        full_name: s.staff_profiles?.profile?.full_name || "Unknown",
        employment_type: s.staff_profiles?.employment_status || "",
      },
    }));
  } else {
    result.shiftsError = shiftsResult.status === "fulfilled" ? shiftsResult.value.error?.message : "Failed to load shifts";
  }

  if (approvalsResult.status === "fulfilled" && !approvalsResult.value.error) {
    result.approvals = (approvalsResult.value.data || []).map((a: any) => ({
      id: a.id,
      title: a.request_type,
      requested_by: a.profiles?.full_name || "",
      created_at: a.created_at,
    }));
  } else {
    const msg =
      approvalsResult.status === "fulfilled"
        ? approvalsResult.value.error?.message
        : "Failed to load approvals";
    if (msg && (msg.includes("42P01") || msg.includes("Could not find the table"))) {
      result.approvals = [];
    } else {
      result.approvalsError = msg || "Failed to load approvals";
    }
  }

  if (incidentsResult.status === "fulfilled" && !incidentsResult.value.error) {
    result.incidents = (incidentsResult.value.data || []).map((i: any) => ({
      id: i.id,
      title: i.category,
      severity: i.severity,
      location: i.location,
      created_at: i.created_at,
    }));
  } else {
    result.incidentsError = incidentsResult.status === "fulfilled" ? incidentsResult.value.error?.message : "Failed to load incidents";
  }

  return result;
}

// ── VENUE CONTEXT RESOLVER ──
export async function resolveVenueContextAction(venueSlug: string) {
  try {
    const { venueId, organizationId } = await verifyVenueAccess(venueSlug);
    return { success: true, venueId, organizationId };
  } catch (err: any) {
    // Never leak raw server/database error strings to the client.
    console.error("[resolveVenueContextAction] Failed:", err);
    const raw = String(err?.message || "");
    const safe = raw.startsWith("Unauthorized:")
      ? raw
      : "Failed to resolve venue context";
    return { success: false, error: safe };
  }
}

// ── ATTENDANCE ACTIONS ──
export async function listAttendanceAction(
  venueIdOrSlug: string,
  filters: { dateFrom?: string; dateTo?: string } = {}
) {
  const { supabase, venueId } = await verifyVenueAccess(venueIdOrSlug, "staff.manage");

  let query = supabase
    .from("attendance")
    .select(`
      id,
      shift_id,
      checked_in_at,
      checked_out_at,
      method,
      late_minutes,
      evidence,
      shift:shift_id (
        id,
        staff_id,
        starts_at,
        ends_at,
        section,
        status,
        venue_id,
        staff_profiles:staff_id (
          id,
          employee_code,
          department,
          profile:profile_id (id, full_name, phone)
        )
      )
    `);

  if (filters.dateFrom) {
    query = query.gte("checked_in_at", `${filters.dateFrom}T00:00:00`);
  }
  if (filters.dateTo) {
    query = query.lte("checked_in_at", `${filters.dateTo}T23:59:59`);
  }

  const { data, error } = await query.order("checked_in_at", { ascending: false });
  if (error) throw new Error(error.message);

  // Map to align with frontend (flatten nested profiles)
  const mapped = (data || []).map((item: any) => {
    const shift = item.shift;
    const staffProfile = shift?.staff_profiles;
    const profile = staffProfile?.profile;
    
    return {
      ...item,
      shift: shift ? {
        ...shift,
        staff_profiles: staffProfile ? {
          ...staffProfile,
          full_name: profile?.full_name || "Unknown",
        } : null
      } : null
    };
  });

  // Filter in JS by shift's venue_id since we need RLS-bypass secure filtering
  return mapped.filter((item: any) => item.shift?.venue_id === venueId);
}

export async function listShiftsAction(
  venueIdOrSlug: string,
  dateFrom: string,
  dateTo: string
) {
  const { supabase, venueId, organizationId } = await verifyVenueAccess(venueIdOrSlug, "staff.manage");

  const { data, error } = await supabase
    .from("shifts")
    .select(`
      id,
      staff_id,
      starts_at,
      ends_at,
      section,
      staff_profiles:staff_id (
        id,
        profile:profile_id (full_name)
      )
    `)
    .eq("organization_id", organizationId)
    .eq("venue_id", venueId)
    .gte("starts_at", `${dateFrom}T00:00:00`)
    .lte("starts_at", `${dateTo}T23:59:59`)
    .order("starts_at", { ascending: true });

  if (error) throw new Error(error.message);

  return (data || []).map((s: any) => ({
    id: s.id,
    staff_id: s.staff_id,
    starts_at: s.starts_at,
    ends_at: s.ends_at,
    section: s.section,
    staff_name: s.staff_profiles?.profile?.full_name || "Unknown",
  }));
}

// ── STAFF ACTIONS ──
export async function listStaffProfilesAction(venueIdOrSlug: string) {
  const { supabase, organizationId } = await verifyVenueAccess(venueIdOrSlug, "staff.manage");

  const { data, error } = await supabase
    .from("staff_profiles")
    .select(`
      id,
      department,
      job_title,
      profile:profile_id (
        full_name
      )
    `)
    .eq("organization_id", organizationId);

  if (error) throw new Error(error.message);

  return (data || []).map((s: any) => ({
    id: s.id,
    department: s.department,
    job_title: s.job_title,
    full_name: s.profile?.full_name || "Unknown",
  }));
}

// ── TASKS ACTIONS ──
export async function listTasksAction(venueIdOrSlug: string) {
  const { supabase, venueId, organizationId } = await verifyVenueAccess(venueIdOrSlug, "staff.manage");

  const { data, error } = await supabase
    .from("staff_tasks")
    .select(`
      *,
      staff_profiles:assigned_to (
        id,
        profile:profile_id (
          full_name
        )
      )
    `)
    .eq("organization_id", organizationId)
    .eq("venue_id", venueId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return (data || []).map((t: any) => ({
    ...t,
    staff_name: t.staff_profiles?.profile?.full_name || "Unassigned",
  }));
}

export async function createTaskAction(venueIdOrSlug: string, input: any) {
  const { supabase, venueId, organizationId, user } = await verifyVenueAccess(venueIdOrSlug, "staff.manage");

  const record = {
    ...mutableFields(input),
    venue_id: venueId,
    organization_id: organizationId,
    assigned_by: user.id,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from("staff_tasks")
    .insert([record])
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function updateTaskStatusAction(venueIdOrSlug: string, taskId: string, status: string) {
  const { supabase, venueId, organizationId } = await verifyVenueAccess(venueIdOrSlug, "staff.manage");

  const updates: any = {
    status,
    updated_at: new Date().toISOString(),
  };
  if (status === "completed") {
    updates.completed_at = new Date().toISOString();
  } else {
    updates.completed_at = null;
  }

  const { data, error } = await supabase
    .from("staff_tasks")
    .update(updates)
    .eq("id", taskId)
    .eq("venue_id", venueId)
    .eq("organization_id", organizationId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

// ── PAYROLL ACTIONS ──
export async function listPayrollPeriodsAction(venueIdOrSlug: string) {
  const { supabase, organizationId, context } = await verifyVenueAccess(venueIdOrSlug, "finance.view");
  await assertScopedPermission(context, organizationId, null, "finance.view");

  const { data, error } = await supabase
    .from("payroll_periods")
    .select("*")
    .eq("organization_id", organizationId)
    .order("period_start", { ascending: false });

  if (error) throw new Error(error.message);
  return data || [];
}

export async function listPayrollInputsAction(venueIdOrSlug: string, periodId: string) {
  const { supabase, organizationId, context } = await verifyVenueAccess(venueIdOrSlug, "finance.view");
  await assertScopedPermission(context, organizationId, null, "finance.view");

  const { data, error } = await supabase
    .from("payroll_inputs")
    .select(`
      *,
      staff_profiles:staff_id (
        id,
        department,
        profile:profile_id (
          full_name
        )
      )
    `)
    .eq("payroll_period_id", periodId)
    .eq("organization_id", organizationId);

  if (error) throw new Error(error.message);

  return (data || []).map((item: any) => ({
    ...item,
    staff_name: item.staff_profiles?.profile?.full_name || "Unknown",
    department: item.staff_profiles?.department || "",
  }));
}

export async function createPayrollPeriodAction(venueIdOrSlug: string, start: string, end: string) {
  const { supabase, organizationId, context } = await verifyVenueAccess(venueIdOrSlug, "finance.approve");
  await assertScopedPermission(context, organizationId, null, "finance.approve");

  const record = {
    organization_id: organizationId,
    period_start: start,
    period_end: end,
    status: "open",
    created_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from("payroll_periods")
    .insert([record])
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function lockPayrollPeriodAction(venueIdOrSlug: string, periodId: string) {
  const { supabase, organizationId, context } = await verifyVenueAccess(venueIdOrSlug, "finance.approve");
  await assertScopedPermission(context, organizationId, null, "finance.approve");

  const { data, error } = await supabase
    .from("payroll_periods")
    .update({ status: "locked" })
    .eq("id", periodId)
    .eq("organization_id", organizationId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function upsertPayrollInputAction(venueIdOrSlug: string, input: any) {
  const { supabase, organizationId, context } = await verifyVenueAccess(venueIdOrSlug, "finance.approve");
  await assertScopedPermission(context, organizationId, null, "finance.approve");

  for (const [table, id] of [["payroll_periods", input?.payroll_period_id], ["staff_profiles", input?.staff_id]]) {
    const { data: owned, error } = await supabase.from(table).select("id")
      .eq("id", id).eq("organization_id", organizationId).maybeSingle();
    if (error || !owned) throw new Error("Unauthorized: Payroll record does not belong to this organization");
  }
  const { data, error } = await supabase
    .from("payroll_inputs")
    .upsert([{ ...mutableFields(input), organization_id: organizationId }], { onConflict: "payroll_period_id,staff_id" })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

// ── ASSETS ACTIONS ──
export async function listAssetsAction(venueIdOrSlug: string) {
  const { supabase, organizationId } = await verifyVenueAccess(venueIdOrSlug, "staff.manage");

  const { data, error } = await supabase
    .from("staff_assets")
    .select("*")
    .eq("organization_id", organizationId)
    .order("created_at", { ascending: false });

  if (error) {
    if (error.code === "42P01") return [];
    throw new Error(error.message);
  }
  return data || [];
}

export async function listAssetAssignmentsAction(venueIdOrSlug: string) {
  const { supabase, organizationId } = await verifyVenueAccess(venueIdOrSlug, "staff.manage");

  const { data, error } = await supabase
    .from("asset_assignments")
    .select(`
      *,
      staff_profiles:staff_id (
        id,
        profile:profile_id (
          full_name
        )
      ),
      staff_assets:asset_id (
        organization_id,
        asset_type,
        asset_code,
        size
      )
    `)
    // Server-side organization filter on the embedded asset (not client-side JS)
    .eq("staff_assets.organization_id", organizationId)
    .order("issued_at", { ascending: false });

  if (error) {
    if (error.code === "42P01") return [];
    throw new Error(error.message);
  }

  // Belt-and-braces: also drop any rows whose asset org doesn't match
  const filtered = (data || []).filter(
    (item: any) => item.staff_assets?.organization_id === organizationId
  );

  return filtered.map((a: any) => ({
    ...a,
    staff_name: a.staff_profiles?.profile?.full_name || "Unknown",
    asset_type: a.staff_assets?.asset_type || "—",
    asset_code: a.staff_assets?.asset_code || "—",
    size: a.staff_assets?.size || "—",
  }));
}

export async function addAssetInventoryAction(venueIdOrSlug: string, input: any) {
  const { supabase, organizationId } = await verifyVenueAccess(venueIdOrSlug, "staff.manage");

  const record = {
    ...mutableFields(input),
    organization_id: organizationId,
    created_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from("staff_assets")
    .insert([record])
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function issueAssetAction(venueIdOrSlug: string, input: any) {
  const { supabase, organizationId, user } = await verifyVenueAccess(venueIdOrSlug, "staff.manage");

  // Prevent assigning an asset that belongs to another organization
  if (!input?.asset_id) throw new Error("asset_id is required");

  const { data: asset, error: assetErr } = await supabase
    .from("staff_assets")
    .select("id, status, organization_id")
    .eq("id", input.asset_id)
    .single();

  if (assetErr || !asset) throw new Error("Asset not found");
  if (asset.organization_id !== organizationId) {
    throw new Error("Unauthorized: Asset does not belong to this organization");
  }
  if (asset.status === "assigned") {
    throw new Error("Asset is already assigned");
  }

  const record = {
    ...mutableFields(input),
    issued_by: user.id,
    issued_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from("asset_assignments")
    .insert([record])
    .select()
    .single();

  if (error) throw new Error(error.message);

  // Update asset status (scoped to this organization)
  await supabase
    .from("staff_assets")
    .update({ status: "assigned" })
    .eq("id", input.asset_id)
    .eq("organization_id", organizationId);

  return data;
}

export async function returnAssetAction(
  venueIdOrSlug: string,
  assignmentId: string,
  condition: string,
  damageNotes?: string
) {
  const { supabase, organizationId, user } = await verifyVenueAccess(venueIdOrSlug, "staff.manage");

  // Verify the assignment's asset belongs to this organization before touching it
  const { data: assignment, error: assignmentErr } = await supabase
    .from("asset_assignments")
    .select("id, asset_id, staff_id")
    .eq("id", assignmentId)
    .single();

  if (assignmentErr || !assignment) throw new Error("Assignment not found");

  const { data: staffProfile } = await supabase
    .from("staff_profiles")
    .select("organization_id")
    .eq("id", assignment.staff_id)
    .single();

  if (!staffProfile || staffProfile.organization_id !== organizationId) {
    throw new Error("Unauthorized: Assignment does not belong to this organization");
  }

  const { data, error } = await supabase
    .from("asset_assignments")
    .update({
      returned_at: new Date().toISOString(),
      returned_by: user.id,
      condition_on_return: condition,
      damage_notes: damageNotes || null,
    })
    .eq("id", assignmentId)
    .select()
    .single();

  if (error) throw new Error(error.message);

  // Set asset status to available (or damaged if condition is bad)
  const assetId = data.asset_id;
  const newStatus = (condition === "damaged" || damageNotes) ? "damaged" : "available";

  await supabase
    .from("staff_assets")
    .update({ status: newStatus })
    .eq("id", assetId)
    .eq("organization_id", organizationId);

  return data;
}

// ── PROMOTERS ACTIONS ──
export async function listPromotersAction(venueIdOrSlug: string) {
  const { supabase, venueId, organizationId } = await verifyVenueAccess(venueIdOrSlug, "staff.manage");

  // 1. Get staff venue assignments
  const { data: assignments } = await supabase
    .from("staff_venue_assignments")
    .select("staff_id")
    .eq("venue_id", venueId);

  const staffIds = assignments?.map((a: any) => a.staff_id) || [];

  // Guard: `.in()` with an empty array is rejected by PostgREST
  if (staffIds.length === 0) {
    return [];
  }

  // 2. Fetch promoters details
  const { data, error } = await supabase
    .from("promoters")
    .select(`
      *,
      staff_profiles:staff_id (
        id,
        profile:profile_id (
          full_name,
          phone,
          email
        )
      )
    `)
    .eq("organization_id", organizationId)
    .in("staff_id", staffIds);

  if (error) throw new Error(error.message);

  return (data || []).map((p: any) => ({
    ...p,
    full_name: p.staff_profiles?.profile?.full_name || "Unknown",
    name: p.staff_profiles?.profile?.full_name || "Unknown",
    phone: p.staff_profiles?.profile?.phone || "",
    email: p.staff_profiles?.profile?.email || "",
  }));
}

// ── APPROVALS ACTIONS ──
export async function listApprovalsAction(venueIdOrSlug: string, statusFilter?: string) {
  const { supabase, venueId, organizationId } = await verifyVenueAccess(venueIdOrSlug, "approval.view");

  let query = supabase
    .from("approval_requests")
    .select(`
      *,
      profiles:requester_id (
        full_name,
        email
      )
    `)
    .eq("organization_id", organizationId)
    .eq("venue_id", venueId)
    .order("created_at", { ascending: false });

  if (statusFilter) {
    query = query.eq("status", statusFilter);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  return (data || []).map((item: any) => ({
    ...item,
    requester_name: item.profiles?.full_name || "Unknown",
    requester_email: item.profiles?.email || "",
  }));
}

export async function decideApprovalAction(
  venueIdOrSlug: string,
  approvalId: string,
  status: "approved" | "rejected",
  reason?: string
) {
  const { supabase, venueId, organizationId, user } = await verifyVenueAccess(venueIdOrSlug, "approval.decide");

  const { data, error } = await supabase
    .from("approval_requests")
    .update({
      status,
      decided_by: user.id,
      decided_at: new Date().toISOString(),
      decision_reason: reason || null,
    })
    .eq("id", approvalId)
    .eq("organization_id", organizationId)
    .eq("venue_id", venueId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

// ── GUESTS ACTIONS ──
export async function listGuestsAction(venueIdOrSlug: string, search?: string) {
  const { supabase, organizationId } = await verifyVenueAccess(venueIdOrSlug, "guests.read");

  const { data, error } = await supabase
    .from("guest_profiles")
    .select("*")
    .eq("organization_id", organizationId)
    .order("full_name");

  if (error) throw new Error(error.message);

  const rows = data || [];
  if (!search) return rows;

  const query = search.toLowerCase();
  return rows.filter((g: any) => 
    (g.full_name || "").toLowerCase().includes(query) ||
    (g.phone || "").includes(query) ||
    (g.email || "").toLowerCase().includes(query)
  );
}

export async function getGuestByIdAction(venueIdOrSlug: string, guestId: string) {
  const { supabase, organizationId } = await verifyVenueAccess(venueIdOrSlug, "guests.read");

  const { data, error } = await supabase
    .from("guest_profiles")
    .select("*")
    .eq("id", guestId)
    .eq("organization_id", organizationId)
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function createGuestAction(venueIdOrSlug: string, input: any) {
  const { supabase, organizationId } = await verifyVenueAccess(venueIdOrSlug, "guests.write");

  const record = {
    ...mutableFields(input),
    organization_id: organizationId,
    created_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from("guest_profiles")
    .insert([record])
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function updateGuestAction(venueIdOrSlug: string, guestId: string, input: any) {
  const { supabase, organizationId } = await verifyVenueAccess(venueIdOrSlug, "guests.write");

  const { data, error } = await supabase
    .from("guest_profiles")
    .update(mutableFields(input))
    .eq("id", guestId)
    .eq("organization_id", organizationId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function deleteGuestAction(venueIdOrSlug: string, guestId: string) {
  const { supabase, organizationId } = await verifyVenueAccess(venueIdOrSlug, "guests.write");

  const { error } = await supabase
    .from("guest_profiles")
    .delete()
    .eq("id", guestId)
    .eq("organization_id", organizationId);

  if (error) throw new Error(error.message);
  return { success: true };
}

// ── FLOOR PLAN VERSIONS ACTIONS ──
export async function listFloorVersionsAction(venueIdOrSlug: string) {
  try {
    const { supabase, venueId, organizationId } = await verifyVenueAccess(venueIdOrSlug, "floor.read");
    const { data, error } = await supabase
      .from("floor_plan_versions")
      .select("*")
      .eq("organization_id", organizationId)
      .eq("venue_id", venueId)
      .order("version_number", { ascending: false });

    if (error) {
      if (error.code === "42P01") return [];
      throw error;
    }
    return data || [];
  } catch (err: any) {
    if (err?.code === "42P01") return [];
    console.error("Failed to list floor plan versions:", err.message);
    return [];
  }
}



