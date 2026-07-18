// ============================================================
// Show Command Repository — CRUD for all 6 show tables
// All methods use (supabase as any) pattern matching codebase.
// No server-only import — safe for client components.
// ============================================================

// ─── Types ───────────────────────────────────────────────────

export interface ShowRequestRow {
  id: string;
  organization_id: string;
  venue_id: string | null;
  event_id: string | null;
  reservation_id: string | null;
  guest_id: string | null;
  table_id: string | null;
  show_type: string;
  occasion: string | null;
  package_name: string | null;
  bottle_count: number;
  guest_message: string | null;
  preferred_start_at: string | null;
  priority: number;
  status: string;
  approval_status: string;
  payment_verified: boolean;
  requested_by: string | null;
  approved_by: string | null;
  approved_at: string | null;
  dj_user_id: string | null;
  assigned_team_id: string | null;
  started_at: string | null;
  completed_at: string | null;
  cancelled_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ShowRequestTrackRow {
  id: string;
  show_request_id: string;
  title: string;
  artist: string;
  source_platform: string | null;
  source_url: string | null;
  source_id: string | null;
  thumbnail_url: string | null;
  duration_seconds: number | null;
  version_label: string | null;
  explicit_status: string;
  selected_by: string | null;
  created_at: string;
}

export interface ShowQueueItemRow {
  id: string;
  organization_id: string;
  venue_id: string | null;
  event_id: string | null;
  show_request_id: string;
  queue_position: number;
  status: string;
  estimated_start_at: string | null;
  dj_note: string | null;
  added_by: string | null;
  played_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ShowTeamAssignmentRow {
  id: string;
  show_request_id: string;
  staff_user_id: string | null;
  role: string;
  readiness_status: string;
  assigned_at: string;
  ready_at: string | null;
  completed_at: string | null;
}

export interface ShowStatusEventRow {
  id: string;
  show_request_id: string;
  actor_user_id: string | null;
  previous_status: string | null;
  new_status: string;
  note: string | null;
  created_at: string;
}

export interface NowPlayingSessionRow {
  id: string;
  organization_id: string;
  venue_id: string | null;
  event_id: string | null;
  track_title: string;
  artist: string;
  source_url: string | null;
  source_platform: string | null;
  started_at: string;
  duration_seconds: number | null;
  show_request_id: string | null;
  set_by: string | null;
  ended_at: string | null;
}

// ─── Helpers ─────────────────────────────────────────────────

export async function resolveVenue(supabase: any, venueSlug: string): Promise<{ venueId: string; organizationId: string } | null> {
  try {
    const { data } = await supabase
      .from("venues")
      .select("id, organization_id")
      .eq("slug", venueSlug)
      .maybeSingle();
    if (data) return { venueId: data.id, organizationId: data.organization_id };
    const res = await fetch(`/api/venues?slug=${encodeURIComponent(venueSlug)}`);
    if (res.ok) {
      const json = await res.json();
      const v = json.venues?.[0] || json.venue || json.data;
      if (v) return { venueId: v.id, organizationId: v.organization_id };
    }
    return null;
  } catch {
    return null;
  }
}

// ─── SHOW REQUESTS ───────────────────────────────────────────

export class ShowRequestsRepository {
  static async list(
    supabase: any,
    filters: { organizationId: string; venueId?: string; status?: string; showType?: string; limit?: number }
  ): Promise<ShowRequestRow[]> {
    try {
      let query: any = supabase
        .from("show_requests")
        .select("*")
        .eq("organization_id", filters.organizationId)
        .order("created_at", { ascending: false });

      if (filters.venueId) query = query.eq("venue_id", filters.venueId);
      if (filters.status) query = query.eq("status", filters.status);
      if (filters.showType) query = query.eq("show_type", filters.showType);
      if (filters.limit) query = query.limit(filters.limit);

      const { data, error } = await query;
      if (error) throw error;
      return (data || []) as ShowRequestRow[];
    } catch (error) {
      console.error("Failed to fetch show requests:", error);
      throw error;
    }
  }

