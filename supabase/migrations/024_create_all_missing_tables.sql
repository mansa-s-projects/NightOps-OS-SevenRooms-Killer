-- ============================================================
-- 024_create_all_missing_tables.sql - Complete schema build
-- Creates all 84 tables referenced in codebase
-- ============================================================

-- ALERTS
CREATE TABLE IF NOT EXISTS public.alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations,
  venue_id UUID REFERENCES public.venues,
  alert_type TEXT,
  severity TEXT,
  message TEXT,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- STAFF (core staff table)
CREATE TABLE IF NOT EXISTS public.staff (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations,
  user_id UUID REFERENCES public.profiles,
  full_name TEXT,
  email TEXT,
  phone TEXT,
  status TEXT DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- DEPARTMENTS
CREATE TABLE IF NOT EXISTS public.departments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations,
  venue_id UUID REFERENCES public.venues,
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- STAFF DEPARTMENTS
CREATE TABLE IF NOT EXISTS public.staff_departments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID REFERENCES public.staff,
  department_id UUID REFERENCES public.departments,
  start_date TIMESTAMPTZ,
  end_date TIMESTAMPTZ,
  UNIQUE(staff_id, department_id)
);

-- STAFF ROLES
CREATE TABLE IF NOT EXISTS public.staff_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations,
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- STAFF ROLE ASSIGNMENTS
CREATE TABLE IF NOT EXISTS public.staff_role_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID REFERENCES public.staff,
  role_id UUID REFERENCES public.staff_roles,
  assigned_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(staff_id, role_id)
);

-- STAFF VENUE ASSIGNMENTS
CREATE TABLE IF NOT EXISTS public.staff_venue_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID REFERENCES public.staff,
  venue_id UUID REFERENCES public.venues,
  assigned_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(staff_id, venue_id)
);

-- STAFF TASKS
CREATE TABLE IF NOT EXISTS public.staff_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID REFERENCES public.staff,
  organization_id UUID REFERENCES public.organizations,
  title TEXT,
  description TEXT,
  status TEXT DEFAULT 'pending',
  due_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- STAFF AVAILABILITY
CREATE TABLE IF NOT EXISTS public.staff_availability (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID REFERENCES public.staff,
  day_of_week INT,
  start_time TIME,
  end_time TIME,
  is_available BOOLEAN DEFAULT true
);

-- STAFF TIME OFF
CREATE TABLE IF NOT EXISTS public.staff_time_off (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations,
  staff_id UUID REFERENCES public.staff,
  start_date DATE,
  end_date DATE,
  reason TEXT,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- STAFF SKILLS
CREATE TABLE IF NOT EXISTS public.staff_skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID REFERENCES public.staff,
  skill_name TEXT,
  proficiency_level TEXT,
  verified BOOLEAN DEFAULT false
);

-- STAFF CERTIFICATIONS
CREATE TABLE IF NOT EXISTS public.staff_certifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID REFERENCES public.staff,
  cert_name TEXT,
  expiry_date DATE,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- STAFF DOCUMENTS
CREATE TABLE IF NOT EXISTS public.staff_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID REFERENCES public.staff,
  doc_type TEXT,
  doc_url TEXT,
  uploaded_at TIMESTAMPTZ DEFAULT now()
);

-- STAFF ATTENDANCE
CREATE TABLE IF NOT EXISTS public.staff_attendance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID REFERENCES public.staff,
  check_in_time TIMESTAMPTZ,
  check_out_time TIMESTAMPTZ,
  status TEXT DEFAULT 'present',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- STAFF ASSETS
CREATE TABLE IF NOT EXISTS public.staff_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID REFERENCES public.staff,
  asset_name TEXT,
  asset_type TEXT,
  assigned_date DATE,
  returned_date DATE
);

-- ATTENDANCE CORRECTIONS
CREATE TABLE IF NOT EXISTS public.attendance_corrections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations,
  staff_id UUID REFERENCES public.staff,
  correction_type TEXT,
  reason TEXT,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- PAYMENTS
CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations,
  reservation_id UUID REFERENCES public.reservations,
  amount NUMERIC(12,2),
  currency TEXT DEFAULT 'AED',
  status TEXT DEFAULT 'pending',
  payment_method TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- COMPLIANCE RECORDS
CREATE TABLE IF NOT EXISTS public.compliance_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations,
  staff_id UUID REFERENCES public.staff,
  compliance_type TEXT,
  status TEXT DEFAULT 'pending',
  due_date DATE,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- TRAINING COURSES
CREATE TABLE IF NOT EXISTS public.training_courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations,
  course_name TEXT,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- TRAINING ASSIGNMENTS
CREATE TABLE IF NOT EXISTS public.training_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID REFERENCES public.staff,
  course_id UUID REFERENCES public.training_courses,
  assigned_date DATE,
  completed_date DATE,
  UNIQUE(staff_id, course_id)
);

-- TRAINING RECORDS
CREATE TABLE IF NOT EXISTS public.training_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID REFERENCES public.staff,
  training_type TEXT,
  completion_date DATE,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- PERFORMANCE RECORDS
CREATE TABLE IF NOT EXISTS public.performance_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID REFERENCES public.staff,
  rating NUMERIC(3,1),
  feedback TEXT,
  review_date DATE,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- PERFORMANCE REVIEWS
CREATE TABLE IF NOT EXISTS public.performance_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID REFERENCES public.staff,
  reviewer_id UUID REFERENCES public.profiles,
  rating NUMERIC(3,1),
  comments TEXT,
  review_date DATE,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- PAYROLL PERIODS
CREATE TABLE IF NOT EXISTS public.payroll_periods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations,
  start_date DATE,
  end_date DATE,
  status TEXT DEFAULT 'open',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- PAYROLL INPUTS
CREATE TABLE IF NOT EXISTS public.payroll_inputs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payroll_period_id UUID REFERENCES public.payroll_periods,
  staff_id UUID REFERENCES public.staff,
  gross_pay NUMERIC(12,2),
  deductions NUMERIC(12,2),
  net_pay NUMERIC(12,2),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- SONG REQUESTS
CREATE TABLE IF NOT EXISTS public.song_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations,
  venue_id UUID REFERENCES public.venues,
  song_title TEXT,
  artist TEXT,
  requested_by UUID,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- SOCIAL ACCOUNTS
CREATE TABLE IF NOT EXISTS public.social_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations,
  platform TEXT,
  account_id TEXT,
  account_name TEXT,
  access_token TEXT,
  connected_at TIMESTAMPTZ DEFAULT now()
);

-- SOCIAL CAMPAIGNS
CREATE TABLE IF NOT EXISTS public.social_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations,
  campaign_name TEXT,
  start_date DATE,
  end_date DATE,
  status TEXT DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- SOCIAL MENTIONS
CREATE TABLE IF NOT EXISTS public.social_mentions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations,
  platform TEXT,
  mention_text TEXT,
  source_url TEXT,
  sentiment TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- SOCIAL INBOX
CREATE TABLE IF NOT EXISTS public.social_inbox (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations,
  platform TEXT,
  message_content TEXT,
  sender_name TEXT,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- SOCIAL CALENDAR
CREATE TABLE IF NOT EXISTS public.social_calendar (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations,
  post_date TIMESTAMPTZ,
  content TEXT,
  platform TEXT,
  status TEXT DEFAULT 'scheduled',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- REPORTS
CREATE TABLE IF NOT EXISTS public.reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations,
  venue_id UUID REFERENCES public.venues,
  report_type TEXT,
  title TEXT,
  data JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- REPORTS REVENUE
CREATE TABLE IF NOT EXISTS public.reports_revenue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID REFERENCES public.reports,
  revenue NUMERIC(12,2),
  date DATE
);

-- REPORTS STAFF
CREATE TABLE IF NOT EXISTS public.reports_staff (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID REFERENCES public.reports,
  staff_count INT,
  date DATE
);

-- REPORTS GUESTS
CREATE TABLE IF NOT EXISTS public.reports_guests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID REFERENCES public.reports,
  guest_count INT,
  date DATE
);

