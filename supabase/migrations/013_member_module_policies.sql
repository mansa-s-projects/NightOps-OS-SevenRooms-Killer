-- 013_member_module_policies.sql
-- NightOps OS — RLS hardening for the module tables (calendar, booking, social,
-- show-command, messaging, guest registry). These 35 tables had RLS ENABLED
-- with ZERO policies, which silently denied all authenticated access and broke
-- the calendar / social / show / notifications surfaces for staff.
--
-- Model:
--   anon          -> no policies (all public booking flows use service-role APIs)
--   authenticated -> org/venue-scoped member policies below
--   service_role  -> bypasses RLS (unchanged)
--
-- Reuses existing SECURITY DEFINER helpers: is_platform_owner(),
-- is_organization_member(org), is_venue_member(venue).

-- New helper: any active org membership across the group (for global guest-domain tables)
create or replace function public.has_active_org_membership()
returns boolean
language sql
stable
security definer
set search_path = 'public'
as $$
  select public.is_platform_owner() or exists(
    select 1 from public.organization_memberships om
    where om.user_id = auth.uid() and om.status = 'active'
  )
$$;

-- Fix mutable search_path advisor findings
alter function public.generate_booking_reference() set search_path = 'public';
alter function public.check_booking_conflict(uuid, timestamptz, timestamptz, uuid) set search_path = 'public';

-- ============================================================
-- GROUP A: organization_id + venue_id scoped tables (15)
-- ============================================================
-- macro-style: org membership OR venue membership OR platform owner

create policy "nightops_members_all" on public.availability_schedules for all to authenticated
  using (public.is_organization_member(organization_id) or (venue_id is not null and public.is_venue_member(venue_id)))
  with check (public.is_organization_member(organization_id) or (venue_id is not null and public.is_venue_member(venue_id)));

create policy "nightops_members_all" on public.bookable_equipment for all to authenticated
  using (public.is_organization_member(organization_id) or (venue_id is not null and public.is_venue_member(venue_id)))
  with check (public.is_organization_member(organization_id) or (venue_id is not null and public.is_venue_member(venue_id)));

create policy "nightops_members_all" on public.bookable_rooms for all to authenticated
  using (public.is_organization_member(organization_id) or (venue_id is not null and public.is_venue_member(venue_id)))
  with check (public.is_organization_member(organization_id) or (venue_id is not null and public.is_venue_member(venue_id)));

create policy "nightops_members_all" on public.booking_calendars for all to authenticated
  using (public.is_organization_member(organization_id) or (venue_id is not null and public.is_venue_member(venue_id)))
  with check (public.is_organization_member(organization_id) or (venue_id is not null and public.is_venue_member(venue_id)));

create policy "nightops_members_all" on public.booking_services for all to authenticated
  using (public.is_organization_member(organization_id) or (venue_id is not null and public.is_venue_member(venue_id)))
  with check (public.is_organization_member(organization_id) or (venue_id is not null and public.is_venue_member(venue_id)));

create policy "nightops_members_all" on public.calendar_audit_logs for all to authenticated
  using (public.is_organization_member(organization_id) or (venue_id is not null and public.is_venue_member(venue_id)))
  with check (public.is_organization_member(organization_id) or (venue_id is not null and public.is_venue_member(venue_id)));

create policy "nightops_members_all" on public.calendar_bookings for all to authenticated
  using (public.is_organization_member(organization_id) or (venue_id is not null and public.is_venue_member(venue_id)))
  with check (public.is_organization_member(organization_id) or (venue_id is not null and public.is_venue_member(venue_id)));

create policy "nightops_members_all" on public.calendar_groups for all to authenticated
  using (public.is_organization_member(organization_id) or (venue_id is not null and public.is_venue_member(venue_id)))
  with check (public.is_organization_member(organization_id) or (venue_id is not null and public.is_venue_member(venue_id)));

create policy "nightops_members_all" on public.floor_plan_versions for all to authenticated
  using (public.is_organization_member(organization_id) or (venue_id is not null and public.is_venue_member(venue_id)))
  with check (public.is_organization_member(organization_id) or (venue_id is not null and public.is_venue_member(venue_id)));

create policy "nightops_members_all" on public.notification_queue for all to authenticated
  using (public.is_organization_member(organization_id) or (venue_id is not null and public.is_venue_member(venue_id)))
  with check (public.is_organization_member(organization_id) or (venue_id is not null and public.is_venue_member(venue_id)));

create policy "nightops_members_all" on public.notification_templates for all to authenticated
  using (public.is_organization_member(organization_id) or (venue_id is not null and public.is_venue_member(venue_id)))
  with check (public.is_organization_member(organization_id) or (venue_id is not null and public.is_venue_member(venue_id)));

create policy "nightops_members_all" on public.now_playing_sessions for all to authenticated
  using (public.is_organization_member(organization_id) or (venue_id is not null and public.is_venue_member(venue_id)))
  with check (public.is_organization_member(organization_id) or (venue_id is not null and public.is_venue_member(venue_id)));

