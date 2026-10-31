-- ============================================================
-- 020_fix_rls_policies_new_functions.sql
-- Fix RLS policies to use new org/venue membership functions
-- ============================================================
-- Issue: Old tables have RLS policies that check old is_org_member()
-- function which queries the deprecated 'memberships' table.
-- New system uses organization_memberships and venue_memberships.
-- This migration updates all affected tables to use the new functions.

-- 1. DROP old policies from tables that use old is_org_member()
-- Tables from 001_nightops_core.sql that need updating:
DROP POLICY IF EXISTS org_member_venues ON public.venues;
DROP POLICY IF EXISTS org_member_sessions ON public.night_sessions;
DROP POLICY IF EXISTS org_member_events ON public.events;
DROP POLICY IF EXISTS org_member_guests ON public.guest_profiles;
DROP POLICY IF EXISTS org_member_reservations ON public.reservations;
DROP POLICY IF EXISTS org_member_tasks ON public.tasks;
DROP POLICY IF EXISTS org_member_notifications ON public.notifications;

-- Tables from 002_workforce_command.sql
DROP POLICY IF EXISTS org_member_departments ON public.departments;
DROP POLICY IF EXISTS org_member_staff_roles ON public.staff_roles;

-- 2. CREATE new policies using is_organization_member() and is_platform_owner()

-- venues: org members can select their venues
CREATE POLICY org_member_venues ON public.venues FOR SELECT USING (
  public.is_organization_member(organization_id) OR public.is_platform_owner()
);

-- night_sessions: org members can select sessions in their org
CREATE POLICY org_member_sessions ON public.night_sessions FOR SELECT USING (
  public.is_organization_member(organization_id) OR public.is_platform_owner()
);

-- events: org members can select events
CREATE POLICY org_member_events ON public.events FOR SELECT USING (
  public.is_organization_member(organization_id) OR public.is_platform_owner()
);

-- guest_profiles: org members can select guests
CREATE POLICY org_member_guests ON public.guest_profiles FOR SELECT USING (
  public.is_organization_member(organization_id) OR public.is_platform_owner()
);

-- reservations: org members can select reservations
CREATE POLICY org_member_reservations ON public.reservations FOR SELECT USING (
  public.is_organization_member(organization_id) OR public.is_platform_owner()
);

-- tasks: org members can select tasks
CREATE POLICY org_member_tasks ON public.tasks FOR SELECT USING (
  public.is_organization_member(organization_id) OR public.is_platform_owner()
);

-- notifications: user's own notifications or org member notifications
CREATE POLICY org_member_notifications ON public.notifications FOR SELECT USING (
  user_id = auth.uid() OR public.is_organization_member(organization_id) OR public.is_platform_owner()
);

-- departments: org members can select departments
CREATE POLICY org_member_departments ON public.departments FOR SELECT USING (
  public.is_organization_member(organization_id) OR public.is_platform_owner()
);

-- staff_roles: org members can select staff roles
CREATE POLICY org_member_staff_roles ON public.staff_roles FOR SELECT USING (
  public.is_organization_member(organization_id) OR public.is_platform_owner()
);

-- 3. Fix calendar_bookings and other calendar tables (from 010_calendar_module.sql)
-- These use is_org_member() in a loop, need to update the loop or individual policies

DROP POLICY IF EXISTS calendar_groups_select ON public.calendar_groups;
CREATE POLICY calendar_groups_select ON public.calendar_groups FOR SELECT USING (
  public.is_organization_member(organization_id) OR public.is_platform_owner()
);

DROP POLICY IF EXISTS booking_calendars_select ON public.booking_calendars;
CREATE POLICY booking_calendars_select ON public.booking_calendars FOR SELECT USING (
  public.is_organization_member(organization_id) OR public.is_platform_owner()
);

DROP POLICY IF EXISTS availability_schedules_select ON public.availability_schedules;
CREATE POLICY availability_schedules_select ON public.availability_schedules FOR SELECT USING (
  public.is_organization_member(organization_id) OR public.is_platform_owner()
);

