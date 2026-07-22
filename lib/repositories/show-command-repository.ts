// ============================================================
// Show Command Repository — Control Room & Media Data Layer
// All methods use (supabase as any) pattern matching codebase.
// Safe for client components & server components.
// ============================================================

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

export interface SongRequestRow {
  id: string;
  organization_id: string;
  venue_id: string | null;
  show_request_id: string | null;
  guest_name: string;
  guest_phone: string | null;
  table_number: string | null;
  reservation_ref: string | null;
  song_title: string;
  artist: string;
  source_url: string | null;
  youtube_video_id: string | null;
  embeddable: boolean;
  thumbnail_url: string | null;
  duration_seconds: number | null;
  dedication_message: string | null;
  celebration_type: string;
  request_notes: string | null;
  status: string;
  queue_position: number;
  priority: number;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DisplayTargetRow {
  id: string;
  organization_id: string;
  venue_id: string | null;
  screen_name: string;
  screen_type: string;
  zone_name: string | null;
  orientation: string;
  resolution: string;
  is_online: boolean;
  is_muted: boolean;
  last_ping_at: string | null;
  current_content_type: string;
  active_command_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface DisplayCommandRow {
  id: string;
  organization_id: string;
  venue_id: string | null;
  target_screen_id: string | null;
  command_type: string;
  payload: Record<string, any>;
  is_active: boolean;
  issued_by: string | null;
  created_at: string;
}

export interface ShowCueRow {
  id: string;
  organization_id: string;
  venue_id: string | null;
  cue_title: string;
  cue_type: string;
  scheduled_time: string;
  duration_minutes: number;
  table_number: string | null;
  guest_name: string | null;
  promoter_name: string | null;
  lighting_cue: string | null;
  screen_cue: string | null;
  dj_cue: string | null;
  status: string;
  assigned_staff: string[];
  created_at: string;
  updated_at: string;
}

export interface IntercomMessageRow {
  id: string;
  organization_id: string;
  venue_id: string | null;
  sender_name: string;
  sender_role: string;
  recipient_role: string;
  message_text: string;
  is_urgent: boolean;
  table_number: string | null;
  reservation_ref: string | null;
  created_at: string;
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

// ─── SHOW REQUESTS REPOSITORY ────────────────────────────────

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
      return [];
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
      return null;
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

// ─── SHOW REQUEST TRACKS REPOSITORY ───────────────────────────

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
      return [];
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
}

// ─── SHOW QUEUE ITEMS REPOSITORY ──────────────────────────────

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
      return [];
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
        await supabase
          .from("show_queue_items")
          .update({ queue_position: item.queue_position })
          .eq("id", item.id)
          .eq("organization_id", organizationId);
      }
    } catch (error) {
      console.error("Failed to reorder queue:", error);
    }
  }

  static async removeFromQueue(supabase: any, id: string, organizationId: string): Promise<void> {
    try {
      await supabase
        .from("show_queue_items")
        .delete()
        .eq("id", id)
        .eq("organization_id", organizationId);
    } catch (error) {
      console.error("Failed to remove queue item:", error);
    }
  }
}

// ─── SHOW TEAM ASSIGNMENTS REPOSITORY ─────────────────────────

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
      return [];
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
}

// ─── NOW PLAYING SESSIONS REPOSITORY ──────────────────────────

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
      return null;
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

  static async promoteNextSongAtomic(supabase: any, venueId: string, organizationId: string): Promise<any> {
    try {
      const { data, error } = await supabase.rpc("promote_next_song", {
        p_venue_id: venueId,
        p_org_id: organizationId,
      });
      if (error) throw error;
      return data;
    } catch (err) {
      console.error("RPC promote_next_song error:", err);
      return null;
    }
  }

  static async end(supabase: any, venueId: string): Promise<void> {
    try {
      await supabase
        .from("now_playing_sessions")
        .update({ ended_at: new Date().toISOString() })
        .eq("venue_id", venueId)
        .is("ended_at", null);
    } catch (error) {
      console.error("Failed to end session:", error);
    }
  }
}

// ─── SONG REQUESTS REPOSITORY ────────────────────────────────

export class SongRequestsRepository {
  static async list(
    supabase: any,
    filters: { organizationId: string; venueId?: string; status?: string; limit?: number }
  ): Promise<SongRequestRow[]> {
    try {
      let query: any = supabase
        .from("song_requests")
        .select("*")
        .eq("organization_id", filters.organizationId)
        .order("queue_position", { ascending: true });

      if (filters.venueId) query = query.eq("venue_id", filters.venueId);
      if (filters.status) query = query.eq("status", filters.status);
      if (filters.limit) query = query.limit(filters.limit);

      const { data, error } = await query;
      if (error) throw error;
      return (data || []) as SongRequestRow[];
    } catch (error) {
      console.error("Failed to fetch song requests:", error);
      return [];
    }
  }

