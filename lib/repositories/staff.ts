import type { WorkforceStaffMember, VenueKey } from "@/lib/types";

// ============================================================
// StaffRepository — REAL database-backed staff management.
//
// Sources of truth:
//   - staff_profiles          (canonical employment records)
//   - profiles                (identity: full_name, email, phone)
//   - staff_venue_assignments (venue scoping)
//   - departments / roles     (lookup catalogs)
//
// This module intentionally NO LONGER imports getWorkforceStaff()
// or any demo generator. Any displayed staff member is a real row.
// ============================================================

export interface StaffCreateInput {
  name: string;
  email: string;
  phone: string;
  department: string;
  role: string;
  employmentType: WorkforceStaffMember["employmentType"];
  hireDate: string;
}

export interface StaffUpdateInput extends Partial<StaffCreateInput> {
  status?: WorkforceStaffMember["status"];
  assignedZone?: string | null;
}

interface StaffRow {
  id: string;
  organization_id: string;
  profile_id: string | null;
  employee_code: string | null;
  department: string | null;
  job_title: string | null;
  employment_status: string | null;
  documents: unknown;
  performance_score?: number | null;
  created_at?: string;
  profiles?: any;
}

const EMPLOYMENT_STATUS_TO_SHIFT_STATUS: Record<string, WorkforceStaffMember["status"]> = {
  active: "confirmed",
  inactive: "absent",
  on_leave: "scheduled",
  suspended: "absent",
  terminated: "absent",
};

async function resolveClient(supabase?: any): Promise<any> {
  if (supabase) return supabase;
  const mod = await import("@/lib/supabase/client");
  return (mod as any).supabase;
}

/** Resolve venue → { venueId, organizationId }. group returns null scope. */
async function resolveVenueContext(supabase: any, venue: VenueKey) {
  if (venue === "group") return { venueId: null as string | null, organizationId: null as string | null };
  const { data } = await supabase
    .from("venues")
    .select("id, organization_id")
    .eq("slug", venue)
    .maybeSingle();
  if (!data) throw new Error(`Venue "${venue}" not found`);
  return { venueId: data.id as string, organizationId: data.organization_id as string };
}
function mapRowToMember(row: StaffRow, venue: VenueKey): WorkforceStaffMember {
  const sp = row.profiles as any;
  const profileFullName = Array.isArray(sp) ? sp[0]?.full_name : sp?.full_name;
  const profileEmail = Array.isArray(sp) ? sp[0]?.email : sp?.email;
  const profilePhone = Array.isArray(sp) ? sp[0]?.phone : sp?.phone;

  let documents: Record<string, unknown> = {};
  try {
    if (Array.isArray(row.documents)) {
      for (const d of row.documents) if (d && typeof d === "object" && !Array.isArray(d)) documents = { ...documents, ...d };
    } else if (row.documents && typeof row.documents === "object") {
      documents = row.documents as Record<string, unknown>;
    }
  } catch {
    documents = {};
  }

  const displayName = (profileFullName as string) || (documents.name as string) || (row.job_title as string) || "Staff";
  const email = (profileEmail as string) || (documents.email as string) || "";
  const phone = (profilePhone as string) || (documents.phone as string) || "";

  return {
    id: row.id,
    name: displayName,
    email,
    phone,
    venue,
    department: (row.department as string) || "unassigned",
    role: (row.job_title as string) || "Staff",
    employmentType: (documents.employment_type as WorkforceStaffMember["employmentType"]) || "full_time",
    employeeCode: (row.employee_code as string) || `SP-${row.id.slice(0, 6).toUpperCase()}`,
    hireDate: (documents.hire_date as string) || "",
    status: EMPLOYMENT_STATUS_TO_SHIFT_STATUS[(row.employment_status as string) || "active"] || "scheduled",
    shiftStart: (documents.shift_start as string) || "22:00",
    shiftEnd: (documents.shift_end as string) || "04:00",
    checkInTime: null,
    assignedZone: null,
    manager: (documents.manager as string) || "",
  };
}

const STAFF_SELECT =
  "id, organization_id, profile_id, employee_code, department, job_title, employment_status, documents, " +
  "profiles:profile_id (full_name, email, phone)";

export class StaffRepository {
  /** List staff for a venue, scoped by the venue's organization. */
  static async list(venue: VenueKey, supabase?: any): Promise<WorkforceStaffMember[]> {
    const client = await resolveClient(supabase);

    if (venue === "group") {
      const { data, error } = await client
        .from("staff_profiles")
        .select(STAFF_SELECT)
        .order("employee_code", { ascending: true });
      if (error) throw error;
      return (data || []).map((row: StaffRow) => mapRowToMember(row, venue));
    }

    const ctx = await resolveVenueContext(client, venue);

    // Prefer venue-scoped assignment rows when present.
    const { data: assignments } = await client
      .from("staff_venue_assignments")
      .select("staff_id")
      .eq("venue_id", ctx.venueId);

    if (assignments && assignments.length > 0) {
      const ids = assignments.map((a: any) => a.staff_id);
      const { data, error } = await client
        .from("staff_profiles")
        .select(STAFF_SELECT)
        .in("id", ids);
      if (error) throw error;
      return (data || []).map((row: StaffRow) => mapRowToMember(row, venue));
    }

    // Otherwise fall back to org-scoped staff records.
    const { data, error } = await client
      .from("staff_profiles")
      .select(STAFF_SELECT)
      .eq("organization_id", ctx.organizationId)
      .order("employee_code", { ascending: true });
    if (error) throw error;
    return (data || []).map((row: StaffRow) => mapRowToMember(row, venue));
  }

