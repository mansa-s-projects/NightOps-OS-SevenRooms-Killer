import { createClient } from "@/lib/supabase/server";

/**
 * Workforce Command Repositories
 * Server-side data access for staff, shifts, attendance, departments
 * Includes permission checks via RLS policies
 */

// ============ STAFF PROFILES ============

export async function getStaffByVenue(venueId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("staff_profiles")
    .select(
      `
      id,
      employee_code,
      full_name,
      email,
      phone,
      employment_type,
      departments(id, name, type),
      staff_role_assignments(role_id, is_primary)
    `
    )
    .eq("organization_id", venueId)
    .order("full_name");

  if (error) throw error;
  return data || [];
}

export async function getStaffById(staffId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("staff_profiles")
    .select(
      `
      *,
      departments(id, name, type),
      staff_role_assignments(
        id,
        role_id,
        is_primary,
        staff_roles(id, name, code, level)
      ),
      staff_venue_assignments(venue_id),
      staff_skills(*),
      staff_certifications(*),
      staff_documents(*),
      staff_availability(*)
    `
    )
    .eq("id", staffId)
    .single();

  if (error) throw error;
  return data;
}

export async function createStaffProfile(
  organizationId: string,
  data: {
    profile_id?: string;
    full_name: string;
    email?: string;
    phone?: string;
    employment_type: "full_time" | "part_time" | "temporary" | "contractor" | "freelancer" | "performer" | "promoter";
    employee_code?: string;
    department_id?: string;
  }
) {
  const supabase = await createClient();
  const { data: staff, error } = await supabase
    .from("staff_profiles")
    .insert([
      {
        organization_id: organizationId,
        ...data,
      },
    ])
    .select()
    .single();

  if (error) throw error;
  return staff;
}

export async function updateStaffProfile(staffId: string, updates: Record<string, unknown>) {
  const supabase = await createClient();
  const { data, error } = await supabase.from("staff_profiles").update(updates).eq("id", staffId).select().single();

  if (error) throw error;
  return data;
}

// ============ SHIFTS ============

export async function getShiftsByVenueAndDate(venueId: string, date: string) {
  const supabase = await createClient();
  const startOfDay = new Date(date + "T00:00:00Z").toISOString();
  const endOfDay = new Date(date + "T23:59:59Z").toISOString();

  const { data, error } = await supabase
    .from("shifts")
    .select(
      `
      id,
      staff_id,
      staff_profiles(full_name, email),
      starts_at,
      ends_at,
      section,
      status,
      departments(id, name),
      attendance(id, checked_in_at, checked_out_at, late_minutes)
    `
    )
    .eq("venue_id", venueId)
    .gte("starts_at", startOfDay)
    .lte("starts_at", endOfDay)
    .order("starts_at");

  if (error) throw error;
  return data || [];
}

export async function createShift(
  organizationId: string,
  venueId: string,
  staffId: string,
  data: {
    starts_at: string;
    ends_at: string;
    department_id?: string;
    section?: string;
    night_session_id?: string;
  }
) {
  const supabase = await createClient();
  const { data: shift, error } = await supabase
    .from("shifts")
    .insert([
      {
        organization_id: organizationId,
        venue_id: venueId,
        staff_id: staffId,
        status: "scheduled",
        ...data,
      },
    ])
    .select()
    .single();

  if (error) throw error;
  return shift;
}

export async function updateShift(shiftId: string, updates: Record<string, unknown>) {
  const supabase = await createClient();
  const { data, error } = await supabase.from("shifts").update(updates).eq("id", shiftId).select().single();

  if (error) throw error;
  return data;
}

export async function deleteShift(shiftId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("shifts").delete().eq("id", shiftId);

  if (error) throw error;
  return true;
}

// ============ ATTENDANCE ============

export async function getAttendanceByShift(shiftId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.from("attendance").select("*").eq("shift_id", shiftId).single();

  if (error && error.code !== "PGRST116") throw error; // 404 is ok
  return data || null;
}

export async function clockIn(
  shiftId: string,
  method: "manager" | "pin" | "qr" | "geofence",
  evidence?: Record<string, unknown>
) {
  const supabase = await createClient();
  const checkedInAt = new Date().toISOString();

  // First try to update existing attendance record
  const { data: existing } = await supabase
    .from("attendance")
    .select("id")
    .eq("shift_id", shiftId)
    .single();

  if (existing) {
    const { data, error } = await supabase
      .from("attendance")
      .update({ checked_in_at: checkedInAt, method, evidence })
      .eq("shift_id", shiftId)
      .select()
      .single();

    if (error) throw error;
    return data;
  } else {
    // Create new attendance record
    const { data, error } = await supabase
      .from("attendance")
      .insert([
        {
          shift_id: shiftId,
          checked_in_at: checkedInAt,
          method,
          evidence,
        },
      ])
      .select()
      .single();

    if (error) throw error;
    return data;
  }
}

