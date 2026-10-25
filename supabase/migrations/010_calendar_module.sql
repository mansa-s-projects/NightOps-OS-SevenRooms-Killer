-- ============================================================
-- 010_calendar_module.sql — NightOps Calendar & Booking System
-- ============================================================

-- 1. CALENDAR GROUPS
CREATE TABLE IF NOT EXISTS calendar_groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  venue_id UUID REFERENCES venues(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  sort_order INT DEFAULT 0,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_calendar_groups_org ON calendar_groups(organization_id);
CREATE INDEX IF NOT EXISTS idx_calendar_groups_venue ON calendar_groups(venue_id);

-- 2. BOOKING CALENDARS
CREATE TABLE IF NOT EXISTS booking_calendars (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  venue_id UUID REFERENCES venues(id) ON DELETE CASCADE,
  group_id UUID REFERENCES calendar_groups(id) ON DELETE SET NULL,
  owner_user_id UUID REFERENCES auth.users(id),
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  internal_description TEXT,
  public_description TEXT,
  calendar_type TEXT CHECK (calendar_type IN ('service_booking','guest_appointment','venue_tour','private_event','table_consultation','staff_meeting','room_booking','equipment_booking','custom')),
  timezone TEXT DEFAULT 'Asia/Dubai',
  default_duration_minutes INT DEFAULT 60,
  minimum_duration_minutes INT DEFAULT 30,
  maximum_duration_minutes INT DEFAULT 480,
  slot_interval_minutes INT DEFAULT 30,
  buffer_before_minutes INT DEFAULT 0,
  buffer_after_minutes INT DEFAULT 0,
  minimum_notice_minutes INT DEFAULT 120,
  maximum_advance_days INT DEFAULT 90,
  capacity_per_slot INT DEFAULT 1,
  maximum_attendees INT DEFAULT 100,
  auto_confirm BOOLEAN DEFAULT false,
  require_approval BOOLEAN DEFAULT false,
  cancellation_allowed BOOLEAN DEFAULT true,
  cancellation_cutoff_minutes INT DEFAULT 240,
  rescheduling_allowed BOOLEAN DEFAULT true,
  rescheduling_cutoff_minutes INT DEFAULT 120,
  require_phone BOOLEAN DEFAULT true,
  require_email BOOLEAN DEFAULT false,
  require_guest_notes BOOLEAN DEFAULT false,
  public_enabled BOOLEAN DEFAULT false,
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft','published','archived','disabled')),
  color TEXT DEFAULT '#d8aa55',
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  UNIQUE(venue_id, slug)
);
CREATE INDEX IF NOT EXISTS idx_booking_calendars_org ON booking_calendars(organization_id);
CREATE INDEX IF NOT EXISTS idx_booking_calendars_venue ON booking_calendars(venue_id);
CREATE INDEX IF NOT EXISTS idx_booking_calendars_slug ON booking_calendars(venue_id, slug);
CREATE INDEX IF NOT EXISTS idx_booking_calendars_status ON booking_calendars(status);

-- 3. AVAILABILITY SCHEDULES
CREATE TABLE IF NOT EXISTS availability_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  venue_id UUID REFERENCES venues(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  timezone TEXT DEFAULT 'Asia/Dubai',
  is_default BOOLEAN DEFAULT false,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_avail_sched_org ON availability_schedules(organization_id);
CREATE INDEX IF NOT EXISTS idx_avail_sched_venue ON availability_schedules(venue_id);

-- 4. AVAILABILITY RULES (weekly hours)
CREATE TABLE IF NOT EXISTS availability_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  schedule_id UUID NOT NULL REFERENCES availability_schedules(id) ON DELETE CASCADE,
  day_of_week INT NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  is_available BOOLEAN DEFAULT true,
  sort_order INT DEFAULT 0,
  CONSTRAINT valid_time_range CHECK (start_time < end_time)
);
CREATE INDEX IF NOT EXISTS idx_avail_rules_schedule ON availability_rules(schedule_id);

-- 5. AVAILABILITY OVERRIDES (date-specific)
CREATE TABLE IF NOT EXISTS availability_overrides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  schedule_id UUID NOT NULL REFERENCES availability_schedules(id) ON DELETE CASCADE,
  override_date DATE NOT NULL,
  start_time TIME,
  end_time TIME,
  is_available BOOLEAN DEFAULT true,
  reason TEXT,
  UNIQUE(schedule_id, override_date)
);
CREATE INDEX IF NOT EXISTS idx_avail_overrides_schedule ON availability_overrides(schedule_id);
CREATE INDEX IF NOT EXISTS idx_avail_overrides_date ON availability_overrides(override_date);

