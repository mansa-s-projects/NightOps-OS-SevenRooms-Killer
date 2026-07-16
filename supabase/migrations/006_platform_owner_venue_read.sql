-- Platform owners must be able to read all venues (they are all-access in the app
-- guards). The command page queries venues with the browser anon client, which is
-- subject to RLS. Without this, an owner with no org_memberships row gets zero rows
-- and is bounced to /no-access. Allow is_platform_owner() on venue SELECT.
drop policy if exists venues_select on public.venues;
create policy venues_select on public.venues
  for select using (public.is_org_member(organization_id) or public.is_platform_owner());
