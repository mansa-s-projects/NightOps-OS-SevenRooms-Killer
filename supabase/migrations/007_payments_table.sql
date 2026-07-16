-- Payment records created via Stripe Checkout (minimum spends, pre-payments, etc.)
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  organization_id uuid references public.organizations(id) on delete cascade,
  venue_id uuid references public.venues(id) on delete set null,
  amount integer not null,                      -- smallest currency unit (fils/cents)
  currency text not null default 'aed',
  description text,
  status text not null default 'pending'
    check (status in ('pending','succeeded','failed','refunded','cancelled')),
  stripe_session_id text,
  stripe_payment_intent text,
  stripe_customer_email text,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists payments_org_idx on public.payments (organization_id);
create index if not exists payments_status_idx on public.payments (status);

-- RLS: org members + platform owners can read payments; writes handled server-side (service role).
alter table public.payments enable row level security;

drop policy if exists payments_select on public.payments;
create policy payments_select on public.payments
  for select using (
    public.is_org_member(organization_id) or public.is_platform_owner()
  );

-- Keep the table readable/writable by service role (used by webhook + API routes).
grant select, insert, update, delete on public.payments to service_role;
grant select on public.payments to authenticated, anon;
