import { describe, it, expect } from "vitest";
import { IncidentsRepository } from "@/lib/repositories/incidents";

/** Minimal supabase mock covering the incident list flow. */
function makeIncidentSupabase(overrides: {
  incidents?: any[];
  incidentError?: any;
  profiles?: any[];
  profilesError?: any;
}) {
  const state: Record<string, any> = {};

  const finalize = (table: string) => {
    if (table === "incidents") {
      return Promise.resolve({ data: overrides.incidents ?? [], error: overrides.incidentError ?? null });
    }
    if (table === "profiles") {
      return Promise.resolve({ data: overrides.profiles ?? [], error: overrides.profilesError ?? null });
    }
    return Promise.resolve({ data: [], error: null });
  };

  return {
    from: (table: string) => {
      // A thenable that also supports supabase chain methods.
      const thenable = (): any => {
        const p: any = finalize(table);
        p.select = () => thenable();
        p.eq = () => thenable();
        p.in = () => thenable();
        p.order = () => thenable();
        p.limit = () => thenable();
        p.maybeSingle = () => thenable();
        p.single = () => thenable();
        return p;
      };
      state[table] = state[table] || {};
      return thenable();
    },
  };
}

describe("IncidentsRepository (RLS + anon grant safe)", () => {
  it("returns incidents without requiring an embedded profiles join", async () => {
    const supabase = makeIncidentSupabase({ incidents: [] });
    const result = await IncidentsRepository.list(supabase as any, { organizationId: "org-1", venueId: "venue-1" });
    expect(result).toEqual([]);
  });

  it("returns incidents even when profile enrichment is denied", async () => {
    const supabase = makeIncidentSupabase({
      incidents: [{ id: "i1", organization_id: "org-1", reported_by: "u1", category: "conflict", severity: "low", location: "Bar", description: "x", status: "open" }],
      profilesError: { message: "permission denied for table profiles" },
    });
    const result = await IncidentsRepository.list(supabase as any, { organizationId: "org-1" });
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("i1");
  });

  it("enriches reporter names when profiles are readable", async () => {
    const supabase = makeIncidentSupabase({
      incidents: [{ id: "i1", organization_id: "org-1", reported_by: "u1", category: "conflict", severity: "low", location: "Bar", description: "x", status: "open" }],
      profiles: [{ id: "u1", full_name: "Dino", email: "dino@oraclubdubai.com" }],
    });
    const result = await IncidentsRepository.list(supabase as any, { organizationId: "org-1" });
    expect(result[0].profiles.full_name).toBe("Dino");
  });
});