  static async getById(supabase: any, id: string): Promise<ShowRequestRow | null> {
    try {
      const { data, error } = await supabase
        .from("show_requests")
        .select("*")
        .eq("id", id)
        .single();
      if (error) throw error;
      return data as ShowRequestRow;
    } catch (error) {
      console.error("Failed to fetch show request:", error);
      throw error;
    }
  }

  static async create(
    supabase: any,
    input: Omit<ShowRequestRow, "id" | "created_at" | "updated_at">
  ): Promise<ShowRequestRow> {
    try {
      const { data, error } = await supabase
        .from("show_requests")
        .insert([input])
        .select()
        .single();
      if (error) throw error;
      return data as ShowRequestRow;
    } catch (error) {
      console.error("Failed to create show request:", error);
      throw error;
    }
  }

  static async update(
    supabase: any,
    id: string,
    organizationId: string,
    input: Partial<ShowRequestRow>
  ): Promise<ShowRequestRow> {
    try {
      const { data, error } = await supabase
        .from("show_requests")
        .update(input)
        .eq("id", id)
        .eq("organization_id", organizationId)
        .select()
        .single();
      if (error) throw error;
      return data as ShowRequestRow;
    } catch (error) {
      console.error("Failed to update show request:", error);
      throw error;
    }
  }

  static async updateStatus(
    supabase: any,
    id: string,
    organizationId: string,
    status: string,
    userId?: string
  ): Promise<ShowRequestRow> {
    try {
      const prev = await ShowRequestsRepository.getById(supabase, id);
      if (prev) {
        await supabase.from("show_status_events").insert([{
          show_request_id: id,
          actor_user_id: userId || null,
          previous_status: prev.status,
          new_status: status,
          note: null,
        }]);
      }

      const patch: any = { status };
      if (status === "completed") patch.completed_at = new Date().toISOString();
      if (status === "cancelled") patch.cancelled_at = new Date().toISOString();
      if (status === "playing") patch.started_at = new Date().toISOString();
      if (status === "approved" || status === "rejected") {
        patch.approval_status = status === "approved" ? "approved" : "rejected";
        patch.approved_by = userId || null;
        patch.approved_at = new Date().toISOString();
        patch.status = status;
      }

      return await ShowRequestsRepository.update(supabase, id, organizationId, patch);
    } catch (error) {
      console.error("Failed to update show request status:", error);
      throw error;
    }
  }

  static async delete(supabase: any, id: string, organizationId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from("show_requests")
        .delete()
        .eq("id", id)
        .eq("organization_id", organizationId);
      if (error) throw error;
    } catch (error) {
      console.error("Failed to delete show request:", error);
      throw error;
    }
  }
}

// ─── SHOW REQUEST TRACKS ─────────────────────────────────────

export class ShowRequestTracksRepository {
  static async list(supabase: any, showRequestId: string): Promise<ShowRequestTrackRow[]> {
    try {
      const { data, error } = await supabase
        .from("show_request_tracks")
        .select("*")
        .eq("show_request_id", showRequestId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data || []) as ShowRequestTrackRow[];
    } catch (error) {
      console.error("Failed to fetch show tracks:", error);
      throw error;
    }
  }

  static async create(
    supabase: any,
    input: Omit<ShowRequestTrackRow, "id" | "created_at">
  ): Promise<ShowRequestTrackRow> {
    try {
      const { data, error } = await supabase
        .from("show_request_tracks")
        .insert([input])
        .select()
        .single();
      if (error) throw error;
      return data as ShowRequestTrackRow;
    } catch (error) {
      console.error("Failed to create show track:", error);
      throw error;
    }
  }

  static async delete(supabase: any, id: string): Promise<void> {
    try {
      const { error } = await supabase
        .from("show_request_tracks")
        .delete()
        .eq("id", id);
      if (error) throw error;
    } catch (error) {
      console.error("Failed to delete show track:", error);
      throw error;
    }
  }
}

// ─── SHOW QUEUE ITEMS ────────────────────────────────────────

export class ShowQueueItemsRepository {
  static async list(
    supabase: any,
    filters: { organizationId: string; venueId?: string; status?: string }
  ): Promise<ShowQueueItemRow[]> {
    try {
      let query: any = supabase
        .from("show_queue_items")
        .select("*")
        .eq("organization_id", filters.organizationId)
        .order("queue_position", { ascending: true });

      if (filters.venueId) query = query.eq("venue_id", filters.venueId);
      if (filters.status) query = query.eq("status", filters.status);

      const { data, error } = await query;
      if (error) throw error;
      return (data || []) as ShowQueueItemRow[];
    } catch (error) {
      console.error("Failed to fetch show queue:", error);
      throw error;
    }
  }

