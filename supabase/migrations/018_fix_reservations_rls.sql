-- Fix: Reservations RLS Policy Regression
-- Migration 004 incorrectly set reservations policy to platform_owner only
-- This migration restores proper organization-scoped access

-- Drop the broken policy
drop policy if exists reservations_rls on public.reservations;

-- Create correct policy: organization members can access their org's reservations
create policy reservations_access_org_members on public.reservations
for select using (public.is_org_member(organization_id));

create policy reservations_insert_org_members on public.reservations
for insert with check (public.is_org_member(organization_id));

create policy reservations_update_org_members on public.reservations
for update using (public.is_org_member(organization_id))
with check (public.is_org_member(organization_id));

create policy reservations_delete_org_members on public.reservations
for delete using (public.is_org_member(organization_id));
