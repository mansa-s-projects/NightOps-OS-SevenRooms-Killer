-- Phase 3: Promoters Venue Repair
-- Adds venue_id to promoters table and establishes proper RLS policies

-- Add venue_id column to promoters table
alter table public.promoters add column venue_id uuid references public.venues on delete cascade;

-- Create index for efficient venue filtering
create index idx_promoters_venue on public.promoters(venue_id);
create index idx_promoters_org_venue on public.promoters(organization_id, venue_id);

-- Update existing promoter_attributions to include venue reference if not present
alter table public.promoter_attributions add column promoter_venue_id uuid references public.venues on delete cascade;
create index idx_promoter_attr_venue on public.promoter_attributions(promoter_venue_id);

-- Add RLS policy for promoters (venue-scoped read)
create policy promoters_venue_access on public.promoters for select
  using (
    public.is_org_member(organization_id) and
    (venue_id is null or exists(
      select 1 from public.memberships
      where user_id = auth.uid()
      and organization_id = promoters.organization_id
      and (venue_id is null or venue_id = promoters.venue_id)
    ))
  );

-- Add RLS policy for promoters (insert)
create policy promoters_insert on public.promoters for insert
  with check (
    public.is_org_member(organization_id) and
    exists(
      select 1 from public.memberships
      where user_id = auth.uid()
      and organization_id = promoters.organization_id
      and role in ('platform_owner', 'organization_owner', 'general_manager', 'group_executive')
    )
  );

-- Add RLS policy for promoters (update)
create policy promoters_update on public.promoters for update
  using (
    public.is_org_member(organization_id) and
    exists(
      select 1 from public.memberships
      where user_id = auth.uid()
      and organization_id = promoters.organization_id
      and role in ('platform_owner', 'organization_owner', 'general_manager', 'group_executive')
    )
  )
  with check (
    public.is_org_member(organization_id) and
    exists(
      select 1 from public.memberships
      where user_id = auth.uid()
      and organization_id = promoters.organization_id
      and role in ('platform_owner', 'organization_owner', 'general_manager', 'group_executive')
    )
  );

-- Add RLS policy for promoter_attributions (venue-scoped)
create policy promoter_attr_venue_access on public.promoter_attributions for select
  using (
    public.is_org_member(organization_id) and
    exists(
      select 1 from public.memberships
      where user_id = auth.uid()
      and organization_id = promoter_attributions.organization_id
      and (venue_id is null or venue_id = promoter_attributions.venue_id)
    )
  );