  static async addToQueue(
    supabase: any,
    input: { organization_id: string; venue_id: string | null; show_request_id: string; added_by: string | null; dj_note?: string }
  ): Promise<ShowQueueItemRow> {
    try {
      const { data: existing } = await supabase
        .from("show_queue_items")
        .select("queue_position")
        .eq("organization_id", input.organization_id)
        .order("queue_position", { ascending: false })
        .limit(1);

      const maxPos = existing && existing.length > 0 ? existing[0].queue_position : 0;

      const { data, error } = await supabase
        .from("show_queue_items")
        .insert([{
          organization_id: input.organization_id,
          venue_id: input.venue_id,
          show_request_id: input.show_request_id,
          queue_position: maxPos + 1,
          status: "queued",
          added_by: input.added_by,
          dj_note: input.dj_note || null,
        }])
        .select()
        .single();

      if (error) throw error;
      return data as ShowQueueItemRow;
    } catch (error) {
      console.error("Failed to add to queue:", error);
      throw error;
    }
  }

  static async update(
    supabase: any,
    id: string,
    organizationId: string,
    input: Partial<ShowQueueItemRow>
  ): Promise<ShowQueueItemRow> {
    try {
      const { data, error } = await supabase
        .from("show_queue_items")
        .update(input)
        .eq("id", id)
        .eq("organization_id", organizationId)
        .select()
        .single();
      if (error) throw error;
      return data as ShowQueueItemRow;
    } catch (error) {
      console.error("Failed to update queue item:", error);
      throw error;
    }
  }

  static async reorder(
    supabase: any,
    organizationId: string,
    items: { id: string; queue_position: number }[]
  ): Promise<void> {
    try {
      for (const item of items) {
        const { error } = await supabase
          .from("show_queue_items")
          .update({ queue_position: item.queue_position })
          .eq("id", item.id)
          .eq("organization_id", organizationId);
        if (error) throw error;
      }
    } catch (error) {
      console.error("Failed to reorder queue:", error);
      throw error;
    }
  }

  static async removeFromQueue(supabase: any, id: string, organizationId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from("show_queue_items")
        .delete()
        .eq("id", id)
        .eq("organization_id", organizationId);
      if (error) throw error;
    } catch (error) {
      console.error("Failed to remove queue item:", error);
      throw error;
    }
  }
}

// ─── SHOW TEAM ASSIGNMENTS ───────────────────────────────────

export class ShowTeamAssignmentsRepository {
  static async list(supabase: any, showRequestId: string): Promise<ShowTeamAssignmentRow[]> {
    try {
      const { data, error } = await supabase
        .from("show_team_assignments")
        .select("*")
        .eq("show_request_id", showRequestId)
        .order("role", { ascending: true });
      if (error) throw error;
      return (data || []) as ShowTeamAssignmentRow[];
    } catch (error) {
      console.error("Failed to fetch team assignments:", error);
      throw error;
    }
  }

  static async listByStaff(
    supabase: any,
    staffUserId: string
  ): Promise<(ShowTeamAssignmentRow & { show_request: any })[]> {
    try {
      const { data, error } = await supabase
        .from("show_team_assignments")
        .select("*, show_request:show_requests(*)")
        .eq("staff_user_id", staffUserId)
        .order("assigned_at", { ascending: false });
      if (error) throw error;
      return (data || []) as any;
    } catch (error) {
      console.error("Failed to fetch staff assignments:", error);
      throw error;
    }
  }

  static async assign(
    supabase: any,
    input: { show_request_id: string; staff_user_id: string; role: string }
  ): Promise<ShowTeamAssignmentRow> {
    try {
      const { data, error } = await supabase
        .from("show_team_assignments")
        .insert([{ ...input, readiness_status: "assigned" }])
        .select()
        .single();
      if (error) throw error;
      return data as ShowTeamAssignmentRow;
    } catch (error) {
      console.error("Failed to assign team member:", error);
      throw error;
    }
  }

