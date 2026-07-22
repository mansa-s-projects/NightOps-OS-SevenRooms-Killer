-- ============================================================
-- 015_nightops_os_god_mode_core.sql — Display Pairing, ISO 3166 Flags & Idle Configs
-- ============================================================

-- 1. DISPLAY PAIRINGS TABLE (Secure Screen Device Pairing & Heartbeats)
CREATE TABLE IF NOT EXISTS display_pairings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  venue_id UUID REFERENCES venues(id) ON DELETE CASCADE,
  screen_name TEXT NOT NULL,
  screen_type TEXT NOT NULL DEFAULT 'main_led' CHECK (screen_type IN ('main_led','dj_booth','vip_screen','entrance','bar_screen','private_room')),
  zone_name TEXT DEFAULT 'Main Stage',
  pairing_code TEXT NOT NULL,
  auth_token TEXT DEFAULT gen_random_uuid()::text,
  is_authorized BOOLEAN DEFAULT true,
  status TEXT DEFAULT 'connected' CHECK (status IN ('connected','reconnecting','offline','standby','error')),
  last_heartbeat_at TIMESTAMPTZ DEFAULT now(),
  orientation TEXT DEFAULT 'landscape' CHECK (orientation IN ('landscape','portrait')),
  resolution TEXT DEFAULT '1920x1080',
  current_content_type TEXT DEFAULT 'venue_loop',
  active_command_id UUID,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_display_pairings_venue ON display_pairings(venue_id);
CREATE INDEX IF NOT EXISTS idx_display_pairings_code ON display_pairings(pairing_code);

-- 2. VENUE IDLE CONFIGURATIONS TABLE (Ambient Loop & Idle Experience Assets)
CREATE TABLE IF NOT EXISTS venue_idle_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  venue_id UUID REFERENCES venues(id) ON DELETE CASCADE UNIQUE,
  logo_animation_url TEXT,
  ambient_video_url TEXT,
  headline_dj_name TEXT,
  headline_dj_artwork TEXT,
  upcoming_event_title TEXT,
  upcoming_event_time TIMESTAMPTZ,
  brand_loop_enabled BOOLEAN DEFAULT true,
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_venue_idle_configs_venue ON venue_idle_configs(venue_id);

-- 3. ADD ISO 3166 COUNTRY CODE & PRIVACY LEVEL TO SONG REQUESTS & SHOW REQUESTS
ALTER TABLE song_requests ADD COLUMN IF NOT EXISTS guest_country_code TEXT DEFAULT 'AE';
ALTER TABLE song_requests ADD COLUMN IF NOT EXISTS privacy_level TEXT DEFAULT 'screen_approved' CHECK (privacy_level IN ('internal_only','staff_only','screen_approved','never_public'));

ALTER TABLE show_requests ADD COLUMN IF NOT EXISTS guest_country_code TEXT DEFAULT 'AE';
ALTER TABLE show_requests ADD COLUMN IF NOT EXISTS privacy_level TEXT DEFAULT 'screen_approved' CHECK (privacy_level IN ('internal_only','staff_only','screen_approved','never_public'));

-- ============================================================
-- PAIRING & HEARTBEAT RPC FUNCTIONS
-- ============================================================

-- A. Register Screen Pairing
CREATE OR REPLACE FUNCTION register_screen_pairing(
  p_venue_id UUID,
  p_org_id UUID,
  p_pairing_code TEXT,
  p_screen_name TEXT DEFAULT 'Venue Screen'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_pairing RECORD;
BEGIN
  INSERT INTO display_pairings (
    organization_id, venue_id, screen_name, pairing_code, is_authorized, status, last_heartbeat_at
  ) VALUES (
    p_org_id, p_venue_id, p_screen_name, p_pairing_code, true, 'connected', now()
  ) RETURNING * INTO v_pairing;

  RETURN jsonb_build_object('success', true, 'pairing_id', v_pairing.id, 'auth_token', v_pairing.auth_token, 'screen_name', v_pairing.screen_name);
END;
$$;

-- B. Heartbeat Screen (Update device connection state)
CREATE OR REPLACE FUNCTION heartbeat_screen(
  p_pairing_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_last_hb TIMESTAMPTZ;
  v_seconds DOUBLE PRECISION;
  v_status TEXT;
BEGIN
  SELECT last_heartbeat_at INTO v_last_hb FROM display_pairings WHERE id = p_pairing_id;

  UPDATE display_pairings
  SET last_heartbeat_at = now(), status = 'connected'
  WHERE id = p_pairing_id;

  RETURN jsonb_build_object('success', true, 'status', 'connected', 'last_ping', now());
END;
$$;

-- RLS POLICIES
ALTER TABLE display_pairings ENABLE ROW LEVEL SECURITY;
ALTER TABLE venue_idle_configs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS display_pairings_all ON display_pairings;
CREATE POLICY display_pairings_all ON display_pairings FOR ALL USING (true);

DROP POLICY IF EXISTS venue_idle_all ON venue_idle_configs;
CREATE POLICY venue_idle_all ON venue_idle_configs FOR ALL USING (true);

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated, service_role, anon;