-- 6. CALENDAR <-> SCHEDULE ASSIGNMENTS
CREATE TABLE IF NOT EXISTS calendar_schedule_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  calendar_id UUID NOT NULL REFERENCES booking_calendars(id) ON DELETE CASCADE,
  schedule_id UUID NOT NULL REFERENCES availability_schedules(id) ON DELETE CASCADE,
  staff_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  UNIQUE(calendar_id, schedule_id, staff_user_id)
);
CREATE INDEX IF NOT EXISTS idx_cal_sched_cal ON calendar_schedule_assignments(calendar_id);
CREATE INDEX IF NOT EXISTS idx_cal_sched_staff ON calendar_schedule_assignments(staff_user_id);

-- 7. BOOKING SERVICES
CREATE TABLE IF NOT EXISTS booking_services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  venue_id UUID REFERENCES venues(id) ON DELETE CASCADE,
  calendar_id UUID REFERENCES booking_calendars(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  slug TEXT,
  description TEXT,
  category TEXT,
  duration_minutes INT DEFAULT 60,
  price NUMERIC(12,2) DEFAULT 0,
  currency TEXT DEFAULT 'AED',
  deposit_amount NUMERIC(12,2) DEFAULT 0,
  capacity INT DEFAULT 1,
  status TEXT DEFAULT 'active' CHECK (status IN ('active','inactive','archived')),
  public_enabled BOOLEAN DEFAULT false,
  cover_image_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_booking_services_org ON booking_services(organization_id);
CREATE INDEX IF NOT EXISTS idx_booking_services_venue ON booking_services(venue_id);
CREATE INDEX IF NOT EXISTS idx_booking_services_cal ON booking_services(calendar_id);

-- 8. BOOKABLE ROOMS
CREATE TABLE IF NOT EXISTS bookable_rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  venue_id UUID REFERENCES venues(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  capacity INT DEFAULT 0,
  location TEXT,
  status TEXT DEFAULT 'active' CHECK (status IN ('active','maintenance','inactive')),
  setup_minutes INT DEFAULT 15,
  cleanup_minutes INT DEFAULT 15,
  public_enabled BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_bookable_rooms_org ON bookable_rooms(organization_id);
CREATE INDEX IF NOT EXISTS idx_bookable_rooms_venue ON bookable_rooms(venue_id);

-- 9. BOOKABLE EQUIPMENT
CREATE TABLE IF NOT EXISTS bookable_equipment (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  venue_id UUID REFERENCES venues(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT,
  total_quantity INT DEFAULT 1,
  status TEXT DEFAULT 'available' CHECK (status IN ('available','maintenance','retired')),
  setup_minutes INT DEFAULT 10,
  cleanup_minutes INT DEFAULT 5,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_bookable_equip_org ON bookable_equipment(organization_id);
CREATE INDEX IF NOT EXISTS idx_bookable_equip_venue ON bookable_equipment(venue_id);

-- 10. CALENDAR BOOKINGS (core)
CREATE TABLE IF NOT EXISTS calendar_bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  venue_id UUID REFERENCES venues(id) ON DELETE CASCADE,
  calendar_id UUID REFERENCES booking_calendars(id) ON DELETE SET NULL,
  service_id UUID REFERENCES booking_services(id) ON DELETE SET NULL,
  room_id UUID REFERENCES bookable_rooms(id) ON DELETE SET NULL,
  reservation_id UUID REFERENCES reservations(id) ON DELETE SET NULL,
  event_id UUID REFERENCES events(id) ON DELETE SET NULL,
  guest_id UUID REFERENCES guest_profiles(id) ON DELETE SET NULL,
  assigned_staff_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  booking_reference TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','confirmed','tentative','checked_in','completed','cancelled','no_show','blocked')),
  source TEXT DEFAULT 'internal' CHECK (source IN ('internal','public','instagram','whatsapp','website','email','phone','walk_in','other')),
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ NOT NULL,
  timezone TEXT DEFAULT 'Asia/Dubai',
  attendee_count INT DEFAULT 1,
  guest_first_name TEXT,
  guest_last_name TEXT,
  guest_email TEXT,
  guest_phone TEXT,
  guest_whatsapp TEXT,
  public_notes TEXT,
  internal_notes TEXT,
  payment_status TEXT DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid','deposit','paid','refunded','cancelled')),
  payment_amount NUMERIC(12,2) DEFAULT 0,
  currency TEXT DEFAULT 'AED',
  confirmation_token TEXT,
  cancellation_token TEXT,
  reschedule_token TEXT,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  cancelled_at TIMESTAMPTZ,
  CONSTRAINT valid_time_range CHECK (ends_at > starts_at)
);
CREATE INDEX IF NOT EXISTS idx_cal_bookings_org ON calendar_bookings(organization_id);
CREATE INDEX IF NOT EXISTS idx_cal_bookings_venue ON calendar_bookings(venue_id);
CREATE INDEX IF NOT EXISTS idx_cal_bookings_cal ON calendar_bookings(calendar_id);
CREATE INDEX IF NOT EXISTS idx_cal_bookings_starts ON calendar_bookings(starts_at);
CREATE INDEX IF NOT EXISTS idx_cal_bookings_ends ON calendar_bookings(ends_at);
CREATE INDEX IF NOT EXISTS idx_cal_bookings_status ON calendar_bookings(status);
CREATE INDEX IF NOT EXISTS idx_cal_bookings_guest ON calendar_bookings(guest_id);
CREATE INDEX IF NOT EXISTS idx_cal_bookings_staff ON calendar_bookings(assigned_staff_user_id);
CREATE INDEX IF NOT EXISTS idx_cal_bookings_room ON calendar_bookings(room_id);
CREATE INDEX IF NOT EXISTS idx_cal_bookings_ref ON calendar_bookings(booking_reference);
CREATE INDEX IF NOT EXISTS idx_cal_bookings_tokens ON calendar_bookings(confirmation_token, cancellation_token, reschedule_token);

-- 11. BOOKING EQUIPMENT ALLOCATIONS
CREATE TABLE IF NOT EXISTS booking_equipment_allocations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES calendar_bookings(id) ON DELETE CASCADE,
  equipment_id UUID NOT NULL REFERENCES bookable_equipment(id) ON DELETE CASCADE,
  quantity INT DEFAULT 1,
  UNIQUE(booking_id, equipment_id)
);
CREATE INDEX IF NOT EXISTS idx_booking_eq_booking ON booking_equipment_allocations(booking_id);

-- 12. BOOKING FORM FIELDS
CREATE TABLE IF NOT EXISTS booking_form_fields (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  calendar_id UUID NOT NULL REFERENCES booking_calendars(id) ON DELETE CASCADE,
  field_type TEXT NOT NULL CHECK (field_type IN ('text','email','phone','number','select','multi_select','date','textarea','checkbox','file')),
  field_key TEXT NOT NULL,
  label TEXT NOT NULL,
  placeholder TEXT,
  help_text TEXT,
  required BOOLEAN DEFAULT false,
  options_json JSONB,
  validation_json JSONB,
  sort_order INT DEFAULT 0,
  active BOOLEAN DEFAULT true,
  UNIQUE(calendar_id, field_key)
);
CREATE INDEX IF NOT EXISTS idx_booking_form_fields_cal ON booking_form_fields(calendar_id);

-- 13. BOOKING FORM RESPONSES
CREATE TABLE IF NOT EXISTS booking_form_responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES calendar_bookings(id) ON DELETE CASCADE,
  field_id UUID NOT NULL REFERENCES booking_form_fields(id) ON DELETE CASCADE,
  response_json JSONB,
  UNIQUE(booking_id, field_id)
);

-- 14. BOOKING NOTIFICATIONS
CREATE TABLE IF NOT EXISTS booking_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES calendar_bookings(id) ON DELETE CASCADE,
  notification_type TEXT NOT NULL CHECK (notification_type IN ('confirmation','reminder','cancellation','reschedule','staff_assignment','approval_needed','conflict')),
  channel TEXT NOT NULL CHECK (channel IN ('email','whatsapp','internal','sms')),
  recipient TEXT,
  scheduled_for TIMESTAMPTZ,
  sent_at TIMESTAMPTZ,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending','sent','failed','skipped')),
  error_message TEXT
);
CREATE INDEX IF NOT EXISTS idx_booking_notif_booking ON booking_notifications(booking_id);
CREATE INDEX IF NOT EXISTS idx_booking_notif_status ON booking_notifications(status);