  static async updateReadiness(supabase: any, id: string, readinessStatus: string): Promise<ShowTeamAssignmentRow> {
    try {
      const patch: any = { readiness_status: readinessStatus };
      if (readinessStatus === "ready") patch.ready_at = new Date().toISOString();
      if (readinessStatus === "completed") patch.completed_at = new Date().toISOString();

      const { data, error } = await supabase
        .from("show_team_assignments")
        .update(patch)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data as ShowTeamAssignmentRow;
    } catch (error) {
      console.error("Failed to update readiness:", error);
      throw error;
    }
  }

  static async unassign(supabase: any, id: string): Promise<void> {
    try {
      const { error } = await supabase
        .from("show_team_assignments")
        .delete()
        .eq("id", id);
      if (error) throw error;
    } catch (error) {
      console.error("Failed to unassign team member:", error);
      throw error;
    }
  }
}

// ─── SHOW STATUS EVENTS ──────────────────────────────────────

export class ShowStatusEventsRepository {
  static async list(supabase: any, showRequestId: string): Promise<ShowStatusEventRow[]> {
    try {
      const { data, error } = await supabase
        .from("show_status_events")
        .select("*")
        .eq("show_request_id", showRequestId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data || []) as ShowStatusEventRow[];
    } catch (error) {
      console.error("Failed to fetch status events:", error);
      throw error;
    }
  }

  static async create(
    supabase: any,
    input: Omit<ShowStatusEventRow, "id" | "created_at">
  ): Promise<ShowStatusEventRow> {
    try {
      const { data, error } = await supabase
        .from("show_status_events")
        .insert([input])
        .select()
        .single();
      if (error) throw error;
      return data as ShowStatusEventRow;
    } catch (error) {
      console.error("Failed to create status event:", error);
      throw error;
    }
  }
}

// ─── NOW PLAYING SESSIONS ────────────────────────────────────

export class NowPlayingSessionsRepository {
  static async getCurrent(supabase: any, venueId: string): Promise<NowPlayingSessionRow | null> {
    try {
      const { data, error } = await supabase
        .from("now_playing_sessions")
        .select("*")
        .eq("venue_id", venueId)
        .is("ended_at", null)
        .order("started_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return (data as NowPlayingSessionRow) || null;
    } catch (error) {
      console.error("Failed to fetch current session:", error);
      throw error;
    }
  }

  static async list(
    supabase: any,
    filters: { organizationId: string; venueId?: string; limit?: number }
  ): Promise<NowPlayingSessionRow[]> {
    try {
      let query: any = supabase
        .from("now_playing_sessions")
        .select("*")
        .eq("organization_id", filters.organizationId)
        .order("started_at", { ascending: false });

      if (filters.venueId) query = query.eq("venue_id", filters.venueId);
      if (filters.limit) query = query.limit(filters.limit);

      const { data, error } = await query;
      if (error) throw error;
      return (data || []) as NowPlayingSessionRow[];
    } catch (error) {
      console.error("Failed to fetch now playing sessions:", error);
      throw error;
    }
  }

  static async start(
    supabase: any,
    input: {
      organization_id: string;
      venue_id: string;
      track_title: string;
      artist: string;
      source_url?: string | null;
      source_platform?: string | null;
      duration_seconds?: number | null;
      show_request_id?: string | null;
      set_by?: string | null;
    }
  ): Promise<NowPlayingSessionRow> {
    try {
      await supabase
        .from("now_playing_sessions")
        .update({ ended_at: new Date().toISOString() })
        .eq("venue_id", input.venue_id)
        .is("ended_at", null);

      const { data, error } = await supabase
        .from("now_playing_sessions")
        .insert([input])
        .select()
        .single();
      if (error) throw error;
      return data as NowPlayingSessionRow;
    } catch (error) {
      console.error("Failed to start session:", error);
      throw error;
    }
  }

  static async end(supabase: any, venueId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from("now_playing_sessions")
        .update({ ended_at: new Date().toISOString() })
        .eq("venue_id", venueId)
        .is("ended_at", null);
      if (error) throw error;
    } catch (error) {
      console.error("Failed to end session:", error);
      throw error;
    }
  }
}