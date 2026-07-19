-- 014_cross_tenant_rls_remediation.sql
-- Idempotent remediation for environments where migration 013 was already
-- applied. Replaces every policy identified by PR #1 security review.

begin;

-- Personal calendar credentials: tenant members may read, but only the
-- connection owner or platform owner may mutate.
drop policy if exists "nightops_members_all" on public.calendar_connections;
drop policy if exists "nightops_members_select" on public.calendar_connections;
drop policy if exists "nightops_owner_or_user_write" on public.calendar_connections;

create policy "nightops_members_select" on public.calendar_connections
  for select to authenticated
  using (
    public.is_platform_owner()
    or user_id = auth.uid()
    or public.is_organization_member(organization_id)
    or (venue_id is not null and public.is_venue_member(venue_id))
  );

create policy "nightops_owner_or_user_write" on public.calendar_connections
  for all to authenticated
  using (public.is_platform_owner() or user_id = auth.uid())
  with check (public.is_platform_owner() or user_id = auth.uid());

-- A matching staff_user_id must never bypass the parent calendar tenant.
drop policy if exists "nightops_members_all" on public.calendar_schedule_assignments;
create policy "nightops_members_all" on public.calendar_schedule_assignments
  for all to authenticated
  using (
    exists (
      select 1
      from public.booking_calendars c
      where c.id = calendar_schedule_assignments.calendar_id
        and (
          public.is_organization_member(c.organization_id)
          or (c.venue_id is not null and public.is_venue_member(c.venue_id))
        )
    )
    and (staff_user_id = auth.uid() or public.is_platform_owner())
  )
  with check (
    exists (
      select 1
      from public.booking_calendars c
      where c.id = calendar_schedule_assignments.calendar_id
        and (
          public.is_organization_member(c.organization_id)
          or (c.venue_id is not null and public.is_venue_member(c.venue_id))
        )
    )
    and (staff_user_id = auth.uid() or public.is_platform_owner())
  );

-- A matching staff_user_id must never bypass the parent show-request tenant.
drop policy if exists "nightops_members_all" on public.show_team_assignments;
create policy "nightops_members_all" on public.show_team_assignments
  for all to authenticated
  using (
    exists (
      select 1
      from public.show_requests r
      where r.id = show_team_assignments.show_request_id
        and (
          public.is_organization_member(r.organization_id)
          or (r.venue_id is not null and public.is_venue_member(r.venue_id))
        )
    )
    and (staff_user_id = auth.uid() or public.is_platform_owner())
  )
  with check (
    exists (
      select 1
      from public.show_requests r
      where r.id = show_team_assignments.show_request_id
        and (
          public.is_organization_member(r.organization_id)
          or (r.venue_id is not null and public.is_venue_member(r.venue_id))
        )
    )
    and (staff_user_id = auth.uid() or public.is_platform_owner())
  );

-- Legacy guest-domain tables have different tenant-key shapes. Derive a
-- fail-closed row predicate from the actual table schema.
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
      where c.table_schema = 'public'
        and c.table_name = target_table
        and c.column_name = 'organization_id'
    ) then
      predicate := 'public.is_organization_member(organization_id)';
    elsif exists (
      select 1 from information_schema.columns c
      where c.table_schema = 'public'
        and c.table_name = target_table
        and c.column_name = 'guest_id'
    ) then
      predicate := format(
        'exists (select 1 from public.guests g where g.id = %I.guest_id and public.is_organization_member(g.organization_id))',
        target_table
      );
    elsif exists (
      select 1 from information_schema.columns c
      where c.table_schema = 'public'
        and c.table_name = target_table
        and c.column_name = 'venue_id'
    ) then
      predicate := 'venue_id is not null and public.is_venue_member(venue_id)';
    else
      predicate := 'public.is_platform_owner()';
    end if;

    execute format(
      'drop policy if exists "nightops_members_all" on public.%I',
      target_table
    );
    execute format(
      'create policy "nightops_members_all" on public.%I for all to authenticated using ((%s) or public.is_platform_owner()) with check ((%s) or public.is_platform_owner())',
      target_table, predicate, predicate
    );
  end loop;
end
$$;

-- Authenticated users without active staff membership cannot read flyers.
drop policy if exists "nightops_members_read" on public.flyers;
create policy "nightops_members_read" on public.flyers
  for select to authenticated
  using (public.has_active_org_membership());

commit;