-- 15. CALENDAR CONNECTIONS (external calendar sync)
CREATE TABLE IF NOT EXISTS calendar_connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  venue_id UUID REFERENCES venues(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('google','outlook','apple','ics','caldav')),
  external_calendar_id TEXT,
  access_token_encrypted TEXT,
  refresh_token_encrypted TEXT,
  expires_at TIMESTAMPTZ,
  sync_direction TEXT DEFAULT 'import' CHECK (sync_direction IN ('import','export','bidirectional')),
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_cal_connections_org ON calendar_connections(organization_id);
CREATE INDEX IF NOT EXISTS idx_cal_connections_user ON calendar_connections(user_id);

-- 16. CALENDAR AUDIT LOGS
CREATE TABLE IF NOT EXISTS calendar_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  venue_id UUID REFERENCES venues(id) ON DELETE CASCADE,
  calendar_id UUID REFERENCES booking_calendars(id) ON DELETE SET NULL,
  booking_id UUID REFERENCES calendar_bookings(id) ON DELETE SET NULL,
  actor_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  before_json JSONB,
  after_json JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_cal_audit_org ON calendar_audit_logs(organization_id);
CREATE INDEX IF NOT EXISTS idx_cal_audit_cal ON calendar_audit_logs(calendar_id);
CREATE INDEX IF NOT EXISTS idx_cal_audit_booking ON calendar_audit_logs(booking_id);

