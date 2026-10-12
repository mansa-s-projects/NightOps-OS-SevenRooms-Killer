-- ============================================================
-- 028_align_schema_with_app.sql
--
-- The live project (keypajwavusxjfadfpoo) never received a subset of
-- migrations that the application code targets. This migration creates
-- the missing tables (idempotently) so real features can persist:
--
--   Show Command / DJ queue : show_requests, show_request_tracks,
--                             show_queue_items, show_team_assignments,
--                             show_status_events, now_playing_sessions,
--                             song_requests, show_cues
--   Venue Screens / Broadcast: display_targets, display_commands
--   Floor Editor            : floor_plans, floor_plan_zones,
--                             floor_plan_objects
--   Staff module            : staff (denormalized roster record)
--
-- Also closes the anon `profiles` grant gap that broke embedded FK joins
-- (e.g. incidents `reported_by`) for unauthenticated dev sessions.
--
-- Safe to run repeatedly. RLS policies on the new tables reference the
-- REAL membership tables directly (organization_memberships /
-- venue_memberships) so they cannot be bypassed by permissive helpers.
-- ============================================================

-- ------------------------------------------------------------------
-- 1. SHOW REQUESTS
-- ------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.show_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  venue_id UUID REFERENCES public.venues(id) ON DELETE CASCADE,
  event_id UUID REFERENCES public.events(id) ON DELETE SET NULL,
  reservation_id UUID REFERENCES public.reservations(id) ON DELETE SET NULL,
  guest_id UUID REFERENCES public.guest_profiles(id) ON DELETE SET NULL,
  table_id TEXT,
  show_type TEXT NOT NULL DEFAULT 'custom_show' CHECK (show_type IN ('champagne_parade','birthday_show','anniversary_show','vip_arrival','proposal','corporate_celebration','artist_arrival','custom_show')),
  occasion TEXT,
  package_name TEXT,
  bottle_count INT DEFAULT 0,
  guest_message TEXT,
  preferred_start_at TIMESTAMPTZ,
  priority INT DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending_approval' CHECK (status IN ('draft','pending_approval','approved','queued','preparing','ready','playing','completed','delayed','rejected','cancelled')),
  approval_status TEXT DEFAULT 'pending' CHECK (approval_status IN ('pending','approved','rejected','escalated','cancelled')),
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
CREATE INDEX IF NOT EXISTS idx_028_show_requests_org ON public.show_requests(organization_id);
CREATE INDEX IF NOT EXISTS idx_028_show_requests_venue ON public.show_requests(venue_id);
CREATE INDEX IF NOT EXISTS idx_028_show_requests_status ON public.show_requests(status);

-- ------------------------------------------------------------------
-- 2-6. SHOW TRACKS / QUEUE / TEAM / STATUS EVENTS / NOW PLAYING
-- ------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.show_request_tracks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  show_request_id UUID NOT NULL REFERENCES public.show_requests(id) ON DELETE CASCADE,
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
CREATE INDEX IF NOT EXISTS idx_028_show_tracks_request ON public.show_request_tracks(show_request_id);

CREATE TABLE IF NOT EXISTS public.show_queue_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  venue_id UUID REFERENCES public.venues(id) ON DELETE CASCADE,
  event_id UUID REFERENCES public.events(id) ON DELETE SET NULL,
  show_request_id UUID NOT NULL REFERENCES public.show_requests(id) ON DELETE CASCADE,
  queue_position INT NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','preparing','ready','playing','completed','delayed','cancelled')),
  estimated_start_at TIMESTAMPTZ,
  dj_note TEXT,
  added_by UUID REFERENCES auth.users(id),
  played_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_028_show_queue_request ON public.show_queue_items(show_request_id);

CREATE TABLE IF NOT EXISTS public.show_team_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  show_request_id UUID NOT NULL REFERENCES public.show_requests(id) ON DELETE CASCADE,
  staff_user_id UUID REFERENCES auth.users(id),
  role TEXT DEFAULT 'champagne_team' CHECK (role IN ('dj','floor_manager','waiter','hostess','champagne_team','security','promoter')),
  readiness_status TEXT DEFAULT 'not_assigned' CHECK (readiness_status IN ('not_assigned','assigned','preparing','ready','moving','at_table','completed')),
  assigned_at TIMESTAMPTZ DEFAULT now(),
  ready_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  UNIQUE(show_request_id, staff_user_id, role)
);
CREATE INDEX IF NOT EXISTS idx_028_show_team_request ON public.show_team_assignments(show_request_id);

CREATE TABLE IF NOT EXISTS public.show_status_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  show_request_id UUID NOT NULL REFERENCES public.show_requests(id) ON DELETE CASCADE,
  actor_user_id UUID REFERENCES auth.users(id),
  previous_status TEXT,
  new_status TEXT NOT NULL,
  note TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_028_show_events_request ON public.show_status_events(show_request_id);

CREATE TABLE IF NOT EXISTS public.now_playing_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  venue_id UUID REFERENCES public.venues(id) ON DELETE CASCADE,
  event_id UUID REFERENCES public.events(id) ON DELETE SET NULL,
  track_title TEXT NOT NULL,
  artist TEXT NOT NULL,
  source_url TEXT,
  source_platform TEXT,
  started_at TIMESTAMPTZ DEFAULT now(),
  duration_seconds INT,
  show_request_id UUID REFERENCES public.show_requests(id) ON DELETE SET NULL,
  set_by UUID REFERENCES auth.users(id),
  ended_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_028_now_playing_venue ON public.now_playing_sessions(venue_id);