  static async createPublic(
    supabase: any,
    input: Omit<SongRequestRow, "id" | "created_at" | "updated_at" | "queue_position" | "priority" | "reviewed_by" | "reviewed_at">
  ): Promise<SongRequestRow> {
    try {
      const { data, error } = await supabase
        .from("song_requests")
        .insert([{ ...input, status: "submitted" }])
        .select()
        .single();
      if (error) throw error;
      return data as SongRequestRow;
    } catch (error) {
      console.error("Failed to create public song request:", error);
      throw error;
    }
  }

  static async updateStatus(
    supabase: any,
    id: string,
    organizationId: string,
    status: string,
    userId?: string
  ): Promise<SongRequestRow> {
    try {
      const patch: any = {
        status,
        updated_at: new Date().toISOString(),
      };
      if (userId) {
        patch.reviewed_by = userId;
        patch.reviewed_at = new Date().toISOString();
      }

      const { data, error } = await supabase
        .from("song_requests")
        .update(patch)
        .eq("id", id)
        .eq("organization_id", organizationId)
        .select()
        .single();
      if (error) throw error;
      return data as SongRequestRow;
    } catch (error) {
      console.error("Failed to update song request status:", error);
      throw error;
    }
  }
}

// ─── DISPLAY TARGETS & COMMANDS REPOSITORIES ─────────────────

export class DisplayCommandsRepository {
  static async getActiveCommand(supabase: any, venueId: string): Promise<DisplayCommandRow | null> {
    try {
      const { data, error } = await supabase
        .from("display_commands")
        .select("*")
        .eq("venue_id", venueId)
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return (data as DisplayCommandRow) || null;
    } catch (error) {
      console.error("Failed to fetch active command:", error);
      return null;
    }
  }

  static async sendCommand(
    supabase: any,
    input: {
      organization_id: string;
      venue_id: string;
      target_screen_id?: string | null;
      command_type: string;
      payload?: Record<string, any>;
      issued_by?: string | null;
    }
  ): Promise<DisplayCommandRow> {
    try {
      await supabase
        .from("display_commands")
        .update({ is_active: false })
        .eq("venue_id", input.venue_id)
        .eq("is_active", true);

      const { data, error } = await supabase
        .from("display_commands")
        .insert([{
          organization_id: input.organization_id,
          venue_id: input.venue_id,
          target_screen_id: input.target_screen_id || null,
          command_type: input.command_type,
          payload: input.payload || {},
          is_active: true,
          issued_by: input.issued_by || null,
        }])
        .select()
        .single();
      if (error) throw error;
      return data as DisplayCommandRow;
    } catch (error) {
      console.error("Failed to send display command:", error);
      throw error;
    }
  }
}

export class DisplayTargetsRepository {
  static async list(supabase: any, venueId: string): Promise<DisplayTargetRow[]> {
    try {
      const { data, error } = await supabase
        .from("display_targets")
        .select("*")
        .eq("venue_id", venueId)
        .order("screen_name", { ascending: true });
      if (error) throw error;
      return (data || []) as DisplayTargetRow[];
    } catch (error) {
      console.error("Failed to fetch display targets:", error);
      return [];
    }
  }
}

// ─── INTERCOM REPOSITORY ──────────────────────────────────────

export class IntercomRepository {
  static async list(supabase: any, venueId: string, limit: number = 20): Promise<IntercomMessageRow[]> {
    try {
      const { data, error } = await supabase
        .from("intercom_messages")
        .select("*")
        .eq("venue_id", venueId)
        .order("created_at", { ascending: true })
        .limit(limit);
      if (error) throw error;
      return (data || []) as IntercomMessageRow[];
    } catch (error) {
      console.error("Failed to fetch intercom messages:", error);
      return [];
    }
  }

  static async send(
    supabase: any,
    input: Omit<IntercomMessageRow, "id" | "created_at">
  ): Promise<IntercomMessageRow> {
    try {
      const { data, error } = await supabase
        .from("intercom_messages")
        .insert([input])
        .select()
        .single();
      if (error) throw error;
      return data as IntercomMessageRow;
    } catch (error) {
      console.error("Failed to send intercom message:", error);
      throw error;
    }
  }
}

// ─── SHOW CUES REPOSITORY ────────────────────────────────────

export class ShowCuesRepository {
  static async list(supabase: any, venueId: string): Promise<ShowCueRow[]> {
    try {
      const { data, error } = await supabase
        .from("show_cues")
        .select("*")
        .eq("venue_id", venueId)
        .order("scheduled_time", { ascending: true });
      if (error) throw error;
      return (data || []) as ShowCueRow[];
    } catch (error) {
      console.error("Failed to fetch show cues:", error);
      return [];
    }
  }

  static async updateStatus(supabase: any, id: string, status: string): Promise<ShowCueRow> {
    try {
      const { data, error } = await supabase
        .from("show_cues")
        .update({ status, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data as ShowCueRow;
    } catch (error) {
      console.error("Failed to update show cue status:", error);
      throw error;
    }
  }
}