  static async getById(id: string, venue: VenueKey, supabase?: any): Promise<WorkforceStaffMember | null> {
    const client = await resolveClient(supabase);
    const { data, error } = await client
      .from("staff_profiles")
      .select(STAFF_SELECT)
      .eq("id", id)
      .maybeSingle();
    if (error) throw error;
    return data ? mapRowToMember(data as StaffRow, venue) : null;
  }

  /**
   * Create a staff member as a real staff_profiles row.
   * If an existing auth profile matches the email, it is linked;
   * otherwise the persona record is stored in the documents JSONB.
   */
  static async create(input: StaffCreateInput, venue: VenueKey, supabase?: any): Promise<WorkforceStaffMember> {
    const client = await resolveClient(supabase);
    const ctx = await resolveVenueContext(client, venue);

    // Duplicate guard (same name + email).
    if (input.email.trim()) {
      const existing = await this.list(venue, client);
      const dup = existing.find(
        (s) =>
          s.email.toLowerCase() === input.email.trim().toLowerCase() &&
          s.name.toLowerCase() === input.name.trim().toLowerCase()
      );
      if (dup) throw new Error(`Staff member "${dup.name}" already exists with this email`);
    }

    // Link to an existing auth profile when one matches.
    let profileId: string | null = null;
    if (input.email.trim()) {
      const { data: profile } = await client
        .from("profiles")
        .select("id")
        .eq("email", input.email.trim().toLowerCase())
        .maybeSingle();
      profileId = profile?.id || null;
    }

    const employeeCode = `EMP${venue.toUpperCase()}${Date.now().toString().slice(-6)}`;

    const row = {
      organization_id: ctx.organizationId,
      profile_id: profileId,
      employee_code: employeeCode,
      department: input.department || "unassigned",
      job_title: input.role || "Staff",
      employment_status: "active",
      documents: {
        name: input.name,
        email: input.email,
        phone: input.phone,
        employment_type: input.employmentType,
        hire_date: input.hireDate,
      },
    };

    const { data, error } = await client.from("staff_profiles").insert(row).select().single();
    if (error) throw new Error(`Failed to create staff member: ${error.message}`);

    return mapRowToMember(data as StaffRow, venue);
  }

  static async update(
    id: string,
    input: StaffUpdateInput,
    venue: VenueKey,
    supabase?: any
  ): Promise<WorkforceStaffMember> {
    const client = await resolveClient(supabase);

    const patch: Record<string, unknown> = {};
    if (input.department !== undefined) patch.department = input.department;
    if (input.role !== undefined) patch.job_title = input.role;

    if (input.status !== undefined) {
      const statusMap: Record<string, string> = {
        scheduled: "active",
        confirmed: "active",
        checked_in: "active",
        on_floor: "active",
        on_break: "active",
        late: "active",
        absent: "inactive",
      };
      patch.employment_status = statusMap[input.status] || "active";
    }

    // Store persona updates in documents when no auth profile is linked.
    if (
      input.name !== undefined ||
      input.email !== undefined ||
      input.phone !== undefined ||
      input.employmentType !== undefined ||
      input.hireDate !== undefined
    ) {
      const { data: existing } = await client.from("staff_profiles").select("documents").eq("id", id).maybeSingle();
      let documents: Record<string, unknown> = {};
      try {
        if (existing?.documents && typeof existing.documents === "object") {
          documents = { ...(existing.documents as Record<string, unknown>) };
        }
      } catch {
        documents = {};
      }
      if (input.name !== undefined) documents.name = input.name;
      if (input.email !== undefined) documents.email = input.email;
      if (input.phone !== undefined) documents.phone = input.phone;
      if (input.employmentType !== undefined) documents.employment_type = input.employmentType;
      if (input.hireDate !== undefined) documents.hire_date = input.hireDate;
      patch.documents = documents;
    }

    const { data, error } = await client.from("staff_profiles").update(patch).eq("id", id).select().single();
    if (error) throw new Error(`Failed to update staff member: ${error.message}`);
    return mapRowToMember(data as StaffRow, venue);
  }

  static async delete(id: string, venue: VenueKey, supabase?: any): Promise<void> {
    const client = await resolveClient(supabase);
    const { error } = await client.from("staff_profiles").delete().eq("id", id);
    if (error) throw new Error(`Failed to delete staff member: ${error.message}`);
  }

  static async search(query: string, venue: VenueKey, supabase?: any): Promise<WorkforceStaffMember[]> {
    const staff = await this.list(venue, supabase);
    const lower = query.toLowerCase();
    return staff.filter(
      (s) =>
        s.name.toLowerCase().includes(lower) ||
        s.email.toLowerCase().includes(lower) ||
        s.phone.includes(query) ||
        s.employeeCode.toLowerCase().includes(lower)
    );
  }

  static async listByDepartment(department: string, venue: VenueKey, supabase?: any): Promise<WorkforceStaffMember[]> {
    const staff = await this.list(venue, supabase);
    return staff.filter((s) => s.department === department);
  }

  static async listByRole(role: string, venue: VenueKey, supabase?: any): Promise<WorkforceStaffMember[]> {
    const staff = await this.list(venue, supabase);
    return staff.filter((s) => s.role === role);
  }

  static async getStaffStats(venue: VenueKey, supabase?: any) {
    const staff = await this.list(venue, supabase);
    return {
      total: staff.length,
      checkedIn: staff.filter((s) => s.status !== "absent" && s.status !== "late").length,
      onFloor: staff.filter((s) => s.status === "on_floor" || s.status === "checked_in").length,
      late: staff.filter((s) => s.status === "late").length,
      absent: staff.filter((s) => s.status === "absent").length,
      onBreak: staff.filter((s) => s.status === "on_break").length,
    };
  }
}