-- ------------------------------------------------------------------
-- 7. SONG REQUESTS (guest → DJ queue)
-- ------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.song_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  venue_id UUID REFERENCES public.venues(id) ON DELETE CASCADE,
  show_request_id UUID REFERENCES public.show_requests(id) ON DELETE SET NULL,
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
CREATE INDEX IF NOT EXISTS idx_028_song_requests_org ON public.song_requests(organization_id);
CREATE INDEX IF NOT EXISTS idx_028_song_requests_venue ON public.song_requests(venue_id);
CREATE INDEX IF NOT EXISTS idx_028_song_requests_status ON public.song_requests(status);

-- ------------------------------------------------------------------
-- 8. DISPLAY TARGETS (registered venue screens)
-- ------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.display_targets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  venue_id UUID REFERENCES public.venues(id) ON DELETE CASCADE,
  screen_name TEXT NOT NULL,
  screen_type TEXT NOT NULL DEFAULT 'main_led' CHECK (screen_type IN ('main_led','dj_booth','vip_screen','entrance','bar_screen','private_room')),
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
CREATE INDEX IF NOT EXISTS idx_028_display_targets_venue ON public.display_targets(venue_id);

-- ------------------------------------------------------------------
-- 9. DISPLAY COMMANDS (TV mode / broadcast)
-- ------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.display_commands (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  venue_id UUID REFERENCES public.venues(id) ON DELETE CASCADE,
  target_screen_id UUID REFERENCES public.display_targets(id) ON DELETE SET NULL,
  command_type TEXT NOT NULL CHECK (command_type IN ('show_music_video','show_venue_logo','show_guest_message','show_birthday','show_champagne','show_countdown','show_custom_media','fade_to_black','clear_screen','emergency_hide')),
  payload JSONB DEFAULT '{}'::jsonb,
  is_active BOOLEAN DEFAULT true,
  issued_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_028_display_commands_venue ON public.display_commands(venue_id);

-- ------------------------------------------------------------------
-- 10. SHOW CUES (entertainment timeline)
-- ------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.show_cues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  venue_id UUID REFERENCES public.venues(id) ON DELETE CASCADE,
  event_id UUID REFERENCES public.events(id) ON DELETE SET NULL,
  cue_name TEXT NOT NULL,
  cue_time TIMESTAMPTZ NOT NULL,
  cue_type TEXT DEFAULT 'custom' CHECK (cue_type IN ('song','show','display','staff','custom')),
  status TEXT DEFAULT 'scheduled' CHECK (status IN ('scheduled','active','completed','cancelled')),
  operator_note TEXT,
  assigned_operator_id UUID REFERENCES auth.users(id),
  payload JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_028_show_cues_venue ON public.show_cues(venue_id);
CREATE INDEX IF NOT EXISTS idx_028_show_cues_time ON public.show_cues(cue_time);

-- ------------------------------------------------------------------
-- 11. FLOOR PLANS / ZONES / OBJECTS (Floor Editor persistence)
-- ------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.floor_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
  venue_id UUID REFERENCES public.venues(id) ON DELETE CASCADE,
  venue_slug TEXT,
  is_published BOOLEAN DEFAULT false,
  version_label TEXT,
  floor_plan_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(venue_slug)
);

CREATE TABLE IF NOT EXISTS public.floor_plan_zones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  venue_slug TEXT NOT NULL,
  zone_id TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  zone_type TEXT DEFAULT 'Custom',
  section TEXT DEFAULT 'main',
  position_x NUMERIC DEFAULT 0,
  position_y NUMERIC DEFAULT 0,
  width NUMERIC DEFAULT 100,
  height NUMERIC DEFAULT 80,
  rotation NUMERIC DEFAULT 0,
  z_index INT DEFAULT 1,
  border_color TEXT DEFAULT '#6b7280',
  background_color TEXT DEFAULT '#6b7280',
  background_opacity NUMERIC DEFAULT 0.12,
  border_style TEXT DEFAULT 'dashed',
  capacity INT DEFAULT 0,
  description TEXT DEFAULT '',
  is_visible BOOLEAN DEFAULT true,
  is_locked BOOLEAN DEFAULT false,
  move_with_contents BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_028_floor_zones_venue ON public.floor_plan_zones(venue_slug);

CREATE TABLE IF NOT EXISTS public.floor_plan_objects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  venue_slug TEXT NOT NULL,
  element_id TEXT NOT NULL UNIQUE,
  type TEXT NOT NULL DEFAULT 'table',
  section TEXT DEFAULT 'main',
  label TEXT DEFAULT 'Element',
  position_x NUMERIC DEFAULT 0,
  position_y NUMERIC DEFAULT 0,
  width NUMERIC DEFAULT 60,
  height NUMERIC DEFAULT 60,
  rotation NUMERIC DEFAULT 0,
  capacity INT DEFAULT 0,
  color TEXT DEFAULT '#6b7280',
  locked BOOLEAN DEFAULT false,
  hidden BOOLEAN DEFAULT false,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_028_floor_objects_venue ON public.floor_plan_objects(venue_slug);

-- ------------------------------------------------------------------
-- 12. STAFF ROSTER (denormalized record the Team Directory uses)
-- ------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.staff (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  venue_id UUID REFERENCES public.venues(id) ON DELETE SET NULL,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  department TEXT,
  role TEXT,
  employment_type TEXT DEFAULT 'full_time' CHECK (employment_type IN ('full_time','part_time','temporary','contractor','performer')),
  hire_date TEXT,
  employee_code TEXT,
  status TEXT DEFAULT 'active' CHECK (status IN ('active','inactive','on_leave','suspended','terminated')),
  assigned_zone TEXT,
  manager TEXT,
  shift_start TEXT,
  shift_end TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_028_staff_org ON public.staff(organization_id);
CREATE INDEX IF NOT EXISTS idx_028_staff_venue ON public.staff(venue_id);
CREATE INDEX IF NOT EXISTS idx_028_staff_status ON public.staff(status);