export async function clockOut(shiftId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("attendance")
    .update({ checked_out_at: new Date().toISOString() })
    .eq("shift_id", shiftId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function recordAttendanceCorrection(
  attendanceId: string,
  organizationId: string,
  beforeData: Record<string, unknown>,
  afterData: Record<string, unknown>,
  reason: string,
  userId: string
) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("attendance_corrections")
    .insert([
      {
        attendance_id: attendanceId,
        organization_id: organizationId,
        corrected_at: new Date().toISOString(),
        before_data: beforeData,
        after_data: afterData,
        reason,
        created_by: userId,
      },
    ])
    .select()
    .single();

  if (error) throw error;

  // Apply the correction to attendance record
  await supabase.from("attendance").update(afterData).eq("id", attendanceId);

  return data;
}

// ============ DEPARTMENTS ============

export async function getDepartmentsByOrganization(organizationId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("departments")
    .select(
      `
      id,
      type,
      name,
      description,
      display_name,
      manager_id,
      staff_profiles!department_id(id, full_name)
    `
    )
    .eq("organization_id", organizationId)
    .order("name");

  if (error) throw error;
  return data || [];
}

// ============ LIVE DEPLOYMENT ============

export async function getLiveDeploymentsByVenue(venueId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("staff_deployments")
    .select(
      `
      id,
      staff_id,
      staff_profiles(id, full_name),
      zone_id,
      venue_zones(id, name, zone_type, position),
      status,
      assigned_at
    `
    )
    .eq("venue_id", venueId);

  if (error) throw error;
  return data || [];
}

export async function assignStaffToZone(
  organizationId: string,
  venueId: string,
  staffId: string,
  zoneId: string,
  userId: string
) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("staff_deployments")
    .insert([
      {
        organization_id: organizationId,
        venue_id: venueId,
        staff_id: staffId,
        zone_id: zoneId,
        assigned_by: userId,
      },
    ])
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateDeploymentStatus(deploymentId: string, status: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("staff_deployments")
    .update({ status })
    .eq("id", deploymentId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

// ============ VENUE ZONES ============

export async function getVenueZones(venueId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("venue_zones")
    .select("*")
    .eq("venue_id", venueId)
    .order("name");

  if (error) throw error;
  return data || [];
}

// ============ STAFF AVAILABILITY ============

export async function getStaffAvailability(staffId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("staff_availability")
    .select("*")
    .eq("staff_id", staffId)
    .order("day_of_week");

  if (error) throw error;
  return data || [];
}

// ============ TIME OFF ============

export async function getTimeOffRequestsByVenue(venueId: string, organizationId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("staff_time_off")
    .select(
      `
      id,
      staff_id,
      staff_profiles(id, full_name),
      starts_at,
      ends_at,
      reason,
      status,
      requested_at
    `
    )
    .eq("organization_id", organizationId)
    .order("starts_at");

  if (error) throw error;
  return data || [];
}

export async function requestTimeOff(
  organizationId: string,
  staffId: string,
  startsAt: string,
  endsAt: string,
  reason: string | null,
  userId: string
) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("staff_time_off")
    .insert([
      {
        organization_id: organizationId,
        staff_id: staffId,
        starts_at: startsAt,
        ends_at: endsAt,
        reason,
        status: "pending",
        requested_at: new Date().toISOString(),
        requested_by: userId,
      },
    ])
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function approveTimeOff(timeOffId: string, userId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("staff_time_off")
    .update({
      status: "approved",
      approved_by: userId,
      approved_at: new Date().toISOString(),
    })
    .eq("id", timeOffId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

// ============ TASKS ============

export async function getTasksByVenue(venueId: string, includeCompleted = false) {
  const supabase = await createClient();
  let query = supabase
    .from("staff_tasks")
    .select(
      `
      id,
      title,
      description,
      assigned_to,
      staff_profiles(id, full_name),
      department_id,
      priority,
      due_at,
      status,
      completed_at,
      task_evidence(*)
    `
    )
    .eq("venue_id", venueId);

  if (!includeCompleted) {
    query = query.in("status", ["pending", "in_progress", "escalated"]);
  }

  const { data, error } = await query.order("due_at");

  if (error) throw error;
  return data || [];
}

export async function completeTask(taskId: string, userId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("staff_tasks")
    .update({
      status: "completed",
      completed_at: new Date().toISOString(),
    })
    .eq("id", taskId)
    .select()
    .single();

  if (error) throw error;
  return data;
}
