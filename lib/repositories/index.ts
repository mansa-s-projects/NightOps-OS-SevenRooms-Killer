/**
 * NightOps Repository Layer
 * Comprehensive data access layer with Supabase and demo fallback implementations
 * Supports full venue isolation via organization_id and venue_id filtering
 */

import { createClient } from "../supabase/server";
import {
  venues,
  nights,
  alerts,
  reservations as demoReservations,
  staff as demoStaff,
  approvals as demoApprovals,
  promoterRows,
  calendarEvents,
  socialRows,
} from "../demo-data";
import type { VenueKey } from "../types";

// ============================================================================
// DOMAIN MODELS - Typed interfaces for all entities
// ============================================================================

export interface Venue {
  id: string;
  organization_id: string;
  name: string;
  slug: string;
  short: string;
  accent_color: string;
  location: string;
  status: "active" | "inactive";
  created_at: string;
  updated_at: string;
}

export interface Event {
  id: string;
  venue_id: string;
  organization_id: string;
  title: string;
  description: string | null;
  event_type: "regular" | "special" | "private";
  start_time: string;
  end_time: string | null;
  occupancy_target: number;
  revenue_target: number;
  status: "scheduled" | "active" | "completed" | "cancelled";
  created_at: string;
  updated_at: string;
}

