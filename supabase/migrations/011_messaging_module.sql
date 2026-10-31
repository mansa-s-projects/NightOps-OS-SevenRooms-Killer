-- ============================================================
-- 011_messaging_module.sql — Confirmation & Notification System
-- ============================================================

-- 1. NOTIFICATION TEMPLATES
CREATE TABLE IF NOT EXISTS notification_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  venue_id UUID REFERENCES venues(id) ON DELETE CASCADE,
  message_type TEXT NOT NULL CHECK (message_type IN (
    'booking_request_received','reservation_confirmed','reservation_reminder',
    'reservation_updated','reservation_rescheduled','reservation_cancelled',
    'deposit_required','deposit_received','waitlist_confirmed','post_visit_followup'
  )),
  channel TEXT NOT NULL CHECK (channel IN ('email','sms','whatsapp')),
  subject_template TEXT,
  body_template TEXT NOT NULL,
  provider_template_id TEXT,
  language TEXT DEFAULT 'en' CHECK (language IN ('en','ar')),
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(organization_id, venue_id, message_type, channel, language)
);
CREATE INDEX IF NOT EXISTS idx_notif_templates_org ON notification_templates(organization_id);
CREATE INDEX IF NOT EXISTS idx_notif_templates_venue ON notification_templates(venue_id);
CREATE INDEX IF NOT EXISTS idx_notif_templates_type ON notification_templates(message_type, channel);

-- 2. NOTIFICATION QUEUE
CREATE TABLE IF NOT EXISTS notification_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  venue_id UUID REFERENCES venues(id) ON DELETE CASCADE,
  reservation_id UUID REFERENCES reservations(id) ON DELETE SET NULL,
  booking_id UUID REFERENCES calendar_bookings(id) ON DELETE SET NULL,
  guest_id UUID REFERENCES guest_profiles(id) ON DELETE SET NULL,
  message_type TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('email','sms','whatsapp','internal')),
  recipient TEXT NOT NULL,
  template_id UUID REFERENCES notification_templates(id) ON DELETE SET NULL,
  rendered_subject TEXT,
  rendered_body TEXT NOT NULL,
  idempotency_key TEXT NOT NULL UNIQUE,
  scheduled_for TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN (
    'queued','processing','sent','delivered','read','failed',
    'provider_unavailable','invalid_recipient','cancelled','retrying'
  )),
  retry_count INT DEFAULT 0,
  max_retries INT DEFAULT 3,
  next_retry_at TIMESTAMPTZ,
  provider TEXT,
  provider_message_id TEXT,
  error_code TEXT,
  error_message TEXT,
  sent_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_notif_queue_status ON notification_queue(status);
CREATE INDEX IF NOT EXISTS idx_notif_queue_scheduled ON notification_queue(scheduled_for);
CREATE INDEX IF NOT EXISTS idx_notif_queue_reservation ON notification_queue(reservation_id);
CREATE INDEX IF NOT EXISTS idx_notif_queue_booking ON notification_queue(booking_id);
CREATE INDEX IF NOT EXISTS idx_notif_queue_idempotent ON notification_queue(idempotency_key);
CREATE INDEX IF NOT EXISTS idx_notif_queue_org ON notification_queue(organization_id);

-- 3. GUEST COMMUNICATION PREFERENCES
CREATE TABLE IF NOT EXISTS guest_communication_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  guest_id UUID NOT NULL REFERENCES guest_profiles(id) ON DELETE CASCADE,
  transactional_email_enabled BOOLEAN DEFAULT true,
  transactional_sms_enabled BOOLEAN DEFAULT true,
  transactional_whatsapp_enabled BOOLEAN DEFAULT false,
  marketing_email_consent BOOLEAN DEFAULT false,
  marketing_sms_consent BOOLEAN DEFAULT false,
  marketing_whatsapp_consent BOOLEAN DEFAULT false,
  preferred_confirmation_channel TEXT DEFAULT 'email' CHECK (preferred_confirmation_channel IN ('email','sms','whatsapp')),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(guest_id)
);

-- ============================================================
-- RLS
-- ============================================================
ALTER TABLE notification_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE guest_communication_preferences ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS notification_templates_select ON notification_templates;
CREATE POLICY notification_templates_select ON notification_templates FOR SELECT
  USING (public.is_org_member(organization_id) OR public.is_platform_owner());

DROP POLICY IF EXISTS notification_templates_insert ON notification_templates;
CREATE POLICY notification_templates_insert ON notification_templates FOR INSERT WITH CHECK
  (public.is_org_member(organization_id) OR public.is_platform_owner());

DROP POLICY IF EXISTS notification_templates_update ON notification_templates;
CREATE POLICY notification_templates_update ON notification_templates FOR UPDATE USING
  (public.is_org_member(organization_id) OR public.is_platform_owner());

DROP POLICY IF EXISTS notification_templates_delete ON notification_templates;
CREATE POLICY notification_templates_delete ON notification_templates FOR DELETE USING
  (public.is_org_member(organization_id) OR public.is_platform_owner());

DROP POLICY IF EXISTS notification_queue_select ON notification_queue;
CREATE POLICY notification_queue_select ON notification_queue FOR SELECT
  USING (public.is_org_member(organization_id) OR public.is_platform_owner());

DROP POLICY IF EXISTS notification_queue_insert ON notification_queue;
CREATE POLICY notification_queue_insert ON notification_queue FOR INSERT WITH CHECK
  (public.is_org_member(organization_id) OR public.is_platform_owner());

DROP POLICY IF EXISTS notification_queue_update ON notification_queue;
CREATE POLICY notification_queue_update ON notification_queue FOR UPDATE USING
  (public.is_org_member(organization_id) OR public.is_platform_owner());

