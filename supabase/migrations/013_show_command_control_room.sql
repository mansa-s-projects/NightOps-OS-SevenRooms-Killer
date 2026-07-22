-- ============================================================
-- 013_show_command_control_room.sql — Live Control Room & Media Schema
-- ============================================================

-- 1. SONG REQUESTS (Guest & DJ Song Requests Queue)
CREATE TABLE IF NOT EXISTS song_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  venue_id UUID REFERENCES venues(id) ON DELETE CASCADE,
  show_request_id UUID REFERENCES show_requests(id) ON DELETE SET NULL,
  guest_name TEXT NOT NULL,
  guest_phone TEXT,
  table_number TEXT,
  reservation_ref TEXT,
  song_title TEXT NOT NULL,
  artist TEXT NOT NULL,
  source_url TEXT,
  youtube_video_id TEXT,
  embeddable BOOLEAN DEFAULT true,
  thumbnail_url TEXT,
  duration_seconds INT,
  dedication_message TEXT,
  celebration_type TEXT DEFAULT 'none' CHECK (celebration_type IN ('none','birthday','anniversary','vip_arrival','bottle_show','custom')),
  request_notes TEXT,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted','under_review','approved','queued','sent_to_dj','playing','played','rejected','cancelled')),
  queue_position INT DEFAULT 0,
  priority INT DEFAULT 0,
  reviewed_by UUID REFERENCES auth.users(id),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_song_requests_org ON song_requests(organization_id);
CREATE INDEX IF NOT EXISTS idx_song_requests_venue ON song_requests(venue_id);
CREATE INDEX IF NOT EXISTS idx_song_requests_status ON song_requests(status);
CREATE INDEX IF NOT EXISTS idx_song_requests_position ON song_requests(queue_position);

-- 2. DISPLAY TARGETS (Registered Multi-Screen Displays)
CREATE TABLE IF NOT EXISTS display_targets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  venue_id UUID REFERENCES venues(id) ON DELETE CASCADE,
  screen_name TEXT NOT NULL,
  screen_type TEXT NOT NULL CHECK (screen_type IN ('main_led','dj_booth','vip_screen','entrance','bar_screen','private_room')),
  zone_name TEXT,
  orientation TEXT DEFAULT 'landscape' CHECK (orientation IN ('landscape','portrait')),
  resolution TEXT DEFAULT '1920x1080',
  is_online BOOLEAN DEFAULT false,
  is_muted BOOLEAN DEFAULT false,
  last_ping_at TIMESTAMPTZ,
  current_content_type TEXT DEFAULT 'venue_logo',
  active_command_id UUID,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_display_targets_venue ON display_targets(venue_id);

-- 3. DISPLAY COMMANDS (Live Commands for TV Mode & Displays)
CREATE TABLE IF NOT EXISTS display_commands (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  venue_id UUID REFERENCES venues(id) ON DELETE CASCADE,
  target_screen_id UUID REFERENCES display_targets(id) ON DELETE SET NULL,
  command_type TEXT NOT NULL CHECK (command_type IN ('show_music_video','show_venue_logo','show_guest_message','show_birthday','show_champagne','show_countdown','show_custom_media','fade_to_black','clear_screen','emergency_hide')),
  payload JSONB DEFAULT '{}'::jsonb,
  is_active BOOLEAN DEFAULT true,
  issued_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_display_commands_venue ON display_commands(venue_id);
CREATE INDEX IF NOT EXISTS idx_display_commands_active ON display_commands(is_active);

-- 4. SHOW CUES (Entertainment Timeline)
CREATE TABLE IF NOT EXISTS show_cues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  venue_id UUID REFERENCES venues(id) ON DELETE CASCADE,
  cue_title TEXT NOT NULL,
  cue_type TEXT NOT NULL CHECK (cue_type IN ('dj_opening','vip_entrance','birthday_show','champagne_parade','headline_dj','anniversary','closing_set','custom')),
  scheduled_time TIMESTAMPTZ NOT NULL,
  duration_minutes INT DEFAULT 15,
  table_number TEXT,
  guest_name TEXT,
  promoter_name TEXT,
  lighting_cue TEXT,
  screen_cue TEXT,
  dj_cue TEXT,
  status TEXT DEFAULT 'scheduled' CHECK (status IN ('scheduled','preparing','live','completed','delayed','cancelled')),
  assigned_staff TEXT[],
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_show_cues_venue ON show_cues(venue_id);
CREATE INDEX IF NOT EXISTS idx_show_cues_scheduled ON show_cues(scheduled_time);

-- 5. SHOW AUDIT LOGS
CREATE TABLE IF NOT EXISTS show_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  venue_id UUID REFERENCES venues(id) ON DELETE CASCADE,
  action_type TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  details JSONB DEFAULT '{}'::jsonb,
  performed_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_show_audit_venue ON show_audit_logs(venue_id);

-- ============================================================
-- RLS POLICIES
-- ============================================================
ALTER TABLE song_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE display_targets ENABLE ROW LEVEL SECURITY;
ALTER TABLE display_commands ENABLE ROW LEVEL SECURITY;
ALTER TABLE show_cues ENABLE ROW LEVEL SECURITY;
ALTER TABLE show_audit_logs ENABLE ROW LEVEL SECURITY;

-- Allow public to INSERT song requests (guest QR form)
DROP POLICY IF EXISTS song_requests_guest_insert ON song_requests;
CREATE POLICY song_requests_guest_insert ON song_requests FOR INSERT WITH CHECK (true);

-- Allow public to SELECT public song requests by venue
DROP POLICY IF EXISTS song_requests_public_select ON song_requests;
CREATE POLICY song_requests_public_select ON song_requests FOR SELECT USING (true);

-- Staff RLS Policies
DO $$ DECLARE
  tables TEXT[] := ARRAY['song_requests','display_targets','display_commands','show_cues','show_audit_logs'];
  t TEXT;
BEGIN
  FOREACH t IN ARRAY tables LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I_staff_all ON %I', t, t);
    EXECUTE format('CREATE POLICY %I_staff_all ON %I FOR ALL USING (public.is_org_member(organization_id) OR public.is_platform_owner())', t, t);
  END LOOP;
END $$;

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated, service_role, anon;
