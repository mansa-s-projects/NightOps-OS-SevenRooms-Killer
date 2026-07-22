-- ============================================================
-- 014_show_command_god_mode.sql — Intercom, Heartbeats & Concurrency RPCs
-- ============================================================

-- 1. INTERCOM MESSAGES TABLE
CREATE TABLE IF NOT EXISTS intercom_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  venue_id UUID REFERENCES venues(id) ON DELETE CASCADE,
  sender_name TEXT NOT NULL,
  sender_role TEXT NOT NULL,
  recipient_role TEXT NOT NULL DEFAULT 'all' CHECK (recipient_role IN ('all','dj','show_manager','floor_manager','champagne_team','security','promoter','host','waiter')),
  message_text TEXT NOT NULL,
  is_urgent BOOLEAN DEFAULT false,
  table_number TEXT,
  reservation_ref TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_intercom_venue ON intercom_messages(venue_id);
CREATE INDEX IF NOT EXISTS idx_intercom_urgent ON intercom_messages(is_urgent);

-- 2. INTERCOM ACKNOWLEDGEMENTS TABLE
CREATE TABLE IF NOT EXISTS intercom_acknowledgements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID NOT NULL REFERENCES intercom_messages(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  user_name TEXT,
  acknowledged_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(message_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_intercom_ack_msg ON intercom_acknowledgements(message_id);

-- 3. DISPLAY DEVICES TABLE (Physical Screen Registration & Heartbeats)
CREATE TABLE IF NOT EXISTS display_devices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  venue_id UUID REFERENCES venues(id) ON DELETE CASCADE,
  device_name TEXT NOT NULL,
  screen_type TEXT NOT NULL DEFAULT 'main_led',
  pairing_code TEXT,
  is_authorized BOOLEAN DEFAULT true,
  status TEXT DEFAULT 'online' CHECK (status IN ('online','standby','offline','error')),
  last_heartbeat_at TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_display_devices_venue ON display_devices(venue_id);

-- ============================================================
-- ATOMIC CONCURRENCY RPC FUNCTIONS
-- ============================================================

-- A. Promote Next Song (Atomic Next Song Promotion)
CREATE OR REPLACE FUNCTION promote_next_song(
  p_venue_id UUID,
  p_org_id UUID,
  p_user_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_next_song RECORD;
  v_new_session RECORD;
BEGIN
  -- End current session if active
  UPDATE now_playing_sessions
  SET ended_at = now()
  WHERE venue_id = p_venue_id AND ended_at IS NULL;

  -- Select next queued song request
  SELECT * INTO v_next_song
  FROM song_requests
  WHERE venue_id = p_venue_id
    AND organization_id = p_org_id
    AND status IN ('approved','queued','sent_to_dj')
  ORDER BY priority DESC, queue_position ASC, created_at ASC
  LIMIT 1
  FOR UPDATE;

  IF v_next_song.id IS NOT NULL THEN
    -- Update song status to playing
    UPDATE song_requests
    SET status = 'playing', updated_at = now()
    WHERE id = v_next_song.id;

    -- Create new Now Playing Session
    INSERT INTO now_playing_sessions (
      organization_id, venue_id, track_title, artist, source_url, source_platform, started_at, set_by
    ) VALUES (
      p_org_id, p_venue_id, v_next_song.song_title, v_next_song.artist, v_next_song.source_url, 'youtube', now(), p_user_id
    ) RETURNING * INTO v_new_session;

    RETURN jsonb_build_object('success', true, 'promoted', true, 'song_title', v_next_song.song_title, 'artist', v_next_song.artist);
  ELSE
    RETURN jsonb_build_object('success', true, 'promoted', false, 'message', 'No approved songs in queue');
  END IF;
END;
$$;

-- B. Dispatch Display Trigger (Atomic Display Trigger Dispatch)
CREATE OR REPLACE FUNCTION dispatch_display_trigger(
  p_venue_id UUID,
  p_org_id UUID,
  p_command_type TEXT,
  p_payload JSONB DEFAULT '{}'::jsonb,
  p_user_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_cmd RECORD;
BEGIN
  -- Deactivate existing active commands for venue
  UPDATE display_commands
  SET is_active = false
  WHERE venue_id = p_venue_id AND is_active = true;

  -- Insert new active command
  INSERT INTO display_commands (
    organization_id, venue_id, command_type, payload, is_active, issued_by
  ) VALUES (
    p_org_id, p_venue_id, p_command_type, p_payload, true, p_user_id
  ) RETURNING * INTO v_cmd;

  -- Log audit record
  INSERT INTO show_audit_logs (
    organization_id, venue_id, action_type, entity_type, entity_id, details, performed_by
  ) VALUES (
    p_org_id, p_venue_id, 'display_trigger', 'display_commands', v_cmd.id, jsonb_build_object('command_type', p_command_type), p_user_id
  );

  RETURN jsonb_build_object('success', true, 'command_id', v_cmd.id, 'command_type', p_command_type);
END;
$$;

-- RLS POLICIES
ALTER TABLE intercom_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE intercom_acknowledgements ENABLE ROW LEVEL SECURITY;
ALTER TABLE display_devices ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS intercom_all ON intercom_messages;
CREATE POLICY intercom_all ON intercom_messages FOR ALL USING (true);

DROP POLICY IF EXISTS intercom_ack_all ON intercom_acknowledgements;
CREATE POLICY intercom_ack_all ON intercom_acknowledgements FOR ALL USING (true);

DROP POLICY IF EXISTS display_devices_all ON display_devices;
CREATE POLICY display_devices_all ON display_devices FOR ALL USING (true);

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated, service_role, anon;