DROP POLICY IF EXISTS guest_communication_preferences_select ON guest_communication_preferences;
CREATE POLICY guest_communication_preferences_select ON guest_communication_preferences FOR SELECT
  USING (public.is_org_member(
    (SELECT organization_id FROM guest_profiles WHERE guest_profiles.id = guest_id)
  ) OR public.is_platform_owner());

DROP POLICY IF EXISTS guest_communication_preferences_insert ON guest_communication_preferences;
CREATE POLICY guest_communication_preferences_insert ON guest_communication_preferences FOR INSERT WITH CHECK
  (public.is_org_member(
    (SELECT organization_id FROM guest_profiles WHERE guest_profiles.id = guest_id)
  ) OR public.is_platform_owner());

DROP POLICY IF EXISTS guest_communication_preferences_update ON guest_communication_preferences;
CREATE POLICY guest_communication_preferences_update ON guest_communication_preferences FOR UPDATE USING
  (public.is_org_member(
    (SELECT organization_id FROM guest_profiles WHERE guest_profiles.id = guest_id)
  ) OR public.is_platform_owner());

-- ============================================================
-- GRANTS
-- ============================================================
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated, service_role;
GRANT SELECT, INSERT, UPDATE ON notification_queue TO anon;
GRANT SELECT ON notification_templates TO anon;

-- ============================================================
-- Default English templates
-- ============================================================
INSERT INTO notification_templates (organization_id, venue_id, message_type, channel, subject_template, body_template, language)
SELECT o.id, v.id, 'reservation_confirmed', 'email',
  'Your reservation at {{venue_name}} is confirmed',
  E'Hello {{guest_first_name}},\n\nYour reservation at {{venue_name}} has been confirmed.\n\nReservation details:\nReference: {{booking_reference}}\nDate: {{reservation_date}}\nTime: {{reservation_time}}\nGuests: {{guest_count}}\n\nArrival instructions:\n{{arrival_instructions}}\n\nView reservation: {{management_url}}\nAdd to calendar: {{calendar_url}}\n\nNeed assistance? {{venue_phone}}',
  'en'
FROM organizations o, venues v
WHERE o.slug = 'w-and-w' AND v.slug = 'ora'
AND NOT EXISTS (SELECT 1 FROM notification_templates WHERE message_type = 'reservation_confirmed' AND channel = 'email' AND venue_id = v.id);

INSERT INTO notification_templates (organization_id, venue_id, message_type, channel, body_template, language)
SELECT o.id, v.id, 'reservation_confirmed', 'sms',
  E'ORA Reservation Confirmed\n\nHi {{guest_first_name}}, your reservation at ORA is confirmed.\nDate: {{reservation_date}}\nTime: {{reservation_time}}\nGuests: {{guest_count}}\nReference: {{booking_reference}}\n\nManage: {{management_url}}',
  'en'
FROM organizations o, venues v
WHERE o.slug = 'w-and-w' AND v.slug = 'ora'
AND NOT EXISTS (SELECT 1 FROM notification_templates WHERE message_type = 'reservation_confirmed' AND channel = 'sms' AND venue_id = v.id);

INSERT INTO notification_templates (organization_id, venue_id, message_type, channel, body_template, language)
SELECT o.id, v.id, 'reservation_confirmed', 'whatsapp',
  E'Your ORA reservation is confirmed\n\nHello {{guest_first_name}},\n\nWe look forward to welcoming you to ORA.\n\nDate: {{reservation_date}}\nTime: {{reservation_time}}\nGuests: {{guest_count}}\nReservation reference: {{booking_reference}}\n\n{{arrival_instructions}}\n\nView reservation: {{management_url}}\nAdd to calendar: {{calendar_url}}\n\nNeed assistance? {{venue_phone}}',
  'en'
FROM organizations o, venues v
WHERE o.slug = 'w-and-w' AND v.slug = 'ora'
AND NOT EXISTS (SELECT 1 FROM notification_templates WHERE message_type = 'reservation_confirmed' AND channel = 'whatsapp' AND venue_id = v.id);

INSERT INTO notification_templates (organization_id, venue_id, message_type, channel, subject_template, body_template, language)
SELECT o.id, v.id, 'booking_request_received', 'email',
  'Your reservation request at {{venue_name}} is pending',
  E'Hello {{guest_first_name}},\n\nWe have received your reservation request at {{venue_name}}.\n\nReference: {{booking_reference}}\nDate: {{reservation_date}}\nTime: {{reservation_time}}\nGuests: {{guest_count}}\n\nYour request is pending approval. We will notify you as soon as it is confirmed.\n\nThank you for choosing {{venue_name}}.',
  'en'
FROM organizations o, venues v
WHERE o.slug = 'w-and-w' AND v.slug = 'ora'
AND NOT EXISTS (SELECT 1 FROM notification_templates WHERE message_type = 'booking_request_received' AND channel = 'email' AND venue_id = v.id);

INSERT INTO notification_templates (organization_id, venue_id, message_type, channel, body_template, language)
SELECT o.id, v.id, 'reservation_cancelled', 'email',
  E'Your reservation at {{venue_name}} has been cancelled\n\nHello {{guest_first_name}},\n\nYour reservation at {{venue_name}} on {{reservation_date}} at {{reservation_time}} has been cancelled as requested.\n\nReference: {{booking_reference}}\n\nIf you did not request this cancellation, please contact us at {{venue_phone}}.\n\nWe hope to welcome you another time.',
  'en'
FROM organizations o, venues v
WHERE o.slug = 'w-and-w' AND v.slug = 'ora'
AND NOT EXISTS (SELECT 1 FROM notification_templates WHERE message_type = 'reservation_cancelled' AND channel = 'email' AND venue_id = v.id);