create policy "nightops_members_all" on public.show_queue_items for all to authenticated
  using (public.is_organization_member(organization_id) or (venue_id is not null and public.is_venue_member(venue_id)))
  with check (public.is_organization_member(organization_id) or (venue_id is not null and public.is_venue_member(venue_id)));

create policy "nightops_members_all" on public.show_requests for all to authenticated
  using (public.is_organization_member(organization_id) or (venue_id is not null and public.is_venue_member(venue_id)))
  with check (public.is_organization_member(organization_id) or (venue_id is not null and public.is_venue_member(venue_id)));

create policy "nightops_members_all" on public.social_campaigns for all to authenticated
  using (public.is_organization_member(organization_id) or (venue_id is not null and public.is_venue_member(venue_id)))
  with check (public.is_organization_member(organization_id) or (venue_id is not null and public.is_venue_member(venue_id)));

-- calendar_connections: members may read tenant connections; only the connection
-- owner or a platform owner may create, update, or delete credentials.
create policy "nightops_members_select" on public.calendar_connections for select to authenticated
  using (public.is_platform_owner() or user_id = auth.uid()
    or public.is_organization_member(organization_id)
    or (venue_id is not null and public.is_venue_member(venue_id)));

create policy "nightops_owner_or_user_write" on public.calendar_connections for all to authenticated
  using (public.is_platform_owner() or user_id = auth.uid())
  with check (public.is_platform_owner() or user_id = auth.uid());

-- ============================================================
-- GROUP B: venue_id only (3)
-- ============================================================
create policy "nightops_members_all" on public.social_inbox for all to authenticated
  using (public.is_platform_owner() or (venue_id is not null and public.is_venue_member(venue_id)))
  with check (public.is_platform_owner() or (venue_id is not null and public.is_venue_member(venue_id)));

create policy "nightops_members_all" on public.social_mentions for all to authenticated
  using (public.is_platform_owner() or (venue_id is not null and public.is_venue_member(venue_id)))
  with check (public.is_platform_owner() or (venue_id is not null and public.is_venue_member(venue_id)));

create policy "nightops_members_all" on public.social_calendar for all to authenticated
  using (public.is_platform_owner() or (venue_id is not null and public.is_venue_member(venue_id)))
  with check (public.is_platform_owner() or (venue_id is not null and public.is_venue_member(venue_id)));

-- ============================================================
-- GROUP C: parent-FK scoped tables (10)
-- ============================================================
create policy "nightops_members_all" on public.availability_rules for all to authenticated
  using (exists (select 1 from public.availability_schedules s where s.id = availability_rules.schedule_id
    and (public.is_organization_member(s.organization_id) or (s.venue_id is not null and public.is_venue_member(s.venue_id)))))
  with check (exists (select 1 from public.availability_schedules s where s.id = availability_rules.schedule_id
    and (public.is_organization_member(s.organization_id) or (s.venue_id is not null and public.is_venue_member(s.venue_id)))));

create policy "nightops_members_all" on public.availability_overrides for all to authenticated
  using (exists (select 1 from public.availability_schedules s where s.id = availability_overrides.schedule_id
    and (public.is_organization_member(s.organization_id) or (s.venue_id is not null and public.is_venue_member(s.venue_id)))))
  with check (exists (select 1 from public.availability_schedules s where s.id = availability_overrides.schedule_id
    and (public.is_organization_member(s.organization_id) or (s.venue_id is not null and public.is_venue_member(s.venue_id)))));

create policy "nightops_members_all" on public.booking_equipment_allocations for all to authenticated
  using (exists (select 1 from public.calendar_bookings b where b.id = booking_equipment_allocations.booking_id
    and (public.is_organization_member(b.organization_id) or (b.venue_id is not null and public.is_venue_member(b.venue_id)))))
  with check (exists (select 1 from public.calendar_bookings b where b.id = booking_equipment_allocations.booking_id
    and (public.is_organization_member(b.organization_id) or (b.venue_id is not null and public.is_venue_member(b.venue_id)))));

create policy "nightops_members_all" on public.booking_form_fields for all to authenticated
  using (exists (select 1 from public.booking_calendars c where c.id = booking_form_fields.calendar_id
    and (public.is_organization_member(c.organization_id) or (c.venue_id is not null and public.is_venue_member(c.venue_id)))))
  with check (exists (select 1 from public.booking_calendars c where c.id = booking_form_fields.calendar_id
    and (public.is_organization_member(c.organization_id) or (c.venue_id is not null and public.is_venue_member(c.venue_id)))));

create policy "nightops_members_all" on public.booking_form_responses for all to authenticated
  using (exists (select 1 from public.calendar_bookings b where b.id = booking_form_responses.booking_id
    and (public.is_organization_member(b.organization_id) or (b.venue_id is not null and public.is_venue_member(b.venue_id)))))
  with check (exists (select 1 from public.calendar_bookings b where b.id = booking_form_responses.booking_id
    and (public.is_organization_member(b.organization_id) or (b.venue_id is not null and public.is_venue_member(b.venue_id)))));

