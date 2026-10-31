import { describe, it, expect } from "vitest";
import { StaffRepository } from "@/lib/repositories/staff";

function handlerFor(table: string, scenario: Record<string, any>) {
  switch (table) {
    case "venues":
      return {
        select: () => ({ eq: () => ({ maybeSingle: () => Promise.resolve({ data: scenario.venues ?? null, error: scenario.venues ? null : { message: "Venue not found" } }) }) }),
      };
    case "staff_profiles":
      return {
        select: () => ({
          order: () => Promise.resolve({ data: scenario.staff ?? [], error: null }),
          eq: () => ({ order: () => Promise.resolve({ data: scenario.staff ?? [], error: null }) }),
          in: () => Promise.resolve({ data: scenario.staff ?? [], error: null }),
          maybeSingle: () => Promise.resolve({ data: scenario.staff?.[0] ?? null, error: null }),
          single: () => Promise.resolve({ data: scenario.staff?.[0] ?? null, error: null }),
        }),
        insert: () => ({ select: () => ({ single: () => Promise.resolve({ data: scenario.insertResult ?? { id: "new-staff-id" }, error: scenario.insertError ?? null }) }) }),
        update: () => ({ eq: () => ({ select: () => ({ single: () => Promise.resolve({ data: scenario.updateResult ?? { id: "updated" }, error: null }) }) }) }),
        delete: () => ({ eq: () => Promise.resolve({ data: null, error: scenario.deleteResult ?? null }) }),
      };
    case "staff_venue_assignments":
      return { select: () => ({ eq: () => Promise.resolve({ data: scenario.assignments ?? [], error: null }) }) };
    case "profiles":
      return { select: () => ({ eq: () => ({ maybeSingle: () => Promise.resolve({ data: scenario.profiles ?? null, error: null }) }) }) };
    default:
      return { select: () => ({ order: () => Promise.resolve({ data: [], error: null }) }) };
  }
}

const makeSupabase = (scenario: Record<string, any>) => ({
  from: (table: string) => handlerFor(table, scenario),
});

describe("StaffRepository (DB-backed — no demo data)", () => {
  it("list() resolves venue org and returns real staff rows mapped to members", async () => {
    const supabase = makeSupabase({
      venues: { id: "venue-ora", organization_id: "org-1" },
      staff: [
        {
          id: "s1",
          organization_id: "org-1",
          profile_id: "p1",
          employee_code: "EMP-001",
          department: "service",
          job_title: "Waiter",
          employment_status: "active",
          documents: [],
          profiles: { full_name: "Sam", email: "sam@nightops.ae", phone: "+971" },
        },
      ],
    });

    const members = await StaffRepository.list("ora", supabase as any);
    expect(members).toHaveLength(1);
    expect(members[0].name).toBe("Sam");
    expect(members[0].employeeCode).toBe("EMP-001");
    expect(members[0].status).toBe("confirmed");
  });

  it("list() throws for an unknown venue instead of fabricating records", async () => {
    const supabase = makeSupabase({ venues: null });
    await expect(StaffRepository.list("ora", supabase as any)).rejects.toThrow("not found");
  });

  it("create() persists a real staff_profiles row", async () => {
    const supabase = makeSupabase({
      venues: { id: "venue-ora", organization_id: "org-1" },
      staff: [],
      profiles: { id: "p-1" },
      insertResult: {
        id: "s-new",
        organization_id: "org-1",
        profile_id: "p-1",
        employee_code: "EMPORA123456",
        department: "security",
        job_title: "Security",
        employment_status: "active",
        documents: { name: "Jane Doe", email: "jane@nightops.ae" },
        profiles: null,
      },
    });

    const created = await StaffRepository.create(
      { name: "Jane Doe", email: "jane@nightops.ae", phone: "+971 50", department: "security", role: "Security", employmentType: "full_time", hireDate: "2026-01-01" },
      "ora",
      supabase as any
    );
    expect(created.id).toBe("s-new");
    expect(created.employeeCode).toMatch(/^EMP/);
  });

  it("create() rejects duplicate name + email", async () => {
    const supabase = makeSupabase({
      venues: { id: "venue-ora", organization_id: "org-1" },
      staff: [
        { id: "s1", organization_id: "org-1", profile_id: null, employee_code: "E1", department: "x", job_title: "x", employment_status: "active", documents: { name: "Duplicate Name", email: "dup@nightops.ae" }, profiles: null },
      ],
    });

    await expect(
      StaffRepository.create(
        { name: "Duplicate Name", email: "dup@nightops.ae", phone: "", department: "x", role: "x", employmentType: "full_time", hireDate: "" },
        "ora",
        supabase as any
      )
    ).rejects.toThrow("already exists");
  });
});