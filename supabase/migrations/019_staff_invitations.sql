-- ═══════════════════════════════════════════════════════════
-- 019_staff_invitations.sql
-- ═══════════════════════════════════════════════════════════
-- Enhanced staff invitation system for W&W organization
-- Supports: venue-specific roles, expiring tokens, single-use codes

-- ============================================================
-- STAFF INVITATIONS TABLE (enhanced)
-- ============================================================

create table if not exists public.staff_invitations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations on delete cascade,
  invited_by uuid not null references public.profiles,

  -- Invited person
  staff_name text not null,
  staff_email text not null,

  -- Invitation details
  role_id uuid not null references public.roles on delete restrict,
  venue_ids uuid[] not null default '{}',  -- Array of authorized venue IDs
  additional_permissions jsonb default '{}'::jsonb,

  -- Status and tokens
  status text not null default 'pending' check (status in ('pending','accepted','expired','revoked')),
  invitation_token_hash text not null unique,  -- Hashed token for security
  accepted_by uuid references public.profiles on delete set null,
  accepted_at timestamptz,
  revoked_at timestamptz,
  revoked_by uuid references public.profiles on delete set null,

  -- Expiry
  expires_at timestamptz not null,  -- Token expiry
  created_at timestamptz not null default now()
);

-- Partial unique constraint: PostgreSQL does not allow "UNIQUE (...) WHERE ..."
-- inside CREATE TABLE, so express it as a partial unique index instead.
create unique index if not exists staff_invitations_org_email_pending_unique
  on public.staff_invitations(organization_id, staff_email, status)
  where status = 'pending';

create index if not exists staff_invitations_org on public.staff_invitations(organization_id);
create index if not exists staff_invitations_email on public.staff_invitations(lower(staff_email));
create index if not exists staff_invitations_token on public.staff_invitations(invitation_token_hash);
create index if not exists staff_invitations_expires on public.staff_invitations(expires_at);
create index if not exists staff_invitations_status on public.staff_invitations(status);

-- ============================================================
-- INVITATION ACCEPTANCE LOG
-- ============================================================

create table if not exists public.invitation_acceptance_logs (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.staff_invitations on delete cascade,
  user_id uuid references public.profiles on delete set null,
  accepted_at timestamptz not null default now(),
  ip_address inet,
  user_agent text,
  created_at timestamptz not null default now()
);

create index if not exists invitation_logs_invitation on public.invitation_acceptance_logs(invitation_id);
create index if not exists invitation_logs_user on public.invitation_acceptance_logs(user_id);

-- ============================================================
-- RLS POLICIES
-- ============================================================

alter table public.staff_invitations enable row level security;
alter table public.invitation_acceptance_logs enable row level security;

-- Staff invitations: Only org members with team.invite permission
create policy staff_invitations_select on public.staff_invitations
  for select using (
    public.is_organization_member(organization_id)
  );

create policy staff_invitations_insert on public.staff_invitations
  for insert with check (
    public.has_organization_permission(organization_id, 'team.invite')
  );

create policy staff_invitations_update on public.staff_invitations
  for update using (
    public.has_organization_permission(organization_id, 'team.invite')
  ) with check (
    public.has_organization_permission(organization_id, 'team.invite')
  );

-- Invitation logs: Only org members
create policy invitation_logs_select on public.invitation_acceptance_logs
  for select using (
    exists(select 1 from public.staff_invitations si
           where si.id = invitation_id
           and public.is_organization_member(si.organization_id))
  );

-- ============================================================
-- HELPER FUNCTIONS
-- ============================================================

-- Create a staff invitation
create or replace function public.create_staff_invitation(
  p_organization_id uuid,
  p_staff_name text,
  p_staff_email text,
  p_role_id uuid,
  p_venue_ids uuid[],
  p_invited_by uuid,
  p_expires_at timestamptz default now() + interval '7 days'
) returns json as $$
declare
  v_invitation_id uuid;
  v_token text;
  v_token_hash text;
begin
  -- Generate secure token
  v_token := encode(gen_random_bytes(32), 'hex');
  v_token_hash := encode(digest(v_token, 'sha256'), 'hex');

  -- Create invitation
  insert into public.staff_invitations (
    organization_id,
    staff_name,
    staff_email,
    role_id,
    venue_ids,
    invited_by,
    invitation_token_hash,
    expires_at
  ) values (
    p_organization_id,
    p_staff_name,
    p_staff_email,
    p_role_id,
    p_venue_ids,
    p_invited_by,
    v_token_hash,
    p_expires_at
  )
  returning id into v_invitation_id;

  return json_build_object(
    'invitation_id', v_invitation_id,
    'token', v_token,
    'email', p_staff_email,
    'expires_at', p_expires_at
  );
end;
$$ language plpgsql security definer set search_path = public;

-- Revoke an invitation
create or replace function public.revoke_staff_invitation(
  p_invitation_id uuid,
  p_revoked_by uuid
) returns boolean as $$
begin
  update public.staff_invitations
  set status = 'revoked',
      revoked_at = now(),
      revoked_by = p_revoked_by
  where id = p_invitation_id
  and status in ('pending', 'accepted');

  return found;
end;
$$ language plpgsql security definer set search_path = public;

-- Get invitation by token (for acceptance flow)
create or replace function public.get_invitation_by_token(
  p_token_hash text
) returns table (
  invitation_id uuid,
  organization_id uuid,
  staff_email text,
  role_id uuid,
  venue_ids uuid[],
  expires_at timestamptz,
  is_expired boolean
) as $$
begin
  return query
  select
    si.id,
    si.organization_id,
    si.staff_email,
    si.role_id,
    si.venue_ids,
    si.expires_at,
    si.expires_at < now() as is_expired
  from public.staff_invitations si
  where si.invitation_token_hash = p_token_hash
  and si.status = 'pending';
end;
$$ language plpgsql security definer set search_path = public;

-- ============================================================
-- GRANTS
-- ============================================================

grant execute on function public.create_staff_invitation to authenticated, service_role;
grant execute on function public.revoke_staff_invitation to authenticated, service_role;
grant execute on function public.get_invitation_by_token to anon, authenticated, service_role;