DROP POLICY IF EXISTS availability_rules_select ON public.availability_rules;
CREATE POLICY availability_rules_select ON public.availability_rules FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.availability_schedules s
    WHERE s.id = schedule_id AND (
      public.is_organization_member(s.organization_id) OR public.is_platform_owner()
    )
  )
);

DROP POLICY IF EXISTS availability_overrides_select ON public.availability_overrides;
CREATE POLICY availability_overrides_select ON public.availability_overrides FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.availability_schedules s
    WHERE s.id = schedule_id AND (
      public.is_organization_member(s.organization_id) OR public.is_platform_owner()
    )
  )
);

DROP POLICY IF EXISTS calendar_schedule_assignments_select ON public.calendar_schedule_assignments;
CREATE POLICY calendar_schedule_assignments_select ON public.calendar_schedule_assignments FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.booking_calendars c
    WHERE c.id = calendar_id AND (
      public.is_organization_member(c.organization_id) OR public.is_platform_owner()
    )
  )
);

DROP POLICY IF EXISTS booking_services_select ON public.booking_services;
CREATE POLICY booking_services_select ON public.booking_services FOR SELECT USING (
  public.is_organization_member(organization_id) OR public.is_platform_owner()
);

DROP POLICY IF EXISTS bookable_rooms_select ON public.bookable_rooms;
CREATE POLICY bookable_rooms_select ON public.bookable_rooms FOR SELECT USING (
  public.is_organization_member(organization_id) OR public.is_platform_owner()
);

DROP POLICY IF EXISTS bookable_equipment_select ON public.bookable_equipment;
CREATE POLICY bookable_equipment_select ON public.bookable_equipment FOR SELECT USING (
  public.is_organization_member(organization_id) OR public.is_platform_owner()
);

-- Drop and recreate calendar_bookings policies (special handling for public + auth)
DROP POLICY IF EXISTS calendar_bookings_select ON public.calendar_bookings;
DROP POLICY IF EXISTS calendar_bookings_public_select ON public.calendar_bookings;
DROP POLICY IF EXISTS calendar_bookings_public_update ON public.calendar_bookings;
DROP POLICY IF EXISTS calendar_bookings_insert ON public.calendar_bookings;
DROP POLICY IF EXISTS calendar_bookings_update ON public.calendar_bookings;
DROP POLICY IF EXISTS calendar_bookings_delete ON public.calendar_bookings;

-- Auth users: select + update/delete based on org/platform access
CREATE POLICY calendar_bookings_select ON public.calendar_bookings FOR SELECT USING (
  public.is_organization_member(organization_id) OR public.is_platform_owner()
);

-- Public tokens: select by confirmation token, update by cancellation token (for unauthenticated users)
CREATE POLICY calendar_bookings_public_select ON public.calendar_bookings FOR SELECT USING (
  (public.is_organization_member(organization_id) OR public.is_platform_owner())
  OR (confirmation_token IS NOT NULL AND auth.role() = 'anon')
);

CREATE POLICY calendar_bookings_public_update ON public.calendar_bookings FOR UPDATE USING (
  (public.is_organization_member(organization_id) OR public.is_platform_owner())
  OR (cancellation_token IS NOT NULL AND auth.role() = 'anon')
);

CREATE POLICY calendar_bookings_insert ON public.calendar_bookings FOR INSERT WITH CHECK (
  public.is_organization_member(organization_id) OR public.is_platform_owner()
);

CREATE POLICY calendar_bookings_update ON public.calendar_bookings FOR UPDATE USING (
  public.is_organization_member(organization_id) OR public.is_platform_owner()
);

CREATE POLICY calendar_bookings_delete ON public.calendar_bookings FOR DELETE USING (
  public.is_organization_member(organization_id) OR public.is_platform_owner()
);

DROP POLICY IF EXISTS booking_equipment_allocations_select ON public.booking_equipment_allocations;
CREATE POLICY booking_equipment_allocations_select ON public.booking_equipment_allocations FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.calendar_bookings b
    WHERE b.id = booking_id AND (
      public.is_organization_member(b.organization_id) OR public.is_platform_owner()
    )
  )
);