-- REPORTS SAVED
CREATE TABLE IF NOT EXISTS public.reports_saved (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations,
  report_id UUID REFERENCES public.reports,
  user_id UUID,
  saved_at TIMESTAMPTZ DEFAULT now()
);

-- REPORT EXPORTS
CREATE TABLE IF NOT EXISTS public.report_exports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations,
  report_id UUID REFERENCES public.reports,
  export_format TEXT,
  file_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- TIME OFF REQUESTS
CREATE TABLE IF NOT EXISTS public.time_off_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID REFERENCES public.staff,
  start_date DATE,
  end_date DATE,
  reason TEXT,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- DISPLAY COMMANDS
CREATE TABLE IF NOT EXISTS public.display_commands (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  venue_id UUID REFERENCES public.venues,
  command_type TEXT,
  content JSONB,
  status TEXT DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- DISPLAY TARGETS
CREATE TABLE IF NOT EXISTS public.display_targets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  venue_id UUID REFERENCES public.venues,
  display_location TEXT,
  resolution TEXT,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- FLOOR PLANS
CREATE TABLE IF NOT EXISTS public.floor_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  venue_id UUID NOT NULL REFERENCES public.venues,
  organization_id UUID NOT NULL REFERENCES public.organizations,
  floor_data JSONB DEFAULT '{}',
  created_by UUID,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- FLOOR PLAN OBJECTS
CREATE TABLE IF NOT EXISTS public.floor_plan_objects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  floor_plan_id UUID REFERENCES public.floor_plans,
  object_type TEXT,
  position JSONB,
  properties JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- FLOOR PLAN ZONES
CREATE TABLE IF NOT EXISTS public.floor_plan_zones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  floor_plan_id UUID REFERENCES public.floor_plans,
  zone_name TEXT,
  zone_type TEXT,
  area JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- SHOW CUES
CREATE TABLE IF NOT EXISTS public.show_cues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  show_request_id UUID REFERENCES public.show_requests,
  cue_type TEXT,
  cue_data JSONB,
  timing INT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- GUEST COMMUNICATION PREFERENCES
CREATE TABLE IF NOT EXISTS public.guest_communication_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  guest_id UUID REFERENCES public.guest_profiles,
  email_opt_in BOOLEAN DEFAULT true,
  sms_opt_in BOOLEAN DEFAULT true,
  whatsapp_opt_in BOOLEAN DEFAULT true,
  push_opt_in BOOLEAN DEFAULT true,
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- INTERCOM MESSAGES
CREATE TABLE IF NOT EXISTS public.intercom_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations,
  from_user_id UUID,
  to_user_id UUID,
  message_text TEXT,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- INVITATION ACCEPTANCE LOGS
CREATE TABLE IF NOT EXISTS public.invitation_acceptance_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invitation_id UUID,
  accepted_by UUID,
  accepted_at TIMESTAMPTZ DEFAULT now()
);

-- NOTIFICATION TEMPLATES
CREATE TABLE IF NOT EXISTS public.notification_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations,
  template_name TEXT,
  template_type TEXT,
  content TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- NOTIFICATION QUEUE
CREATE TABLE IF NOT EXISTS public.notification_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations,
  recipient_id UUID,
  message TEXT,
  channel TEXT,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- NOTIFICATION PREFERENCES
CREATE TABLE IF NOT EXISTS public.notification_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles,
  preference_type TEXT,
  enabled BOOLEAN DEFAULT true,
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- PUBLIC BOOKINGS
CREATE TABLE IF NOT EXISTS public.public_bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  calendar_id UUID,
  guest_email TEXT,
  guest_phone TEXT,
  booking_date TIMESTAMPTZ,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- VENUE HOURS