create policy "nightops_members_all" on public.booking_notifications for all to authenticated
  using (exists (select 1 from public.calendar_bookings b where b.id = booking_notifications.booking_id
    and (public.is_organization_member(b.organization_id) or (b.venue_id is not null and public.is_venue_member(b.venue_id)))))
  with check (exists (select 1 from public.calendar_bookings b where b.id = booking_notifications.booking_id
    and (public.is_organization_member(b.organization_id) or (b.venue_id is not null and public.is_venue_member(b.venue_id)))));

create policy "nightops_members_all" on public.calendar_schedule_assignments for all to authenticated
  using (
    exists (select 1 from public.booking_calendars c where c.id = calendar_schedule_assignments.calendar_id
      and (public.is_organization_member(c.organization_id) or (c.venue_id is not null and public.is_venue_member(c.venue_id))))
    and (staff_user_id = auth.uid() or public.is_platform_owner())
  )
  with check (
    exists (select 1 from public.booking_calendars c where c.id = calendar_schedule_assignments.calendar_id
      and (public.is_organization_member(c.organization_id) or (c.venue_id is not null and public.is_venue_member(c.venue_id))))
    and (staff_user_id = auth.uid() or public.is_platform_owner())
  );

create policy "nightops_members_all" on public.show_request_tracks for all to authenticated
  using (exists (select 1 from public.show_requests r where r.id = show_request_tracks.show_request_id
    and (public.is_organization_member(r.organization_id) or (r.venue_id is not null and public.is_venue_member(r.venue_id)))))
  with check (exists (select 1 from public.show_requests r where r.id = show_request_tracks.show_request_id
    and (public.is_organization_member(r.organization_id) or (r.venue_id is not null and public.is_venue_member(r.venue_id)))));

create policy "nightops_members_all" on public.show_status_events for all to authenticated
  using (exists (select 1 from public.show_requests r where r.id = show_status_events.show_request_id
    and (public.is_organization_member(r.organization_id) or (r.venue_id is not null and public.is_venue_member(r.venue_id)))))
  with check (exists (select 1 from public.show_requests r where r.id = show_status_events.show_request_id
    and (public.is_organization_member(r.organization_id) or (r.venue_id is not null and public.is_venue_member(r.venue_id)))));

create policy "nightops_members_all" on public.show_team_assignments for all to authenticated
  using (
    exists (select 1 from public.show_requests r where r.id = show_team_assignments.show_request_id
      and (public.is_organization_member(r.organization_id) or (r.venue_id is not null and public.is_venue_member(r.venue_id))))
    and (staff_user_id = auth.uid() or public.is_platform_owner())
  )
  with check (
    exists (select 1 from public.show_requests r where r.id = show_team_assignments.show_request_id
      and (public.is_organization_member(r.organization_id) or (r.venue_id is not null and public.is_venue_member(r.venue_id))))
    and (staff_user_id = auth.uid() or public.is_platform_owner())
  );

-- ============================================================
-- GROUP D: guest-domain tables — fail-closed row tenant scope
-- ============================================================
-- These legacy tables do not all share the same tenant-key shape. Build each
-- policy from columns that actually exist: organization_id first, then the
-- parent guest's organization, then venue_id. If no tenant key exists, only
-- platform owners receive access.
do $$
declare
  target_table text;
  predicate text;
begin
  foreach target_table in array array[
    'guests',
    'guestlist',
    'hosts',
    'guest_communication_preferences',
    'entry_logs'
  ]
  loop
    if exists (
      select 1 from information_schema.columns c
      where table_schema = 'public' and c.table_name = target_table
        and column_name = 'organization_id'
    ) then
      predicate := 'public.is_organization_member(organization_id)';
    elsif exists (
      select 1 from information_schema.columns c
      where table_schema = 'public' and c.table_name = target_table
        and column_name = 'guest_id'
    ) then
      predicate := format(
        'exists (select 1 from public.guests g where g.id = %I.guest_id and public.is_organization_member(g.organization_id))',
        target_table
      );
    elsif exists (
      select 1 from information_schema.columns c
      where table_schema = 'public' and c.table_name = target_table
        and column_name = 'venue_id'
    ) then
      predicate := 'venue_id is not null and public.is_venue_member(venue_id)';
    else
      predicate := 'public.is_platform_owner()';
    end if;

    execute format(
      'create policy "nightops_members_all" on public.%I for all to authenticated using ((%s) or public.is_platform_owner()) with check ((%s) or public.is_platform_owner())',
      target_table, predicate, predicate
    );
  end loop;
end
$$;

-- ============================================================
-- GROUP E: flyers (1) — readable by all staff, writable by platform owner
-- ============================================================
create policy "nightops_members_read" on public.flyers for select to authenticated using (public.has_active_org_membership());
create policy "nightops_owner_all" on public.flyers for all to authenticated
  using (public.is_platform_owner()) with check (public.is_platform_owner());