DROP POLICY IF EXISTS booking_form_fields_select ON public.booking_form_fields;
CREATE POLICY booking_form_fields_select ON public.booking_form_fields FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.booking_calendars c
    WHERE c.id = calendar_id AND (
      public.is_organization_member(c.organization_id) OR public.is_platform_owner()
    )
  )
);

DROP POLICY IF EXISTS booking_form_responses_select ON public.booking_form_responses;
CREATE POLICY booking_form_responses_select ON public.booking_form_responses FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.calendar_bookings b
    WHERE b.id = booking_id AND (
      public.is_organization_member(b.organization_id) OR public.is_platform_owner()
    )
  )
);

DROP POLICY IF EXISTS booking_notifications_select ON public.booking_notifications;
CREATE POLICY booking_notifications_select ON public.booking_notifications FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.calendar_bookings b
    WHERE b.id = booking_id AND (
      public.is_organization_member(b.organization_id) OR public.is_platform_owner()
    )
  )
);

DROP POLICY IF EXISTS calendar_connections_select ON public.calendar_connections;
CREATE POLICY calendar_connections_select ON public.calendar_connections FOR SELECT USING (
  public.is_organization_member(organization_id) OR public.is_platform_owner()
);

DROP POLICY IF EXISTS calendar_audit_logs_select ON public.calendar_audit_logs;
CREATE POLICY calendar_audit_logs_select ON public.calendar_audit_logs FOR SELECT USING (
  public.is_organization_member(organization_id) OR public.is_platform_owner()
);

-- Public calendar/service read (for public booking pages)
DROP POLICY IF EXISTS booking_calendars_public_select ON public.booking_calendars;
CREATE POLICY booking_calendars_public_select ON public.booking_calendars FOR SELECT USING (
  (public.is_organization_member(organization_id) OR public.is_platform_owner())
  OR (public_enabled = true AND status = 'published' AND auth.role() = 'anon')
);

DROP POLICY IF EXISTS booking_services_public_select ON public.booking_services;
CREATE POLICY booking_services_public_select ON public.booking_services FOR SELECT USING (
  (public.is_organization_member(organization_id) OR public.is_platform_owner())
  OR (public_enabled = true AND status = 'active' AND auth.role() = 'anon')
);

-- 4. Fix show_command tables (from 012_show_command_module.sql)
DROP POLICY IF EXISTS show_requests_select ON public.show_requests;
CREATE POLICY show_requests_select ON public.show_requests FOR SELECT USING (
  public.is_organization_member(organization_id) OR public.is_platform_owner()
);

DROP POLICY IF EXISTS show_request_tracks_select ON public.show_request_tracks;
CREATE POLICY show_request_tracks_select ON public.show_request_tracks FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.show_requests r
    WHERE r.id = show_request_id AND (
      public.is_organization_member(r.organization_id) OR public.is_platform_owner()
    )
  )
);

DROP POLICY IF EXISTS show_queue_items_select ON public.show_queue_items;
CREATE POLICY show_queue_items_select ON public.show_queue_items FOR SELECT USING (
  public.is_organization_member(organization_id) OR public.is_platform_owner()
);

DROP POLICY IF EXISTS show_team_assignments_select ON public.show_team_assignments;
CREATE POLICY show_team_assignments_select ON public.show_team_assignments FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.show_requests r
    WHERE r.id = show_request_id AND (
      public.is_organization_member(r.organization_id) OR public.is_platform_owner()
    )
  )
);

DROP POLICY IF EXISTS show_status_events_select ON public.show_status_events;
CREATE POLICY show_status_events_select ON public.show_status_events FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.show_requests r
    WHERE r.id = show_request_id AND (
      public.is_organization_member(r.organization_id) OR public.is_platform_owner()
    )
  )
);

DROP POLICY IF EXISTS now_playing_sessions_select ON public.now_playing_sessions;
CREATE POLICY now_playing_sessions_select ON public.now_playing_sessions FOR SELECT USING (
  public.is_organization_member(organization_id) OR public.is_platform_owner()
);

-- END OF MIGRATION
