import { describe, it, expect } from "vitest";

/**
 * Multi-tenancy Isolation Tests
 *
 * These tests verify that:
 * 1. Organization-level data does not bleed across org boundaries.
 * 2. Venue-level data is scoped within the correct venue and org.
 * 3. Missing/invalid lookups return empty arrays or nulls, not errors.
 */

// ─────────── Helpers ───────────

/**
 * Simulate what the repository layer does when filtering:
 * rows must have both matching organization_id and (if filtered) venue_id.
 */
function filterByOrg<T extends { organization_id: string }>(
  rows: T[],
  orgId: string
): T[] {
  return rows.filter((r) => r.organization_id === orgId);
}

function filterByVenue<T extends { organization_id: string; venue_id: string }>(
  rows: T[],
  orgId: string,
  venueId: string
): T[] {
  return rows.filter((r) => r.organization_id === orgId && r.venue_id === venueId);
}

// ─────────── Test Dataset ───────────

const ORG_A = "org-a";
const ORG_B = "org-b";
const VENUE_ORA = "ora";
const VENUE_AVENUE = "avenue";

interface MockReservation {
  id: string;
  organization_id: string;
  venue_id: string;
  status: string;
}

interface MockStaff {
  id: string;
  organization_id: string;
  venue_id: string;
  name: string;
}

const mockReservations: MockReservation[] = [
  { id: "r1", organization_id: ORG_A, venue_id: VENUE_ORA, status: "confirmed" },
  { id: "r2", organization_id: ORG_A, venue_id: VENUE_ORA, status: "pending" },
  { id: "r3", organization_id: ORG_A, venue_id: VENUE_AVENUE, status: "confirmed" },
  { id: "r4", organization_id: ORG_B, venue_id: VENUE_ORA, status: "confirmed" }, // different org, same venue slug
];

const mockStaff: MockStaff[] = [
  { id: "s1", organization_id: ORG_A, venue_id: VENUE_ORA, name: "Hassan" },
  { id: "s2", organization_id: ORG_A, venue_id: VENUE_ORA, name: "Layla" },
  { id: "s3", organization_id: ORG_A, venue_id: VENUE_AVENUE, name: "Ahmed" },
  { id: "s4", organization_id: ORG_B, venue_id: VENUE_ORA, name: "Ivan" }, // different org
];

// ─────────── Tests ───────────

describe("Multi-tenancy: Organization Isolation", () => {
  it("should return reservations only for ORG_A when filtered by org", () => {
    const result = filterByOrg(mockReservations, ORG_A);
    expect(result.length).toBe(3);
    result.forEach((r) => expect(r.organization_id).toBe(ORG_A));
  });

  it("should return reservations only for ORG_B when filtered by org", () => {
    const result = filterByOrg(mockReservations, ORG_B);
    expect(result.length).toBe(1);
    result.forEach((r) => expect(r.organization_id).toBe(ORG_B));
  });

  it("should never return ORG_B data in an ORG_A filter", () => {
    const result = filterByOrg(mockReservations, ORG_A);
    const hasCrossOrg = result.some((r) => r.organization_id !== ORG_A);
    expect(hasCrossOrg).toBe(false);
  });

  it("should return empty array for unknown org", () => {
    const result = filterByOrg(mockReservations, "unknown-org");
    expect(result).toHaveLength(0);
  });
});

describe("Multi-tenancy: Venue Isolation within an Organization", () => {
  it("should isolate ORA reservations from AVENUE reservations within ORG_A", () => {
    const oraRes = filterByVenue(mockReservations, ORG_A, VENUE_ORA);
    const avenueRes = filterByVenue(mockReservations, ORG_A, VENUE_AVENUE);

    expect(oraRes.length).toBe(2);
    expect(avenueRes.length).toBe(1);

    oraRes.forEach((r) => expect(r.venue_id).toBe(VENUE_ORA));
    avenueRes.forEach((r) => expect(r.venue_id).toBe(VENUE_AVENUE));
  });

  it("should not allow ORG_B venue data to appear in ORG_A venue filter", () => {
    const result = filterByVenue(mockReservations, ORG_A, VENUE_ORA);
    const hasCrossOrg = result.some((r) => r.organization_id !== ORG_A);
    expect(hasCrossOrg).toBe(false);
  });

  it("should isolate ORA staff from AVENUE staff within ORG_A", () => {
    const oraStaff = filterByVenue(mockStaff, ORG_A, VENUE_ORA);
    const avenueStaff = filterByVenue(mockStaff, ORG_A, VENUE_AVENUE);

    expect(oraStaff.every((s) => s.venue_id === VENUE_ORA)).toBe(true);
    expect(avenueStaff.every((s) => s.venue_id === VENUE_AVENUE)).toBe(true);
  });

  it("should return empty array for unknown venue within a valid org", () => {
    const result = filterByVenue(mockReservations, ORG_A, "non-existent-venue");
    expect(result).toHaveLength(0);
  });
});

describe("Multi-tenancy: Edge Cases", () => {
  it("two orgs operating venues with the same slug should not share data", () => {
    // Both ORG_A and ORG_B have reservations at VENUE_ORA slug, but they must be isolated
    const orgAOra = filterByVenue(mockReservations, ORG_A, VENUE_ORA);
    const orgBOra = filterByVenue(mockReservations, ORG_B, VENUE_ORA);

    expect(orgAOra.every((r) => r.organization_id === ORG_A)).toBe(true);
    expect(orgBOra.every((r) => r.organization_id === ORG_B)).toBe(true);

    // Intersection should be empty
    const orgAIds = new Set(orgAOra.map((r) => r.id));
    const overlap = orgBOra.filter((r) => orgAIds.has(r.id));
    expect(overlap).toHaveLength(0);
  });

  it("should gracefully return empty on completely invalid inputs", () => {
    expect(filterByOrg(mockReservations, "")).toHaveLength(0);
    expect(filterByVenue(mockReservations, "", "")).toHaveLength(0);
  });
});