-- ============================================================
-- RLS — Enable on all tables
-- ============================================================
ALTER TABLE calendar_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE booking_calendars ENABLE ROW LEVEL SECURITY;
ALTER TABLE availability_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE availability_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE availability_overrides ENABLE ROW LEVEL SECURITY;
ALTER TABLE calendar_schedule_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE booking_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookable_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookable_equipment ENABLE ROW LEVEL SECURITY;
ALTER TABLE calendar_bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE booking_equipment_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE booking_form_fields ENABLE ROW LEVEL SECURITY;
ALTER TABLE booking_form_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE booking_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE calendar_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE calendar_audit_logs ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- RLS POLICIES — Org-scoped read/write for authenticated users
-- Each table gets: org_member SELECT, platform_owner all, org_member INSERT/UPDATE/DELETE with ownership
-- ============================================================

DO $$ DECLARE
  tables TEXT[] := ARRAY['calendar_groups','booking_calendars','availability_schedules','availability_rules','availability_overrides','calendar_schedule_assignments','booking_services','bookable_rooms','bookable_equipment','calendar_bookings','booking_equipment_allocations','booking_form_fields','booking_form_responses','booking_notifications','calendar_connections','calendar_audit_logs'];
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

    EXECUTE format('CREATE POLICY %I_select ON %I FOR SELECT USING (
      public.is_org_member(organization_id) OR public.is_platform_owner()
    )', t, t);

    EXECUTE format('CREATE POLICY %I_insert ON %I FOR INSERT WITH CHECK (
      public.is_org_member(organization_id) OR public.is_platform_owner()
    )', t, t);

    EXECUTE format('CREATE POLICY %I_update ON %I FOR UPDATE USING (
      public.is_org_member(organization_id) OR public.is_platform_owner()
    )', t, t);

    EXECUTE format('CREATE POLICY %I_delete ON %I FOR DELETE USING (
      public.is_org_member(organization_id) OR public.is_platform_owner()
    )', t, t);
  END LOOP;
