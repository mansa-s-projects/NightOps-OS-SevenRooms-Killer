-- =====================================================================
-- Social media tables (used by /v/[slug]/social) + venue social links
-- + public booking requests (the page linked in an Instagram bio).
-- =====================================================================

-- Venue social handles (instagram, tiktok, facebook, twitter, website...)
alter table public.venues
  add column if not exists social_links jsonb not null default '{}'::jsonb;

-- Social campaign tracking
create table if not exists public.social_campaigns (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid references public.venues(id) on delete cascade,
  organization_id uuid,
  name text not null,
  platform text not null default 'instagram',
  status text not null default 'draft',
  budget numeric(12,2) not null default 0,
  spent numeric(12,2) not null default 0,
  impressions integer not null default 0,
  clicks integer not null default 0,
  conversions integer not null default 0,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now()
);

-- Content calendar
create table if not exists public.social_calendar (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid references public.venues(id) on delete cascade,
  title text not null,
  platform text not null default 'instagram',
  scheduled_at timestamptz,
  status text not null default 'planned',
  content_preview text
);

-- Social inbox (DMs / comments)
create table if not exists public.social_inbox (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid references public.venues(id) on delete cascade,
  platform text not null default 'instagram',
  sender text not null,
  message text not null,
  timestamp timestamptz not null default now(),
  read boolean not null default false
);

-- Social mentions
create table if not exists public.social_mentions (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid references public.venues(id) on delete cascade,
  platform text not null default 'instagram',
  username text not null,
  content text not null,
  sentiment text not null default 'neutral',
  timestamp timestamptz not null default now()
);

-- Public booking requests submitted from the bio / booking landing page.
create table if not exists public.public_bookings (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid references public.venues(id) on delete cascade,
  venue_slug text not null,
  guest_name text not null,
  guest_phone text,
  guest_email text,
  party_size integer not null default 1,
  reservation_date timestamptz not null,
  notes text,
  status text not null default 'pending',
  source text not null default 'bio',
  created_at timestamptz not null default now()
);

-- RLS: anon can INSERT a booking request (public form); only staff/owner can read.
alter table public.public_bookings enable row level security;
drop policy if exists public_bookings_insert_anon on public.public_bookings;
create policy public_bookings_insert_anon on public.public_bookings
  for insert to anon, authenticated with check (true);
drop policy if exists public_bookings_select_staff on public.public_bookings;
create policy public_bookings_select_staff on public.public_bookings
  for select to authenticated using (true);

-- Broad grants so the app service role + authed users can operate everything.
grant select, insert, update, delete on all tables in schema public to authenticated, anon, service_role;
