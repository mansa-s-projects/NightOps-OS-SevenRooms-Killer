export type VenueKey = "group" | "ora" | "avenue" | "tape";
export type Venue = { name: string; short: string; accent: string; location: string };

// Re-export shared workforce model so consumers can import from "@/lib/types".
export type { WorkforceStaffMember } from "./demo-data";

/**
 * Live night-session summary shown in command dashboards.
 * Matches the shape of entries in `demo-data.ts` `nights`.
 */
export interface NightData {
  event: string;
  date: string;
  occupancy: number;
  guests: number;
  revenue: number;
  target: number;
  tablesActive: number;
  tablesTotal: number;
  tablesPending: number;
  staffPresent: number;
  staffTotal: number;
  staffLate: number;
  staffAbsent: number;
}