END $$;

-- Calendar_bookings also needs anon/policy for public booking tokens
DROP POLICY IF EXISTS calendar_bookings_public_select ON calendar_bookings;
CREATE POLICY calendar_bookings_public_select ON calendar_bookings
  FOR SELECT USING (
    public.is_org_member(organization_id) OR public.is_platform_owner()
    OR (confirmation_token IS NOT NULL AND auth.role() = 'anon')
  );

DROP POLICY IF EXISTS calendar_bookings_public_update ON calendar_bookings;
CREATE POLICY calendar_bookings_public_update ON calendar_bookings
  FOR UPDATE USING (
    public.is_org_member(organization_id) OR public.is_platform_owner()
    OR (cancellation_token IS NOT NULL AND auth.role() = 'anon')
  );

-- Public calendar read (for booking page)
DROP POLICY IF EXISTS booking_calendars_public_select ON booking_calendars;
CREATE POLICY booking_calendars_public_select ON booking_calendars
  FOR SELECT USING (
    public.is_org_member(organization_id) OR public.is_platform_owner()
    OR (public_enabled = true AND status = 'published' AND auth.role() = 'anon')
  );

-- Public service read
DROP POLICY IF EXISTS booking_services_public_select ON booking_services;
CREATE POLICY booking_services_public_select ON booking_services
  FOR SELECT USING (
    public.is_org_member(organization_id) OR public.is_platform_owner()
    OR (public_enabled = true AND status = 'active' AND auth.role() = 'anon')
  );

-- ============================================================
-- GRANTS
-- ============================================================
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated, service_role;
GRANT SELECT ON booking_calendars, booking_services, bookable_rooms, bookable_equipment TO anon;
GRANT SELECT, INSERT, UPDATE ON calendar_bookings TO anon;  -- for public booking flow
GRANT SELECT, INSERT, UPDATE ON booking_equipment_allocations TO anon;
GRANT SELECT ON availability_schedules, availability_rules, availability_overrides TO anon;

-- ============================================================
-- Functions
-- ============================================================

-- Generate unique booking reference
CREATE OR REPLACE FUNCTION generate_booking_reference()
RETURNS TEXT LANGUAGE sql AS $$
  SELECT upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8));
$$;

-- Check for conflicting bookings
CREATE OR REPLACE FUNCTION check_booking_conflict(
  p_calendar_id UUID,
  p_starts_at TIMESTAMPTZ,
  p_ends_at TIMESTAMPTZ,
  p_exclude_booking_id UUID DEFAULT NULL
) RETURNS TABLE(conflict_id UUID, conflict_title TEXT, conflict_starts_at TIMESTAMPTZ, conflict_ends_at TIMESTAMPTZ) LANGUAGE sql AS $$
  SELECT id, title, starts_at, ends_at
  FROM calendar_bookings
  WHERE calendar_id = p_calendar_id
    AND status NOT IN ('cancelled', 'no_show')
    AND (p_exclude_booking_id IS NULL OR id != p_exclude_booking_id)
    AND tstzrange(starts_at, ends_at) && tstzrange(p_starts_at, p_ends_at);
$$;