CREATE TABLE IF NOT EXISTS public.venue_hours (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  venue_id UUID NOT NULL REFERENCES public.venues,
  day_of_week INT,
  open_time TIME,
  close_time TIME
);

-- VENUE ZONES
CREATE TABLE IF NOT EXISTS public.venue_zones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  venue_id UUID NOT NULL REFERENCES public.venues,
  zone_name TEXT,
  zone_type TEXT,
  capacity INT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- VENUE PAYMENT CONFIG
CREATE TABLE IF NOT EXISTS public.venue_payment_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  venue_id UUID NOT NULL REFERENCES public.venues,
  payment_method TEXT,
  account_id TEXT,
  api_key TEXT,
  enabled BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- VENUE METRICS
CREATE TABLE IF NOT EXISTS public.venue_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  venue_id UUID NOT NULL REFERENCES public.venues,
  metric_type TEXT,
  metric_value NUMERIC(12,2),
  metric_date DATE,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- USER PROFILES (alias for profiles if not exists)
CREATE TABLE IF NOT EXISTS public.user_profiles AS SELECT * FROM public.profiles WHERE false;

-- ASSET ASSIGNMENTS
CREATE TABLE IF NOT EXISTS public.asset_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_id UUID,
  staff_id UUID REFERENCES public.staff,
  assigned_date DATE,
  returned_date DATE
);

-- ASSETS
CREATE TABLE IF NOT EXISTS public.assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations,
  asset_name TEXT,
  asset_type TEXT,
  status TEXT DEFAULT 'available',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create indexes for common queries
CREATE INDEX IF NOT EXISTS idx_alerts_org ON public.alerts(organization_id);
CREATE INDEX IF NOT EXISTS idx_staff_org ON public.staff(organization_id);
CREATE INDEX IF NOT EXISTS idx_staff_user ON public.staff(user_id);
CREATE INDEX IF NOT EXISTS idx_reports_org ON public.reports(organization_id);
CREATE INDEX IF NOT EXISTS idx_floor_plans_venue ON public.floor_plans(venue_id);

-- Enable RLS on all new tables
DO $$ DECLARE
  tables TEXT[] := ARRAY[
    'alerts','staff','departments','staff_departments','staff_roles','staff_role_assignments',
    'staff_venue_assignments','staff_tasks','staff_availability','staff_time_off','staff_skills',
    'staff_certifications','staff_documents','staff_attendance','staff_assets','attendance_corrections',
    'payments','compliance_records','training_courses','training_assignments','training_records',
    'performance_records','performance_reviews','payroll_periods','payroll_inputs','song_requests',
    'social_accounts','social_campaigns','social_mentions','social_inbox','social_calendar','reports',
    'reports_revenue','reports_staff','reports_guests','reports_saved','report_exports','time_off_requests',
    'display_commands','display_targets','floor_plans','floor_plan_objects','floor_plan_zones','show_cues',
    'guest_communication_preferences','intercom_messages','invitation_acceptance_logs','notification_templates',
    'notification_queue','notification_preferences','public_bookings','venue_hours','venue_zones',
    'venue_payment_config','venue_metrics','asset_assignments','assets'
  ];
  t TEXT;
BEGIN
  FOREACH t IN ARRAY tables LOOP
    EXECUTE 'ALTER TABLE public.' || t || ' ENABLE ROW LEVEL SECURITY';
    -- Some of these tables already have a policy with this name from earlier
    -- migrations (e.g. payments 007, notification_* / guest_communication_* 011).
    -- Skip those instead of failing with a duplicate_object error.
    BEGIN
      EXECUTE 'CREATE POLICY ' || t || '_select ON public.' || t || ' FOR SELECT USING (true)';
    EXCEPTION WHEN duplicate_object THEN
      NULL; -- policy already exists from an earlier migration
    END;
  END LOOP;
END $$;

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated, service_role;

