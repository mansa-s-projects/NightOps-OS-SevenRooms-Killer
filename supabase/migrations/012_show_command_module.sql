-- ============================================================
-- 012_show_command_module.sql — Show Command & DJ Request Queue
-- ============================================================

-- 1. SHOW REQUESTS
CREATE TABLE IF NOT EXISTS show_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  venue_id UUID REFERENCES venues(id) ON DELETE CASCADE,
  event_id UUID REFERENCES events(id) ON DELETE SET NULL,
  reservation_id UUID REFERENCES reservations(id) ON DELETE SET NULL,
  guest_id UUID REFERENCES guest_profiles(id) ON DELETE SET NULL,
  table_id TEXT,
  show_type TEXT NOT NULL CHECK (show_type IN ('champagne_parade','birthday_show','anniversary_show','vip_arrival','proposal','corporate_celebration','artist_arrival','custom_show')),
  occasion TEXT,
  package_name TEXT,
  bottle_count INT DEFAULT 0,
  guest_message TEXT,
  preferred_start_at TIMESTAMPTZ,
  priority INT DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','pending_approval','approved','queued','preparing','ready','playing','completed','delayed','rejected','cancelled')),
  approval_status TEXT DEFAULT 'pending' CHECK (approval_status IN ('pending','approved','rejected')),
  payment_verified BOOLEAN DEFAULT false,
  requested_by UUID REFERENCES auth.users(id),
  approved_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  approved_at TIMESTAMPTZ,
  dj_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  assigned_team_id UUID,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_show_requests_org ON show_requests(organization_id);
CREATE INDEX IF NOT EXISTS idx_show_requests_venue ON show_requests(venue_id);
CREATE INDEX IF NOT EXISTS idx_show_requests_status ON show_requests(status);
CREATE INDEX IF NOT EXISTS idx_show_requests_reservation ON show_requests(reservation_id);
CREATE INDEX IF NOT EXISTS idx_show_requests_guest ON show_requests(guest_id);

-- 2. SHOW REQUEST TRACKS (songs)
CREATE TABLE IF NOT EXISTS show_request_tracks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  show_request_id UUID NOT NULL REFERENCES show_requests(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  artist TEXT NOT NULL,
  source_platform TEXT CHECK (source_platform IN ('youtube','youtube_music','spotify','apple_music','manual','other')),
  source_url TEXT,
  source_id TEXT,
  thumbnail_url TEXT,
  duration_seconds INT,
  version_label TEXT,
  explicit_status TEXT DEFAULT 'unknown' CHECK (explicit_status IN ('explicit','clean','unknown')),
  selected_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_show_tracks_request ON show_request_tracks(show_request_id);

-- 3. SHOW QUEUE ITEMS
CREATE TABLE IF NOT EXISTS show_queue_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  venue_id UUID REFERENCES venues(id) ON DELETE CASCADE,
  event_id UUID REFERENCES events(id) ON DELETE SET NULL,
  show_request_id UUID NOT NULL REFERENCES show_requests(id) ON DELETE CASCADE,
  queue_position INT NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','preparing','ready','playing','completed','delayed','cancelled')),
  estimated_start_at TIMESTAMPTZ,
  dj_note TEXT,
  added_by UUID REFERENCES auth.users(id),
  played_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_show_queue_org ON show_queue_items(organization_id);
CREATE INDEX IF NOT EXISTS idx_show_queue_venue ON show_queue_items(venue_id);
CREATE INDEX IF NOT EXISTS idx_show_queue_position ON show_queue_items(queue_position);

-- 4. SHOW TEAM ASSIGNMENTS
CREATE TABLE IF NOT EXISTS show_team_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  show_request_id UUID NOT NULL REFERENCES show_requests(id) ON DELETE CASCADE,
  staff_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('dj','floor_manager','waiter','hostess','champagne_team','security','promoter')),
  readiness_status TEXT DEFAULT 'not_assigned' CHECK (readiness_status IN ('not_assigned','assigned','preparing','ready','moving','at_table','completed')),
  assigned_at TIMESTAMPTZ DEFAULT now(),
  ready_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  UNIQUE(show_request_id, staff_user_id, role)
);
CREATE INDEX IF NOT EXISTS idx_show_team_request ON show_team_assignments(show_request_id);
CREATE INDEX IF NOT EXISTS idx_show_team_staff ON show_team_assignments(staff_user_id);

-- 5. SHOW STATUS EVENTS (timeline)
CREATE TABLE IF NOT EXISTS show_status_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  show_request_id UUID NOT NULL REFERENCES show_requests(id) ON DELETE CASCADE,
  actor_user_id UUID REFERENCES auth.users(id),
  previous_status TEXT,
  new_status TEXT NOT NULL,
  note TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_show_events_request ON show_status_events(show_request_id);
CREATE INDEX IF NOT EXISTS idx_show_events_created ON show_status_events(created_at);

-- 6. NOW PLAYING SESSIONS
CREATE TABLE IF NOT EXISTS now_playing_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  venue_id UUID REFERENCES venues(id) ON DELETE CASCADE,
  event_id UUID REFERENCES events(id) ON DELETE SET NULL,
  track_title TEXT NOT NULL,
  artist TEXT NOT NULL,
  source_url TEXT,
  source_platform TEXT,
  started_at TIMESTAMPTZ DEFAULT now(),
  duration_seconds INT,
  show_request_id UUID REFERENCES show_requests(id) ON DELETE SET NULL,
  set_by UUID REFERENCES auth.users(id),
  ended_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_now_playing_venue ON now_playing_sessions(venue_id);
CREATE INDEX IF NOT EXISTS idx_now_playing_active ON now_playing_sessions(ended_at);

-- ============================================================
-- RLS
-- ============================================================
ALTER TABLE show_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE show_request_tracks ENABLE ROW LEVEL SECURITY;
ALTER TABLE show_queue_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE show_team_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE show_status_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE now_playing_sessions ENABLE ROW LEVEL SECURITY;

DO $$ DECLARE
  tables TEXT[] := ARRAY['show_requests','show_request_tracks','show_queue_items','show_team_assignments','show_status_events','now_playing_sessions'];
  t TEXT;
BEGIN
  FOREACH t IN ARRAY tables LOOP
    -- Child tables inherit scope through their parent, not a nonexistent org column.
    -- The security recovery migration installs their parent-scoped policies.
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = t AND column_name = 'organization_id') THEN
      CONTINUE;
    END IF;
    EXECUTE format('DROP POLICY IF EXISTS %I_select ON %I', t, t);
    EXECUTE format('DROP POLICY IF EXISTS %I_insert ON %I', t, t);
    EXECUTE format('DROP POLICY IF EXISTS %I_update ON %I', t, t);
    EXECUTE format('DROP POLICY IF EXISTS %I_delete ON %I', t, t);
    EXECUTE format('CREATE POLICY %I_select ON %I FOR SELECT USING (public.is_org_member(organization_id) OR public.is_platform_owner())', t, t);
    EXECUTE format('CREATE POLICY %I_insert ON %I FOR INSERT WITH CHECK (public.is_org_member(organization_id) OR public.is_platform_owner())', t, t);
    EXECUTE format('CREATE POLICY %I_update ON %I FOR UPDATE USING (public.is_org_member(organization_id) OR public.is_platform_owner())', t, t);
    EXECUTE format('CREATE POLICY %I_delete ON %I FOR DELETE USING (public.is_org_member(organization_id) OR public.is_platform_owner())', t, t);
  END LOOP;
END $$;

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated, service_role;