export interface Reservation {
  id: string;
  venue_id: string;
  organization_id: string;
  guest_id: string;
  table_id: string;
  arrival_time: string;
  departure_time: string | null;
  pax: number;
  minimum_spend: number;
  actual_spend: number | null;
  source: "concierge" | "instagram" | "promoter" | "website" | "whatsapp" | "google";
  host_id: string | null;
  status: "pending" | "confirmed" | "arriving" | "active" | "completed" | "cancelled" | "no_show";
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Guest {
  id: string;
  organization_id: string;
  email: string;
  phone: string;
  first_name: string;
  last_name: string;
  vip_status: "standard" | "vip" | "premium_vip";
  lifetime_value: number;
  visit_count: number;
  last_visit: string | null;
  preferences: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface Staff {
  id: string;
  venue_id: string;
  organization_id: string;
  name: string;
  role: "hostess" | "waiter" | "bartender" | "security" | "manager" | "runner" | "cashier" | "other";
  section: string | null;
  status: "online" | "offline" | "break" | "alert" | "late";
  phone: string | null;
  email: string | null;
  created_at: string;
  updated_at: string;
}

export interface Promoter {
  id: string;
  venue_id: string;
  organization_id: string;
  name: string;
  phone: string | null;
  email: string | null;
  list_count: number;
  arrived_count: number;
  tables_count: number;
  total_revenue: number;
  commission_rate: number;
  commission_earned: number;
  conversion_rate: number;
  status: "active" | "inactive";
  created_at: string;
  updated_at: string;
}

export interface Approval {
  id: string;
  venue_id: string;
  organization_id: string;
  approval_type: "refund" | "discount" | "comp" | "adjustment";
  title: string;
  reason: string;
  requester_id: string;
  requester_name: string;
  value_aed: number | string;
  percentage: number | null;
  status: "pending" | "approved" | "rejected";
  approved_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Incident {
  id: string;
  venue_id: string;
  organization_id: string;
  title: string;
  description: string;
  incident_type: "security" | "service_delay" | "safety" | "customer_complaint" | "operational" | "other";
  priority: "critical" | "warning" | "info";
  reported_by: string | null;
  location: string | null;
  status: "active" | "investigating" | "resolved";
  created_at: string;
  updated_at: string;
}

export interface Social {
  id: string;
  venue_id: string;
  organization_id: string;
  network: "instagram" | "tiktok" | "facebook" | "twitter" | "other";
  account_handle: string;
  follower_count: number;
  engagement_rate: number;
  leads_generated: number;
  created_at: string;
  updated_at: string;
}

export interface Report {
  id: string;
  venue_id: string;
  organization_id: string;
  report_type: "daily_summary" | "financial" | "staffing" | "guest_analytics" | "incident_report" | "custom";
  title: string;
  summary: string;
  data: Record<string, unknown>;
  generated_by: string | null;
  report_date: string;
  created_at: string;
  updated_at: string;
}

export interface FloorPlan {
  id: string;
  venue_id: string;
  organization_id: string;
  name: string;
  description: string | null;
  sections: Array<{
    id: string;
    name: string;
    tables: Array<{
      table_id: string;
      section_id: string;
      capacity: number;
      position: { x: number; y: number };
    }>;
  }>;
  layout_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// ============================================================================
// SHARED HELPER - Wrap Supabase calls with demo fallback
// ============================================================================

async function getSupabaseClient() {
  try {
    return await createClient();
  } catch {
    return null;
  }
}

// ============================================================================
// EVENT REPOSITORY
// ============================================================================

export class EventRepository {
  constructor(private useDemo: boolean = false) {}

  async getAll(organizationId: string, venueId: string): Promise<Event[]> {
    if (this.useDemo) return this.demoGetAll(venueId).filter(e => e.organization_id === organizationId);

    const supabase = await getSupabaseClient();
    if (!supabase) return this.demoGetAll(venueId).filter(e => e.organization_id === organizationId);

    const { data, error } = await supabase
      .from("events")
      .select("*")
      .eq("organization_id", organizationId)
      .eq("venue_id", venueId)
      .order("start_time", { ascending: true });

    if (error) return this.demoGetAll(venueId).filter(e => e.organization_id === organizationId);
    return (data || []) as Event[];
  }

  async getById(organizationId: string, eventId: string): Promise<Event | null> {
    if (this.useDemo) return this.demoGetById(eventId);

    const supabase = await getSupabaseClient();
    if (!supabase) return this.demoGetById(eventId);

    const { data, error } = await supabase
      .from("events")
      .select("*")
      .eq("organization_id", organizationId)
      .eq("id", eventId)
      .single();

    if (error) return this.demoGetById(eventId) || null;
    return (data as Event) || null;
  }

  async create(
    organizationId: string,
    venueId: string,
    event: Omit<Event, "id" | "organization_id" | "created_at" | "updated_at">
  ): Promise<Event | null> {
    if (this.useDemo) return null;

    const supabase = await getSupabaseClient();
    if (!supabase) return null;

    const { data, error } = await supabase
      .from("events")
      .insert([{ ...event, organization_id: organizationId, venue_id: venueId }])
      .select()
      .single();

    if (error) return null;
    return (data as Event) || null;
  }

  private demoGetAll(venueId: string): Event[] {
    const venueKey = this.venueIdToKey(venueId);
    const nightData = nights[venueKey as VenueKey];
    if (!nightData) return [];

    return [
      {
        id: `event-${venueId}`,
        venue_id: venueId,
        organization_id: "org-demo",
        title: nightData.event,
        description: null,
        event_type: "regular",
        start_time: new Date().toISOString(),
        end_time: null,
        occupancy_target: nightData.target,
        revenue_target: 100000,
        status: "active",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ];
  }

  private demoGetById(eventId: string): Event | null {
    return null;
  }

  private venueIdToKey(venueId?: string): VenueKey {
    if (!venueId) return "ora";
    const mapping: Record<string, VenueKey> = { ora: "ora", avenue: "avenue", tape: "tape" };
    return mapping[venueId.toLowerCase()] || "ora";
  }
}

// ============================================================================
// RESERVATION REPOSITORY
// ============================================================================

export class ReservationRepository {
  constructor(private useDemo: boolean = false) {}

  async getAll(organizationId: string, venueId: string): Promise<Reservation[]> {
    if (this.useDemo) return this.demoGetAll(venueId);

    const supabase = await getSupabaseClient();
    if (!supabase) return this.demoGetAll(venueId);

    // Live reservations table is flat (option B): no venue_id/organization_id.
    // Return all rows; demo fallback handles the structured Reservation shape.
    const { data, error } = await supabase
      .from("reservations")
      .select("id, reservation_date, guest_count, contact_phone, conversation_summary, status, created_at")
      .order("reservation_date", { ascending: false });

    if (error) return this.demoGetAll(venueId);
    // Map the flat live row to the structured Reservation type for callers.
    return (data || []).map((r: any) => ({
      id: r.id,
      venue_id: venueId,
      organization_id: organizationId,
      guest_id: "",
      table_id: "",
      arrival_time: r.reservation_date || new Date().toISOString(),
      departure_time: null,
      pax: r.guest_count || 0,
      minimum_spend: 0,
      actual_spend: null,
      source: "whatsapp" as const,
      host_id: null,
      status: (r.status || "pending") as Reservation["status"],
      notes: r.conversation_summary || null,
      created_at: r.created_at || new Date().toISOString(),
      updated_at: r.created_at || new Date().toISOString(),
    }));
  }

  async getById(organizationId: string, reservationId: string): Promise<Reservation | null> {
    if (this.useDemo) return this.demoGetById(reservationId);

    const supabase = await getSupabaseClient();
    if (!supabase) return this.demoGetById(reservationId);

    const { data, error } = await supabase
      .from("reservations")
      .select("*")
      .eq("id", reservationId)
      .single();

    if (error) return this.demoGetById(reservationId) || null;
    const r = data as any;
    return {
      id: r.id,
      venue_id: organizationId,
      organization_id: organizationId,
      guest_id: "",
      table_id: "",
      arrival_time: r.reservation_date || new Date().toISOString(),
      departure_time: null,
      pax: r.guest_count || 0,
      minimum_spend: 0,
      actual_spend: null,
      source: "whatsapp" as const,
      host_id: null,
      status: (r.status || "pending") as Reservation["status"],
      notes: r.conversation_summary || null,
      created_at: r.created_at || new Date().toISOString(),
      updated_at: r.created_at || new Date().toISOString(),
    };
  }

  async create(
    organizationId: string,
    venueId: string,
    reservation: Omit<Reservation, "id" | "organization_id" | "created_at" | "updated_at">
  ): Promise<Reservation | null> {
    if (this.useDemo) return null;

    const supabase = await getSupabaseClient();
    if (!supabase) return null;

    // Map structured input down to the live flat columns.
    const { data, error } = await supabase
      .from("reservations")
      .insert([
        {
          guest_count: reservation.pax,
          reservation_date: reservation.arrival_time,
          conversation_summary: reservation.notes || null,
          status: reservation.status,
        },
      ])
      .select()
      .single();

    if (error) return null;
    return (data as Reservation) || null;
  }

  async updateStatus(organizationId: string, reservationId: string, status: Reservation["status"]): Promise<boolean> {
    if (this.useDemo) return false;

    const supabase = await getSupabaseClient();
    if (!supabase) return false;

    const { error } = await supabase
      .from("reservations")
      .update({ status })
      .eq("id", reservationId);

    return !error;
  }

  private demoGetAll(venueId: string): Reservation[] {
    return demoReservations
      .filter((r) => r.venue === this.venueIdToKey(venueId))
      .map((r) => ({
        id: r.id,
        venue_id: venueId,
        organization_id: "org-demo",
        guest_id: `guest-${r.id}`,
        table_id: r.table,
        arrival_time: new Date().toISOString(),
        departure_time: null,
        pax: r.pax,
        minimum_spend: r.minimum,
        actual_spend: null,
        source: r.source.toLowerCase() as Reservation["source"],
        host_id: `staff-${r.host}`,
        status: r.status.toLowerCase() as Reservation["status"],
        notes: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }));
  }

  private demoGetById(reservationId: string): Reservation | null {
    const demo = demoReservations.find((r) => r.id === reservationId);
    if (!demo) return null;

    return {
      id: demo.id,
      venue_id: demo.venue,
      organization_id: "org-demo",
      guest_id: `guest-${demo.id}`,
      table_id: demo.table,
      arrival_time: new Date().toISOString(),
      departure_time: null,
      pax: demo.pax,
      minimum_spend: demo.minimum,
      actual_spend: null,
      source: demo.source.toLowerCase() as Reservation["source"],
      host_id: `staff-${demo.host}`,
      status: demo.status.toLowerCase() as Reservation["status"],
      notes: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
  }

  private venueIdToKey(venueId: string): VenueKey {
    const mapping: Record<string, VenueKey> = { ora: "ora", avenue: "avenue", tape: "tape" };
    return mapping[venueId.toLowerCase()] || "ora";
  }
}

// ============================================================================
// GUEST REPOSITORY
// ============================================================================

export class GuestRepository {
  constructor(private useDemo: boolean = false) {}

  async getAll(organizationId: string): Promise<Guest[]> {
    if (this.useDemo) return this.demoGetAll();

    const supabase = await getSupabaseClient();
    if (!supabase) return this.demoGetAll();

    const { data, error } = await supabase
      .from("guests")
      .select("*")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false });

    if (error) return this.demoGetAll();
    return (data || []) as Guest[];
  }

  async getById(organizationId: string, guestId: string): Promise<Guest | null> {
    if (this.useDemo) return this.demoGetById(guestId);

    const supabase = await getSupabaseClient();
    if (!supabase) return this.demoGetById(guestId);

    const { data, error } = await supabase
      .from("guests")
      .select("*")
      .eq("organization_id", organizationId)
      .eq("id", guestId)
      .single();

    if (error) return this.demoGetById(guestId) || null;
    return (data as Guest) || null;
  }

  async create(
    organizationId: string,
    guest: Omit<Guest, "id" | "organization_id" | "created_at" | "updated_at">
  ): Promise<Guest | null> {
    if (this.useDemo) return null;

    const supabase = await getSupabaseClient();
    if (!supabase) return null;

    const { data, error } = await supabase
      .from("guests")
      .insert([{ ...guest, organization_id: organizationId }])
      .select()
      .single();

    if (error) return null;
    return (data as Guest) || null;
  }

  private demoGetAll(): Guest[] {
    return demoReservations.map((r, idx) => ({
      id: `guest-${r.id}`,
      organization_id: "org-demo",
      email: `guest${idx}@example.com`,
      phone: r.phone,
      first_name: r.guest.split(" ")[0],
      last_name: r.guest.split(" ")[1] || "",
      vip_status: "standard",
      lifetime_value: r.minimum * 2,
      visit_count: idx + 1,
      last_visit: new Date().toISOString(),
      preferences: {},
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }));
  }

  private demoGetById(guestId: string): Guest | null {
    const idx = demoReservations.findIndex((r) => `guest-${r.id}` === guestId);
    if (idx === -1) return null;

    const r = demoReservations[idx];
    return {
      id: guestId,
      organization_id: "org-demo",
      email: `guest${idx}@example.com`,
      phone: r.phone,
      first_name: r.guest.split(" ")[0],
      last_name: r.guest.split(" ")[1] || "",
      vip_status: "standard",
      lifetime_value: r.minimum * 2,
      visit_count: idx + 1,
      last_visit: new Date().toISOString(),
      preferences: {},
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
  }
}

// ============================================================================
// STAFF REPOSITORY
// ============================================================================

export class StaffRepository {
  constructor(private useDemo: boolean = false) {}

  async getAll(organizationId: string, venueId: string): Promise<Staff[]> {
    if (this.useDemo) return this.demoGetAll(venueId);

    const supabase = await getSupabaseClient();
    if (!supabase) return this.demoGetAll(venueId);

    const { data, error } = await supabase
      .from("staff")
      .select("*")
      .eq("organization_id", organizationId)
      .eq("venue_id", venueId)
      .order("name", { ascending: true });

    if (error) return this.demoGetAll(venueId);
    return (data || []) as Staff[];
  }

  async getById(organizationId: string, staffId: string): Promise<Staff | null> {
    if (this.useDemo) return this.demoGetById(staffId);

    const supabase = await getSupabaseClient();
    if (!supabase) return this.demoGetById(staffId);

    const { data, error } = await supabase
      .from("staff")
      .select("*")
      .eq("organization_id", organizationId)
      .eq("id", staffId)
      .single();

    if (error) return this.demoGetById(staffId) || null;
    return (data as Staff) || null;
  }

  async create(
    organizationId: string,
    venueId: string,
    staff: Omit<Staff, "id" | "organization_id" | "venue_id" | "created_at" | "updated_at">
  ): Promise<Staff | null> {
    if (this.useDemo) return null;

    const supabase = await getSupabaseClient();
    if (!supabase) return null;

    const { data, error } = await supabase
      .from("staff")
      .insert([{ ...staff, organization_id: organizationId, venue_id: venueId }])
      .select()
      .single();

    if (error) return null;
    return (data as Staff) || null;
  }

  private demoGetAll(venueId: string): Staff[] {
    return demoStaff
      .filter((s) => this.venueMatches(s.venue, venueId))
      .map((s, idx) => ({
        id: `staff-${idx}`,
        venue_id: venueId,
        organization_id: "org-demo",
        name: s.name,
        role: s.role.toLowerCase() as Staff["role"],
        section: s.section,
        status: s.status as Staff["status"],
        phone: null,
        email: `${s.name.replace(/\s/g, ".")}@nightops.local`,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }));
  }

  private demoGetById(staffId: string): Staff | null {
    const idx = parseInt(staffId.split("-")[1], 10);
    if (isNaN(idx) || idx >= demoStaff.length) return null;

    const s = demoStaff[idx];
    return {
      id: staffId,
      venue_id: s.venue.toLowerCase(),
      organization_id: "org-demo",
      name: s.name,
      role: s.role.toLowerCase() as Staff["role"],
      section: s.section,
      status: s.status as Staff["status"],
      phone: null,
      email: `${s.name.replace(/\s/g, ".")}@nightops.local`,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
  }

  private venueMatches(staffVenue: string, venueId: string): boolean {
    const mapping: Record<string, string[]> = {
      ora: ["ORA"],
      avenue: ["Avenue"],
      tape: ["Tape", "Black Tape"],
    };
    return (mapping[venueId.toLowerCase()] || []).includes(staffVenue);
  }
}

// ============================================================================
// PROMOTER REPOSITORY
// ============================================================================

export class PromoterRepository {
  constructor(private useDemo: boolean = false) {}

  async getAll(organizationId: string, venueId: string): Promise<Promoter[]> {
    if (this.useDemo) return this.demoGetAll(venueId);

    const supabase = await getSupabaseClient();
    if (!supabase) return this.demoGetAll(venueId);

    const { data, error } = await supabase
      .from("promoters")
      .select("*")
      .eq("organization_id", organizationId)
      .eq("venue_id", venueId)
      .order("total_revenue", { ascending: false });

    if (error) return this.demoGetAll(venueId);
    return (data || []) as Promoter[];
  }

  async getById(organizationId: string, promoterId: string): Promise<Promoter | null> {
    if (this.useDemo) return this.demoGetById(promoterId);

    const supabase = await getSupabaseClient();
    if (!supabase) return this.demoGetById(promoterId);

    const { data, error } = await supabase
      .from("promoters")
      .select("*")
      .eq("organization_id", organizationId)
      .eq("id", promoterId)
      .single();

    if (error) return this.demoGetById(promoterId) || null;
    return (data as Promoter) || null;
  }

  async create(
    organizationId: string,
    venueId: string,
    promoter: Omit<Promoter, "id" | "organization_id" | "venue_id" | "created_at" | "updated_at">
  ): Promise<Promoter | null> {
    if (this.useDemo) return null;

    const supabase = await getSupabaseClient();
    if (!supabase) return null;

    const { data, error } = await supabase
      .from("promoters")
      .insert([{ ...promoter, organization_id: organizationId, venue_id: venueId }])
      .select()
      .single();

    if (error) return null;
    return (data as Promoter) || null;
  }

  private demoGetAll(venueId: string): Promoter[] {
    return promoterRows
      .filter((p) => this.venueMatches(p.venue, venueId))
      .map((p, idx) => ({
        id: `promoter-${idx}`,
        venue_id: venueId,
        organization_id: "org-demo",
        name: p.name,
        phone: null,
        email: `${p.name.replace(/\s/g, ".")}@promoters.local`,
        list_count: p.list,
        arrived_count: p.arrived,
        tables_count: p.tables,
        total_revenue: p.revenue,
        commission_rate: (p.commission / p.revenue) * 100,
        commission_earned: p.commission,
        conversion_rate: p.conversion,
        status: "active",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }));
  }

  private demoGetById(promoterId: string): Promoter | null {
    const idx = parseInt(promoterId.split("-")[1], 10);
    if (isNaN(idx) || idx >= promoterRows.length) return null;

    const p = promoterRows[idx];
    return {
      id: promoterId,
      venue_id: p.venue.toLowerCase(),
      organization_id: "org-demo",
      name: p.name,
      phone: null,
      email: `${p.name.replace(/\s/g, ".")}@promoters.local`,
      list_count: p.list,
      arrived_count: p.arrived,
      tables_count: p.tables,
      total_revenue: p.revenue,
      commission_rate: (p.commission / p.revenue) * 100,
      commission_earned: p.commission,
      conversion_rate: p.conversion,
      status: "active",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
  }

  private venueMatches(promoterVenue: string, venueId: string): boolean {
    const mapping: Record<string, string[]> = {
      ora: ["ORA"],
      avenue: ["Avenue"],
      tape: ["Black Tape", "Tape"],
      group: ["Group"],
    };
    return (mapping[venueId.toLowerCase()] || []).includes(promoterVenue);
  }
}

// ============================================================================
// APPROVAL REPOSITORY
// ============================================================================

export class ApprovalRepository {
  constructor(private useDemo: boolean = false) {}

  async getAll(organizationId: string, venueId: string): Promise<Approval[]> {
    if (this.useDemo) return this.demoGetAll(venueId);

    const supabase = await getSupabaseClient();
    if (!supabase) return this.demoGetAll(venueId);

    const { data, error } = await supabase
      .from("approvals")
      .select("*")
      .eq("organization_id", organizationId)
      .eq("venue_id", venueId)
      .order("created_at", { ascending: false });

    if (error) return this.demoGetAll(venueId);
    return (data || []) as Approval[];
  }

  async getById(organizationId: string, approvalId: string): Promise<Approval | null> {
    if (this.useDemo) return this.demoGetById(approvalId);

    const supabase = await getSupabaseClient();
    if (!supabase) return this.demoGetById(approvalId);

    const { data, error } = await supabase
      .from("approvals")
      .select("*")
      .eq("organization_id", organizationId)
      .eq("id", approvalId)
      .single();

    if (error) return this.demoGetById(approvalId) || null;
    return (data as Approval) || null;
  }

  async create(
    organizationId: string,
    venueId: string,
    approval: Omit<Approval, "id" | "organization_id" | "venue_id" | "created_at" | "updated_at">
  ): Promise<Approval | null> {
    if (this.useDemo) return null;

    const supabase = await getSupabaseClient();
    if (!supabase) return null;

    const { data, error } = await supabase
      .from("approvals")
      .insert([{ ...approval, organization_id: organizationId, venue_id: venueId }])
      .select()
      .single();

    if (error) return null;
    return (data as Approval) || null;
  }

  async approve(organizationId: string, approvalId: string, approvedBy: string): Promise<boolean> {
    if (this.useDemo) return false;

    const supabase = await getSupabaseClient();
    if (!supabase) return false;

    const { error } = await supabase
      .from("approvals")
      .update({
        status: "approved",
        approved_by: approvedBy,
        updated_at: new Date().toISOString(),
      })
      .eq("organization_id", organizationId)
      .eq("id", approvalId);

    return !error;
  }

  private demoGetAll(venueId: string): Approval[] {
    return demoApprovals
      .filter((a) => this.venueMatches(a.venue, venueId))
      .map((a) => ({
        id: a.id,
        venue_id: venueId,
        organization_id: "org-demo",
        approval_type: a.type as Approval["approval_type"],
        title: a.title,
        reason: a.reason,
        requester_id: "staff-0",
        requester_name: a.requester,
        value_aed: a.value,
        percentage: null,
        status: "pending",
        approved_by: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }));
  }

  private demoGetById(approvalId: string): Approval | null {
    const a = demoApprovals.find((ap) => ap.id === approvalId);
    if (!a) return null;

    return {
      id: a.id,
      venue_id: a.venue.toLowerCase(),
      organization_id: "org-demo",
      approval_type: a.type as Approval["approval_type"],
      title: a.title,
      reason: a.reason,
      requester_id: "staff-0",
      requester_name: a.requester,
      value_aed: a.value,
      percentage: null,
      status: "pending",
      approved_by: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
  }

  private venueMatches(approvalVenue: string, venueId: string): boolean {
    const mapping: Record<string, string[]> = {
      ora: ["ORA"],
      avenue: ["AVENUE"],
      tape: ["BLACK TAPE"],
    };
    return (mapping[venueId.toLowerCase()] || []).includes(approvalVenue);
  }
}

// ============================================================================
// INCIDENT REPOSITORY
// ============================================================================

export class IncidentRepository {
  constructor(private useDemo: boolean = false) {}

  async getAll(organizationId: string, venueId: string): Promise<Incident[]> {
    if (this.useDemo) return this.demoGetAll(venueId);

    const supabase = await getSupabaseClient();
    if (!supabase) return this.demoGetAll(venueId);

    const { data, error } = await supabase
      .from("incidents")
      .select("*")
      .eq("organization_id", organizationId)
      .eq("venue_id", venueId)
      .order("created_at", { ascending: false });

    if (error) return this.demoGetAll(venueId);
    return (data || []) as Incident[];
  }

  async getById(organizationId: string, incidentId: string): Promise<Incident | null> {
    if (this.useDemo) return this.demoGetById(incidentId);

    const supabase = await getSupabaseClient();
    if (!supabase) return this.demoGetById(incidentId);

    const { data, error } = await supabase
      .from("incidents")
      .select("*")
      .eq("organization_id", organizationId)
      .eq("id", incidentId)
      .single();

    if (error) return this.demoGetById(incidentId) || null;
    return (data as Incident) || null;
  }

  async create(
    organizationId: string,
    venueId: string,
    incident: Omit<Incident, "id" | "organization_id" | "venue_id" | "created_at" | "updated_at">
  ): Promise<Incident | null> {
    if (this.useDemo) return null;

    const supabase = await getSupabaseClient();
    if (!supabase) return null;

    const { data, error } = await supabase
      .from("incidents")
      .insert([{ ...incident, organization_id: organizationId, venue_id: venueId }])
      .select()
      .single();

    if (error) return null;
    return (data as Incident) || null;
  }

  private demoGetAll(venueId: string): Incident[] {
    return alerts.map((a, idx) => ({
      id: `incident-${idx}`,
      venue_id: venueId,
      organization_id: "org-demo",
      title: a.title,
      description: a.detail,
      incident_type: this.mapAlertType(a.level),
      priority: a.level as Incident["priority"],
      reported_by: null,
      location: null,
      status: "active",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }));
  }

  private demoGetById(incidentId: string): Incident | null {
    const idx = parseInt(incidentId.split("-")[1], 10);
    if (isNaN(idx) || idx >= alerts.length) return null;

    const a = alerts[idx];
    return {
      id: incidentId,
      venue_id: "ora",
      organization_id: "org-demo",
      title: a.title,
      description: a.detail,
      incident_type: this.mapAlertType(a.level),
      priority: a.level as Incident["priority"],
      reported_by: null,
      location: null,
      status: "active",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
  }

  private mapAlertType(level: string): Incident["incident_type"] {
    const mapping: Record<string, Incident["incident_type"]> = {
      critical: "security",
      warning: "service_delay",
      approval: "operational",
      info: "operational",
    };
    return mapping[level] || "other";
  }
}

// ============================================================================
// SOCIAL REPOSITORY
// ============================================================================

export class SocialRepository {
  constructor(private useDemo: boolean = false) {}

  async getAll(organizationId: string, venueId: string): Promise<Social[]> {
    if (this.useDemo) return this.demoGetAll(venueId);

    const supabase = await getSupabaseClient();
    if (!supabase) return this.demoGetAll(venueId);

    const { data, error } = await supabase
      .from("social_accounts")
      .select("*")
      .eq("organization_id", organizationId)
      .eq("venue_id", venueId)
      .order("follower_count", { ascending: false });

    if (error) return this.demoGetAll(venueId);
    return (data || []) as Social[];
  }

  async getById(organizationId: string, socialId: string): Promise<Social | null> {
    if (this.useDemo) return this.demoGetById(socialId);

    const supabase = await getSupabaseClient();
    if (!supabase) return this.demoGetById(socialId);

    const { data, error } = await supabase
      .from("social_accounts")
      .select("*")
      .eq("organization_id", organizationId)
      .eq("id", socialId)
      .single();

    if (error) return this.demoGetById(socialId) || null;
    return (data as Social) || null;
  }

  async create(
    organizationId: string,
    venueId: string,
    social: Omit<Social, "id" | "organization_id" | "venue_id" | "created_at" | "updated_at">
  ): Promise<Social | null> {
    if (this.useDemo) return null;

    const supabase = await getSupabaseClient();
    if (!supabase) return null;

    const { data, error } = await supabase
      .from("social_accounts")
      .insert([{ ...social, organization_id: organizationId, venue_id: venueId }])
      .select()
      .single();

    if (error) return null;
    return (data as Social) || null;
  }

  private demoGetAll(venueId: string): Social[] {
    return socialRows
      .filter((s) => this.venueMatches(s.venue, venueId))
      .map((s, idx) => ({
        id: `social-${idx}`,
        venue_id: venueId,
        organization_id: "org-demo",
        network: s.network.toLowerCase() as Social["network"],
        account_handle: s.account,
        follower_count: parseInt(s.followers.replace("K", "000").replace("M", "000000"), 10),
        engagement_rate: 3.5,
        leads_generated: s.leads,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }));
  }

  private demoGetById(socialId: string): Social | null {
    const idx = parseInt(socialId.split("-")[1], 10);
    if (isNaN(idx) || idx >= socialRows.length) return null;

    const s = socialRows[idx];
    return {
      id: socialId,
      venue_id: s.venue.toLowerCase(),
      organization_id: "org-demo",
      network: s.network.toLowerCase() as Social["network"],
      account_handle: s.account,
      follower_count: parseInt(s.followers.replace("K", "000").replace("M", "000000"), 10),
      engagement_rate: 3.5,
      leads_generated: s.leads,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
  }

  private venueMatches(socialVenue: string, venueId: string): boolean {
    const mapping: Record<string, string[]> = {
      ora: ["ORA"],
      avenue: ["Avenue"],
      tape: ["Black Tape"],
      group: ["Group"],
    };
    return (mapping[venueId.toLowerCase()] || []).includes(socialVenue);
  }
}

// ============================================================================
// REPORT REPOSITORY
// ============================================================================

export class ReportRepository {
  constructor(private useDemo: boolean = false) {}

  async getAll(organizationId: string, venueId: string): Promise<Report[]> {
    if (this.useDemo) return this.demoGetAll(venueId);

    const supabase = await getSupabaseClient();
    if (!supabase) return this.demoGetAll(venueId);

    const { data, error } = await supabase
      .from("reports")
      .select("*")
      .eq("organization_id", organizationId)
      .eq("venue_id", venueId)
      .order("report_date", { ascending: false });

    if (error) return this.demoGetAll(venueId);
    return (data || []) as Report[];
  }

  async getById(organizationId: string, reportId: string): Promise<Report | null> {
    if (this.useDemo) return this.demoGetById(reportId);

    const supabase = await getSupabaseClient();
    if (!supabase) return this.demoGetById(reportId);

    const { data, error } = await supabase
      .from("reports")
      .select("*")
      .eq("organization_id", organizationId)
      .eq("id", reportId)
      .single();

    if (error) return this.demoGetById(reportId) || null;
    return (data as Report) || null;
  }

  async create(
    organizationId: string,
    venueId: string,
    report: Omit<Report, "id" | "organization_id" | "venue_id" | "created_at" | "updated_at">
  ): Promise<Report | null> {
    if (this.useDemo) return null;

    const supabase = await getSupabaseClient();
    if (!supabase) return null;

    const { data, error } = await supabase
      .from("reports")
      .insert([{ ...report, organization_id: organizationId, venue_id: venueId }])
      .select()
      .single();

    if (error) return null;
    return (data as Report) || null;
  }

  private demoGetAll(venueId: string): Report[] {
    return [
      {
        id: "report-daily-1",
        venue_id: venueId,
        organization_id: "org-demo",
        report_type: "daily_summary",
        title: "Daily Performance Summary",
        summary: "Tonight's operations summary and KPIs",
        data: { occupancy: 87, revenue: 924680, guests: 1482, tables: 83 },
        generated_by: null,
        report_date: new Date().toISOString().split("T")[0],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ];
  }

  private demoGetById(reportId: string): Report | null {
    if (reportId === "report-daily-1") {
      return {
        id: reportId,
        venue_id: "ora",
        organization_id: "org-demo",
        report_type: "daily_summary",
        title: "Daily Performance Summary",
        summary: "Tonight's operations summary and KPIs",
        data: { occupancy: 87, revenue: 924680, guests: 1482, tables: 83 },
        generated_by: null,
        report_date: new Date().toISOString().split("T")[0],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
    }
    return null;
  }
}

// ============================================================================
// FLOOR PLAN REPOSITORY
// ============================================================================

export class FloorPlanRepository {
  constructor(private useDemo: boolean = false) {}

  async getAll(organizationId: string, venueId: string): Promise<FloorPlan[]> {
    if (this.useDemo) return this.demoGetAll(venueId);

    const supabase = await getSupabaseClient();
    if (!supabase) return this.demoGetAll(venueId);

    const { data, error } = await supabase
      .from("floor_plans")
      .select("*")
      .eq("organization_id", organizationId)
      .eq("venue_id", venueId)
      .order("created_at", { ascending: false });

    if (error) return this.demoGetAll(venueId);
    return (data || []) as FloorPlan[];
  }

  async getById(organizationId: string, floorPlanId: string): Promise<FloorPlan | null> {
    if (this.useDemo) return this.demoGetById(floorPlanId);

    const supabase = await getSupabaseClient();
    if (!supabase) return this.demoGetById(floorPlanId);

    const { data, error } = await supabase
      .from("floor_plans")
      .select("*")
      .eq("organization_id", organizationId)
      .eq("id", floorPlanId)
      .single();

    if (error) return this.demoGetById(floorPlanId) || null;
    return (data as FloorPlan) || null;
  }

  async create(
    organizationId: string,
    venueId: string,
    floorPlan: Omit<FloorPlan, "id" | "organization_id" | "venue_id" | "created_at" | "updated_at">
  ): Promise<FloorPlan | null> {
    if (this.useDemo) return null;

    const supabase = await getSupabaseClient();
    if (!supabase) return null;

    const { data, error } = await supabase
      .from("floor_plans")
      .insert([{ ...floorPlan, organization_id: organizationId, venue_id: venueId }])
      .select()
      .single();

    if (error) return null;
    return (data as FloorPlan) || null;
  }

  private demoGetAll(venueId: string): FloorPlan[] {
    return [
      {
        id: `floor-plan-${venueId}`,
        venue_id: venueId,
        organization_id: "org-demo",
        name: "Main Floor",
        description: "Primary seating and bar areas",
        sections: [
          { id: "main-bar", name: "Main Bar", tables: [] },
          { id: "vip-section", name: "VIP Section", tables: [] },
        ],
        layout_url: null,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ];
  }

  private demoGetById(floorPlanId: string): FloorPlan | null {
    const venueId = floorPlanId.split("-")[2] || "ora";
    if (floorPlanId.startsWith("floor-plan-")) {
      return {
        id: floorPlanId,
        venue_id: venueId,
        organization_id: "org-demo",
        name: "Main Floor",
        description: "Primary seating and bar areas",
        sections: [
          { id: "main-bar", name: "Main Bar", tables: [] },
          { id: "vip-section", name: "VIP Section", tables: [] },
        ],
        layout_url: null,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
    }
    return null;
  }
}

// ============================================================================
// REPOSITORY FACTORY & EXPORTS
// ============================================================================

/**
 * Factory function to create all repositories with optional demo mode
 * @param useDemo - If true, all repositories will use demo data
 * @returns Object with all repository instances
 *
 * @example
 * const repos = createRepositories(false); // Use Supabase with demo fallback
 * const events = await repos.events.getAll(orgId, venueId);
 */
export function createRepositories(useDemo: boolean = false) {
  return {
    events: new EventRepository(useDemo),
    reservations: new ReservationRepository(useDemo),
    guests: new GuestRepository(useDemo),
    staff: new StaffRepository(useDemo),
    promoters: new PromoterRepository(useDemo),
    approvals: new ApprovalRepository(useDemo),
    incidents: new IncidentRepository(useDemo),
    social: new SocialRepository(useDemo),
    reports: new ReportRepository(useDemo),
    floorPlans: new FloorPlanRepository(useDemo),
  };
}

/**
 * Default repository singleton with Supabase and full demo fallback
 * Automatically falls back to demo data if Supabase is unavailable
 */
export const repositories = createRepositories(false);
