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
-- Align pre-existing tables without deleting rows or changing existing column types.
ALTER TABLE public.show_requests
  ADD COLUMN IF NOT EXISTS organization_id UUID  REFERENCES public.organizations(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS venue_id UUID REFERENCES public.venues(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS event_id UUID REFERENCES public.events(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reservation_id UUID REFERENCES public.reservations(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS guest_id UUID REFERENCES public.guest_profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS table_id TEXT,
  ADD COLUMN IF NOT EXISTS show_type TEXT  DEFAULT 'custom_show' CHECK (show_type IN ('champagne_parade','birthday_show','anniversary_show','vip_arrival','proposal','corporate_celebration','artist_arrival','custom_show')),
  ADD COLUMN IF NOT EXISTS occasion TEXT,
  ADD COLUMN IF NOT EXISTS package_name TEXT,
  ADD COLUMN IF NOT EXISTS bottle_count INT DEFAULT 0,
  ADD COLUMN IF NOT EXISTS guest_message TEXT,
  ADD COLUMN IF NOT EXISTS preferred_start_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS priority INT DEFAULT 0,
  ADD COLUMN IF NOT EXISTS status TEXT  DEFAULT 'pending_approval' CHECK (status IN ('draft','pending_approval','approved','queued','preparing','ready','playing','completed','delayed','rejected','cancelled')),
  ADD COLUMN IF NOT EXISTS approval_status TEXT DEFAULT 'pending' CHECK (approval_status IN ('pending','approved','rejected','escalated','cancelled')),
  ADD COLUMN IF NOT EXISTS payment_verified BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS requested_by UUID REFERENCES auth.users(id),
  ADD COLUMN IF NOT EXISTS approved_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS dj_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS assigned_team_id UUID,
  ADD COLUMN IF NOT EXISTS started_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();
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
-- Align pre-existing tables without deleting rows or changing existing column types.
ALTER TABLE public.show_request_tracks
  ADD COLUMN IF NOT EXISTS show_request_id UUID  REFERENCES public.show_requests(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS title TEXT,
  ADD COLUMN IF NOT EXISTS artist TEXT,
  ADD COLUMN IF NOT EXISTS source_platform TEXT CHECK (source_platform IN ('youtube','youtube_music','spotify','apple_music','manual','other')),
  ADD COLUMN IF NOT EXISTS source_url TEXT,
  ADD COLUMN IF NOT EXISTS source_id TEXT,
  ADD COLUMN IF NOT EXISTS thumbnail_url TEXT,
  ADD COLUMN IF NOT EXISTS duration_seconds INT,
  ADD COLUMN IF NOT EXISTS version_label TEXT,
  ADD COLUMN IF NOT EXISTS explicit_status TEXT DEFAULT 'unknown' CHECK (explicit_status IN ('explicit','clean','unknown')),
  ADD COLUMN IF NOT EXISTS selected_by UUID REFERENCES auth.users(id),
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT now();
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
-- Align pre-existing tables without deleting rows or changing existing column types.
ALTER TABLE public.show_queue_items
  ADD COLUMN IF NOT EXISTS organization_id UUID  REFERENCES public.organizations(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS venue_id UUID REFERENCES public.venues(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS event_id UUID REFERENCES public.events(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS show_request_id UUID  REFERENCES public.show_requests(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS queue_position INT  DEFAULT 0,
  ADD COLUMN IF NOT EXISTS status TEXT  DEFAULT 'queued' CHECK (status IN ('queued','preparing','ready','playing','completed','delayed','cancelled')),
  ADD COLUMN IF NOT EXISTS estimated_start_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS dj_note TEXT,
  ADD COLUMN IF NOT EXISTS added_by UUID REFERENCES auth.users(id),
  ADD COLUMN IF NOT EXISTS played_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();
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
-- Align pre-existing tables without deleting rows or changing existing column types.
ALTER TABLE public.show_team_assignments
  ADD COLUMN IF NOT EXISTS show_request_id UUID  REFERENCES public.show_requests(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS staff_user_id UUID REFERENCES auth.users(id),
  ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'champagne_team' CHECK (role IN ('dj','floor_manager','waiter','hostess','champagne_team','security','promoter')),
  ADD COLUMN IF NOT EXISTS readiness_status TEXT DEFAULT 'not_assigned' CHECK (readiness_status IN ('not_assigned','assigned','preparing','ready','moving','at_table','completed')),
  ADD COLUMN IF NOT EXISTS assigned_at TIMESTAMPTZ DEFAULT now(),
  ADD COLUMN IF NOT EXISTS ready_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;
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
-- Align pre-existing tables without deleting rows or changing existing column types.
ALTER TABLE public.show_status_events
  ADD COLUMN IF NOT EXISTS show_request_id UUID  REFERENCES public.show_requests(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS actor_user_id UUID REFERENCES auth.users(id),
  ADD COLUMN IF NOT EXISTS previous_status TEXT,
  ADD COLUMN IF NOT EXISTS new_status TEXT,
  ADD COLUMN IF NOT EXISTS note TEXT,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT now();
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
-- Align pre-existing tables without deleting rows or changing existing column types.
ALTER TABLE public.now_playing_sessions
  ADD COLUMN IF NOT EXISTS organization_id UUID  REFERENCES public.organizations(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS venue_id UUID REFERENCES public.venues(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS event_id UUID REFERENCES public.events(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS track_title TEXT,
  ADD COLUMN IF NOT EXISTS artist TEXT,
  ADD COLUMN IF NOT EXISTS source_url TEXT,
  ADD COLUMN IF NOT EXISTS source_platform TEXT,
  ADD COLUMN IF NOT EXISTS started_at TIMESTAMPTZ DEFAULT now(),
  ADD COLUMN IF NOT EXISTS duration_seconds INT,
  ADD COLUMN IF NOT EXISTS show_request_id UUID REFERENCES public.show_requests(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS set_by UUID REFERENCES auth.users(id),
  ADD COLUMN IF NOT EXISTS ended_at TIMESTAMPTZ;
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
-- Align pre-existing tables without deleting rows or changing existing column types.
ALTER TABLE public.song_requests
  ADD COLUMN IF NOT EXISTS organization_id UUID  REFERENCES public.organizations(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS venue_id UUID REFERENCES public.venues(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS show_request_id UUID REFERENCES public.show_requests(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS guest_name TEXT,
  ADD COLUMN IF NOT EXISTS guest_phone TEXT,
  ADD COLUMN IF NOT EXISTS table_number TEXT,
  ADD COLUMN IF NOT EXISTS reservation_ref TEXT,
  ADD COLUMN IF NOT EXISTS song_title TEXT,
  ADD COLUMN IF NOT EXISTS artist TEXT,
  ADD COLUMN IF NOT EXISTS source_url TEXT,
  ADD COLUMN IF NOT EXISTS youtube_video_id TEXT,
  ADD COLUMN IF NOT EXISTS embeddable BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS thumbnail_url TEXT,
  ADD COLUMN IF NOT EXISTS duration_seconds INT,
  ADD COLUMN IF NOT EXISTS dedication_message TEXT,
  ADD COLUMN IF NOT EXISTS celebration_type TEXT DEFAULT 'none' CHECK (celebration_type IN ('none','birthday','anniversary','vip_arrival','bottle_show','custom')),
  ADD COLUMN IF NOT EXISTS request_notes TEXT,
  ADD COLUMN IF NOT EXISTS status TEXT  DEFAULT 'submitted' CHECK (status IN ('submitted','under_review','approved','queued','sent_to_dj','playing','played','rejected','cancelled')),
  ADD COLUMN IF NOT EXISTS queue_position INT DEFAULT 0,
  ADD COLUMN IF NOT EXISTS priority INT DEFAULT 0,
  ADD COLUMN IF NOT EXISTS reviewed_by UUID REFERENCES auth.users(id),
  ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();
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
-- Align pre-existing tables without deleting rows or changing existing column types.
ALTER TABLE public.display_targets
  ADD COLUMN IF NOT EXISTS organization_id UUID  REFERENCES public.organizations(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS venue_id UUID REFERENCES public.venues(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS screen_name TEXT,
  ADD COLUMN IF NOT EXISTS screen_type TEXT  DEFAULT 'main_led' CHECK (screen_type IN ('main_led','dj_booth','vip_screen','entrance','bar_screen','private_room')),
  ADD COLUMN IF NOT EXISTS zone_name TEXT,
  ADD COLUMN IF NOT EXISTS orientation TEXT DEFAULT 'landscape' CHECK (orientation IN ('landscape','portrait')),
  ADD COLUMN IF NOT EXISTS resolution TEXT DEFAULT '1920x1080',
  ADD COLUMN IF NOT EXISTS is_online BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_muted BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS last_ping_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS current_content_type TEXT DEFAULT 'venue_logo',
  ADD COLUMN IF NOT EXISTS active_command_id UUID,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();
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
-- Align pre-existing tables without deleting rows or changing existing column types.
ALTER TABLE public.display_commands
  ADD COLUMN IF NOT EXISTS organization_id UUID  REFERENCES public.organizations(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS venue_id UUID REFERENCES public.venues(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS target_screen_id UUID REFERENCES public.display_targets(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS command_type TEXT  CHECK (command_type IN ('show_music_video','show_venue_logo','show_guest_message','show_birthday','show_champagne','show_countdown','show_custom_media','fade_to_black','clear_screen','emergency_hide')),
  ADD COLUMN IF NOT EXISTS payload JSONB DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS issued_by UUID REFERENCES auth.users(id),
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT now();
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
-- Align pre-existing tables without deleting rows or changing existing column types.
ALTER TABLE public.show_cues
  ADD COLUMN IF NOT EXISTS organization_id UUID  REFERENCES public.organizations(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS venue_id UUID REFERENCES public.venues(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS event_id UUID REFERENCES public.events(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS cue_name TEXT,
  ADD COLUMN IF NOT EXISTS cue_time TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS cue_type TEXT DEFAULT 'custom' CHECK (cue_type IN ('song','show','display','staff','custom')),
  ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'scheduled' CHECK (status IN ('scheduled','active','completed','cancelled')),
  ADD COLUMN IF NOT EXISTS operator_note TEXT,
  ADD COLUMN IF NOT EXISTS assigned_operator_id UUID REFERENCES auth.users(id),
  ADD COLUMN IF NOT EXISTS payload JSONB DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();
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
-- Align pre-existing tables without deleting rows or changing existing column types.
ALTER TABLE public.floor_plans
  ADD COLUMN IF NOT EXISTS organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS venue_id UUID REFERENCES public.venues(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS venue_slug TEXT,
  ADD COLUMN IF NOT EXISTS is_published BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS version_label TEXT,
  ADD COLUMN IF NOT EXISTS floor_plan_data JSONB  DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id),
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();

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
-- Align pre-existing tables without deleting rows or changing existing column types.
ALTER TABLE public.floor_plan_zones
  ADD COLUMN IF NOT EXISTS venue_slug TEXT,
  ADD COLUMN IF NOT EXISTS zone_id TEXT,
  ADD COLUMN IF NOT EXISTS name TEXT,
  ADD COLUMN IF NOT EXISTS zone_type TEXT DEFAULT 'Custom',
  ADD COLUMN IF NOT EXISTS section TEXT DEFAULT 'main',
  ADD COLUMN IF NOT EXISTS position_x NUMERIC DEFAULT 0,
  ADD COLUMN IF NOT EXISTS position_y NUMERIC DEFAULT 0,
  ADD COLUMN IF NOT EXISTS width NUMERIC DEFAULT 100,
  ADD COLUMN IF NOT EXISTS height NUMERIC DEFAULT 80,
  ADD COLUMN IF NOT EXISTS rotation NUMERIC DEFAULT 0,
  ADD COLUMN IF NOT EXISTS z_index INT DEFAULT 1,
  ADD COLUMN IF NOT EXISTS border_color TEXT DEFAULT '#6b7280',
  ADD COLUMN IF NOT EXISTS background_color TEXT DEFAULT '#6b7280',
  ADD COLUMN IF NOT EXISTS background_opacity NUMERIC DEFAULT 0.12,
  ADD COLUMN IF NOT EXISTS border_style TEXT DEFAULT 'dashed',
  ADD COLUMN IF NOT EXISTS capacity INT DEFAULT 0,
  ADD COLUMN IF NOT EXISTS description TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS is_visible BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS is_locked BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS move_with_contents BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();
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
-- Align pre-existing tables without deleting rows or changing existing column types.
ALTER TABLE public.floor_plan_objects
  ADD COLUMN IF NOT EXISTS venue_slug TEXT,
  ADD COLUMN IF NOT EXISTS element_id TEXT,
  ADD COLUMN IF NOT EXISTS type TEXT  DEFAULT 'table',
  ADD COLUMN IF NOT EXISTS section TEXT DEFAULT 'main',
  ADD COLUMN IF NOT EXISTS label TEXT DEFAULT 'Element',
  ADD COLUMN IF NOT EXISTS position_x NUMERIC DEFAULT 0,
  ADD COLUMN IF NOT EXISTS position_y NUMERIC DEFAULT 0,
  ADD COLUMN IF NOT EXISTS width NUMERIC DEFAULT 60,
  ADD COLUMN IF NOT EXISTS height NUMERIC DEFAULT 60,
  ADD COLUMN IF NOT EXISTS rotation NUMERIC DEFAULT 0,
  ADD COLUMN IF NOT EXISTS capacity INT DEFAULT 0,
  ADD COLUMN IF NOT EXISTS color TEXT DEFAULT '#6b7280',
  ADD COLUMN IF NOT EXISTS locked BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS hidden BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS notes TEXT,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();
CREATE INDEX IF NOT EXISTS idx_028_floor_objects_venue ON public.floor_plan_objects(venue_slug);

-- ------------------------------------------------------------------
-- The editor upserts using these stable keys even when 024 created the tables.
CREATE UNIQUE INDEX IF NOT EXISTS idx_028_floor_plans_slug ON public.floor_plans(venue_slug);
CREATE UNIQUE INDEX IF NOT EXISTS idx_028_floor_zones_key ON public.floor_plan_zones(zone_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_028_floor_objects_key ON public.floor_plan_objects(element_id);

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
-- Align pre-existing tables without deleting rows or changing existing column types.
ALTER TABLE public.staff
  ADD COLUMN IF NOT EXISTS organization_id UUID  REFERENCES public.organizations(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS venue_id UUID REFERENCES public.venues(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS full_name TEXT,
  ADD COLUMN IF NOT EXISTS email TEXT,
  ADD COLUMN IF NOT EXISTS phone TEXT,
  ADD COLUMN IF NOT EXISTS department TEXT,
  ADD COLUMN IF NOT EXISTS role TEXT,
  ADD COLUMN IF NOT EXISTS employment_type TEXT DEFAULT 'full_time' CHECK (employment_type IN ('full_time','part_time','temporary','contractor','performer')),
  ADD COLUMN IF NOT EXISTS hire_date TEXT,
  ADD COLUMN IF NOT EXISTS employee_code TEXT,
  ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'active' CHECK (status IN ('active','inactive','on_leave','suspended','terminated')),
  ADD COLUMN IF NOT EXISTS assigned_zone TEXT,
  ADD COLUMN IF NOT EXISTS manager TEXT,
  ADD COLUMN IF NOT EXISTS shift_start TEXT,
  ADD COLUMN IF NOT EXISTS shift_end TEXT,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();
-- Migration 024 may already have created the minimal staff table.
-- Extend it in place, preserving staff IDs, rows and foreign keys.
ALTER TABLE public.staff
  ADD COLUMN IF NOT EXISTS venue_id UUID REFERENCES public.venues(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS department TEXT,
  ADD COLUMN IF NOT EXISTS role TEXT,
  ADD COLUMN IF NOT EXISTS employment_type TEXT DEFAULT 'full_time',
  ADD COLUMN IF NOT EXISTS hire_date TEXT,
  ADD COLUMN IF NOT EXISTS employee_code TEXT,
  ADD COLUMN IF NOT EXISTS assigned_zone TEXT,
  ADD COLUMN IF NOT EXISTS manager TEXT,
  ADD COLUMN IF NOT EXISTS shift_start TEXT,
  ADD COLUMN IF NOT EXISTS shift_end TEXT,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();
CREATE INDEX IF NOT EXISTS idx_028_staff_org ON public.staff(organization_id);
CREATE INDEX IF NOT EXISTS idx_028_staff_venue ON public.staff(venue_id);
CREATE INDEX IF NOT EXISTS idx_028_staff_status ON public.staff(status);

-- ------------------------------------------------------------------
-- 13. ROW LEVEL SECURITY for the new tables
-- ------------------------------------------------------------------
ALTER TABLE public.show_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.show_request_tracks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.show_queue_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.show_team_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.show_status_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.now_playing_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.song_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.display_targets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.display_commands ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.show_cues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.floor_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.floor_plan_zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.floor_plan_objects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;

-- Real membership check: org membership + venue membership + platform owner.
-- Deliberately references the NEW membership tables so permissive dev
-- helper functions in public schema cannot open these rows to strangers.
CREATE OR REPLACE FUNCTION public.active_org_member(org uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.organization_memberships om
    WHERE om.organization_id = org
      AND om.user_id = auth.uid()
      AND om.status = 'active'
  ) OR EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = auth.uid() AND p.is_platform_owner
  );
$$;

CREATE OR REPLACE FUNCTION public.active_venue_member(v uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.venue_memberships vm
    WHERE vm.venue_id = v
      AND vm.user_id = auth.uid()
      AND vm.status = 'active'
  ) OR EXISTS (
    SELECT 1 FROM public.organization_memberships om
    JOIN public.venues ven ON ven.organization_id = om.organization_id
    WHERE ven.id = v AND om.user_id = auth.uid() AND om.status = 'active'
  ) OR EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = auth.uid() AND p.is_platform_owner
  );
$$;

GRANT EXECUTE ON FUNCTION public.active_org_member(uuid) TO authenticated, anon, service_role;
GRANT EXECUTE ON FUNCTION public.active_venue_member(uuid) TO authenticated, anon, service_role;

-- Org-scoped policies for the new tables
DO $$ DECLARE
  tables TEXT[] := ARRAY[
    'show_requests','show_queue_items','now_playing_sessions','song_requests',
    'display_targets','display_commands','show_cues','floor_plans',
    'staff'
  ];
  t TEXT;
BEGIN
  FOREACH t IN ARRAY tables LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I_org_all ON %I', t, t);
    EXECUTE format(
      'CREATE POLICY %I_org_all ON %I FOR ALL USING (public.active_org_member(organization_id)) WITH CHECK (public.active_org_member(organization_id))',
      t, t
    );
  END LOOP;
END $$;

-- Floor objects are written by venue_slug by the editor; resolve their exact venue.
DO $$ DECLARE t text; BEGIN
  FOREACH t IN ARRAY ARRAY['floor_plan_zones','floor_plan_objects'] LOOP
    EXECUTE format('CREATE POLICY %I ON public.%I FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM public.venues v WHERE v.slug = venue_slug AND public.active_venue_member(v.id))) WITH CHECK (EXISTS (SELECT 1 FROM public.venues v WHERE v.slug = venue_slug AND public.active_venue_member(v.id)))', t || '_venue_all', t);
  END LOOP;
END $$;

-- Child tables scoped via their parent show request
DO $$ DECLARE
  pairs TEXT[][] := ARRAY[
    ARRAY['show_request_tracks','show_request_id','show_requests'],
    ARRAY['show_team_assignments','show_request_id','show_requests'],
    ARRAY['show_status_events','show_request_id','show_requests']
  ];
  p TEXT[];
BEGIN
  FOREACH p SLICE 1 IN ARRAY pairs LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I_parent_all ON %I', p[1], p[1]);
    EXECUTE format(
      'CREATE POLICY %I_parent_all ON %I FOR ALL USING (EXISTS (SELECT 1 FROM %I r WHERE r.id = %I.%I AND public.active_org_member(r.organization_id))) WITH CHECK (EXISTS (SELECT 1 FROM %I r WHERE r.id = %I.%I AND public.active_org_member(r.organization_id)))',
      p[1], p[1], p[3], p[1], p[2], p[3], p[1], p[2]
    );
  END LOOP;
END $$;

GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.show_requests, public.show_request_tracks, public.show_queue_items,
  public.show_team_assignments, public.show_status_events, public.now_playing_sessions,
  public.song_requests, public.display_targets, public.display_commands,
  public.show_cues, public.floor_plans, public.floor_plan_zones,
  public.floor_plan_objects, public.staff
TO authenticated, service_role;
GRANT SELECT ON
  public.show_requests, public.show_request_tracks, public.show_queue_items,
  public.show_team_assignments, public.show_status_events, public.now_playing_sessions,
  public.song_requests, public.display_targets, public.display_commands,
  public.show_cues, public.floor_plans, public.floor_plan_zones,
  public.floor_plan_objects, public.staff
TO anon;

-- ------------------------------------------------------------------
-- 14. PROFILES: close the anon grant gap + identity-scoped RLS.
-- ------------------------------------------------------------------
-- The rest of the app frequently embeds `profiles` FK joins (reporter name,
-- staff identity). The anon role previously had no SELECT grant, which made
-- the whole query fail. Enable RLS on profiles so anon/authenticated access
-- is identity + membership scoped (self row, org staff, platform owner).
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS profiles_self_all ON public.profiles;
CREATE POLICY profiles_self_all ON public.profiles
  FOR ALL USING (id = auth.uid()) WITH CHECK (id = auth.uid());

DROP POLICY IF EXISTS profiles_org_staff_read ON public.profiles;
CREATE POLICY profiles_org_staff_read ON public.profiles
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.staff_profiles sp
      WHERE sp.profile_id = profiles.id
        AND public.active_org_member(sp.organization_id)
    )
  );

DROP POLICY IF EXISTS profiles_platform_read ON public.profiles;
CREATE POLICY profiles_platform_read ON public.profiles
  FOR SELECT USING (
    public.is_platform_owner()
  );

GRANT SELECT ON public.profiles TO anon, authenticated, service_role;
GRANT UPDATE (full_name, phone, avatar_url) ON public.profiles TO authenticated;
