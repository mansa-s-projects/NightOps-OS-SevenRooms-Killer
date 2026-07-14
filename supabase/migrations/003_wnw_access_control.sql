-- W&W Lounge Multi-Tenant Access Control & RBAC Schema
-- Additive migration: extends 001/002, does not touch existing memberships/member_role or 001/002 shifts/attendance conflict

create extension if not exists "pgcrypto";

-- ============ ENUMS (role hierarchy split: org-tier vs venue-tier) ============

do $$ begin
  create type public.org_role as enum ('platform_owner','organization_owner','group_executive','finance_controller','auditor');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.venue_role as enum ('general_manager','duty_manager','supervisor','department_head','finance','hr','hostess','waiter','runner','bartender','cashier','security','promoter');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.membership_status as enum ('active','suspended','revoked');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.invitation_status as enum ('pending','accepted','revoked','expired');
exception when duplicate_object then null;
end $$;

-- ============ ALTER EXISTING TABLES ============

alter table public.profiles add column if not exists email text;
alter table public.profiles add column if not exists is_platform_owner boolean not null default false;

alter table public.audit_logs add column if not exists metadata jsonb not null default '{}';

-- ============ CORE RBAC TABLES ============

create table if not exists public.roles (
  id uuid primary key default gen_random_uuid(),
  key text unique not null,
  scope text not null check (scope in ('organization','venue')),
  label text not null,
  description text,
  requires_mfa boolean not null default false,
  is_system boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.permissions (
  id uuid primary key default gen_random_uuid(),
  key text unique not null,
  category text not null,
  description text
);

create table if not exists public.role_permissions (
  role_id uuid not null references public.roles on delete cascade,
  permission_id uuid not null references public.permissions on delete cascade,
  primary key (role_id, permission_id)
);

create table if not exists public.organization_memberships (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  role_id uuid not null references public.roles on delete restrict,
  status public.membership_status not null default 'active',
  invited_by uuid references public.profiles,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(organization_id, user_id)
);

create table if not exists public.venue_memberships (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations on delete cascade,
  venue_id uuid not null references public.venues on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  role_id uuid not null references public.roles on delete restrict,
  status public.membership_status not null default 'active',
  invited_by uuid references public.profiles,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(venue_id, user_id)
);

create table if not exists public.user_security_settings (
  user_id uuid primary key references public.profiles on delete cascade,
  mfa_required boolean not null default false,
  mfa_enrolled_at timestamptz,
  last_login_at timestamptz,
  last_password_change_at timestamptz,
  failed_login_count int not null default 0,
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.manager_invitations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations on delete cascade,
  email text not null,
  organization_role_id uuid references public.roles,
  venue_grants jsonb not null default '[]',
  require_mfa boolean not null default false,
  welcome_message text,
  token_hash text not null,
  status public.invitation_status not null default 'pending',
  invited_by uuid not null references public.profiles,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  accepted_user_id uuid references public.profiles,
  revoked_at timestamptz,
  revoked_by uuid references public.profiles,
  created_at timestamptz not null default now()
);

create unique index if not exists manager_invitations_pending_unique
  on public.manager_invitations(organization_id, lower(email))
  where status = 'pending';
create index if not exists manager_invitations_email_idx on public.manager_invitations(lower(email));
create index if not exists manager_invitations_token_hash_idx on public.manager_invitations(token_hash);

create table if not exists public.organization_branding (
  organization_id uuid primary key references public.organizations on delete cascade,
  display_name text not null,
  short_name text not null,
  primary_logo_path text,
  mark_logo_path text,
  favicon_path text,
  accent text not null default '#d8aa55',
  secondary_attribution text not null default 'Powered by NightOps OS',
  updated_at timestamptz not null default now()
);

create table if not exists public.venue_branding (
  venue_id uuid primary key references public.venues on delete cascade,
  display_name text not null,
  short_code text not null,
  logo_path text,
  accent text not null,
  theme text,
  updated_at timestamptz not null default now()
);

-- ============ ENABLE RLS ============

alter table public.roles enable row level security;
alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;
alter table public.organization_memberships enable row level security;
alter table public.venue_memberships enable row level security;
alter table public.user_security_settings enable row level security;
alter table public.manager_invitations enable row level security;
alter table public.organization_branding enable row level security;
alter table public.venue_branding enable row level security;

-- ============ SECURITY DEFINER FUNCTIONS ============

create or replace function public.is_platform_owner() returns boolean language sql stable security definer set search_path=public as $$
  select coalesce((select is_platform_owner from public.profiles where id = auth.uid()), false)
$$;

create or replace function public.is_organization_member(org uuid) returns boolean language sql stable security definer set search_path=public as $$
  select public.is_platform_owner() or exists(
    select 1 from public.organization_memberships om
    where om.user_id = auth.uid() and om.organization_id = org and om.status = 'active'
  )
$$;

create or replace function public.is_organization_owner(org uuid) returns boolean language sql stable security definer set search_path=public as $$
  select public.is_platform_owner() or exists(
    select 1 from public.organization_memberships om
    join public.roles r on r.id = om.role_id
    where om.user_id = auth.uid() and om.organization_id = org and om.status = 'active'
      and r.key in ('organization_owner')
  )
$$;

create or replace function public.is_venue_member(venue uuid) returns boolean language sql stable security definer set search_path=public as $$
  select public.is_platform_owner() or exists(
    select 1 from public.venue_memberships vm
    where vm.user_id = auth.uid() and vm.venue_id = venue and vm.status = 'active'
  ) or exists(
    select 1 from public.organization_memberships om
    join public.roles r on r.id = om.role_id
    join public.venues v on v.id = venue
    where om.user_id = auth.uid() and om.organization_id = v.organization_id
      and om.status = 'active' and r.key in ('organization_owner','group_executive')
  )
$$;

create or replace function public.has_organization_permission(org uuid, perm_key text) returns boolean language sql stable security definer set search_path=public as $$
  select public.is_platform_owner() or exists(
    select 1 from public.organization_memberships om
    join public.role_permissions rp on rp.role_id = om.role_id
    join public.permissions p on p.id = rp.permission_id
    where om.user_id = auth.uid() and om.organization_id = org
      and om.status = 'active' and p.key = perm_key
  )
$$;

create or replace function public.has_venue_permission(venue uuid, perm_key text) returns boolean language sql stable security definer set search_path=public as $$
  select public.is_platform_owner() or exists(
    select 1 from public.venue_memberships vm
    join public.role_permissions rp on rp.role_id = vm.role_id
    join public.permissions p on p.id = rp.permission_id
    where vm.user_id = auth.uid() and vm.venue_id = venue
      and vm.status = 'active' and p.key = perm_key
  ) or exists(
    select 1 from public.organization_memberships om
    join public.role_permissions rp on rp.role_id = om.role_id
    join public.permissions p on p.id = rp.permission_id
    join public.venues v on v.id = venue
    where om.user_id = auth.uid() and om.organization_id = v.organization_id
      and om.status = 'active' and p.key = perm_key
  )
$$;

-- ============ RLS POLICIES ============

-- roles: public read, system role only (no user insert)
create policy roles_select on public.roles for select using (true);

-- permissions: public read
create policy permissions_select on public.permissions for select using (true);

-- role_permissions: public read
create policy role_permissions_select on public.role_permissions for select using (true);

-- organization_memberships
create policy org_memberships_select on public.organization_memberships for select using (
  auth.uid() = user_id or public.has_organization_permission(organization_id, 'members.manage')
);
create policy org_memberships_insert on public.organization_memberships for insert with check (
  public.has_organization_permission(organization_id, 'members.manage') and
  public.is_organization_member(organization_id)
);
create policy org_memberships_update on public.organization_memberships for update using (
  public.has_organization_permission(organization_id, 'members.manage') and
  auth.uid() != user_id  -- prevent self-role-escalation
) with check (
  public.has_organization_permission(organization_id, 'members.manage') and
  public.is_organization_member(organization_id)
);

-- venue_memberships
create policy venue_memberships_select on public.venue_memberships for select using (
  auth.uid() = user_id or public.has_venue_permission(venue_id, 'members.manage')
);
create policy venue_memberships_insert on public.venue_memberships for insert with check (
  public.has_venue_permission(venue_id, 'members.manage') and
  public.is_venue_member(venue_id)
);
create policy venue_memberships_update on public.venue_memberships for update using (
  public.has_venue_permission(venue_id, 'members.manage') and
  auth.uid() != user_id
) with check (
  public.has_venue_permission(venue_id, 'members.manage') and
  public.is_venue_member(venue_id)
);

-- user_security_settings
create policy user_security_settings_select on public.user_security_settings for select using (
  auth.uid() = user_id or public.is_platform_owner()
);
create policy user_security_settings_update on public.user_security_settings for update using (
  auth.uid() = user_id or public.is_platform_owner()
) with check (
  auth.uid() = user_id or public.is_platform_owner()
);

-- manager_invitations (service-role only, or view by org-level access)
create policy manager_invitations_select on public.manager_invitations for select using (
  public.has_organization_permission(organization_id, 'invitations.manage')
);
create policy manager_invitations_insert on public.manager_invitations for insert with check (
  public.has_organization_permission(organization_id, 'invitations.manage')
);
create policy manager_invitations_update on public.manager_invitations for update using (
  public.has_organization_permission(organization_id, 'invitations.manage')
) with check (
  public.has_organization_permission(organization_id, 'invitations.manage')
);

-- organization_branding (public read for pre-auth login, locked write)
create policy org_branding_select on public.organization_branding for select using (true);
create policy org_branding_update on public.organization_branding for update using (
  public.has_organization_permission(organization_id, 'branding.manage')
) with check (
  public.has_organization_permission(organization_id, 'branding.manage')
);

-- venue_branding (public read for pre-auth login, locked write)
create policy venue_branding_select on public.venue_branding for select using (true);
create policy venue_branding_update on public.venue_branding for update using (
  public.has_venue_permission(venue_id, 'branding.manage')
) with check (
  public.has_venue_permission(venue_id, 'branding.manage')
);

-- Note: Add RLS policies to 001 tables that currently have RLS enabled but no policy:
-- organizations, staff_profiles, shifts, floor_tables, promoters, promoter_attributions,
-- approval_requests, incidents, integrations, audit_logs — each gets standard org/venue member checks.
-- This is a follow-up task to be completed in a 003b migration or manually via dashboard.
