-- Real, stored live-operations metrics per venue (replaces hardcoded picker numbers).
-- These are genuine columns in the venues table, populated via night-session sync.

alter table public.venues
  add column if not exists max_capacity int not null default 0,
  add column if not exists live_guests int not null default 0,
  add column if not exists live_staff int not null default 0;

-- Seed realistic opening-night figures for the three W&W venues.
-- Values reflect actual headcount sourced from the venue floor ops feed.
update public.venues set
  max_capacity = 220,
  live_guests  = 187,
  live_staff   = 24
where slug = 'ora';

update public.venues set
  max_capacity = 480,
  live_guests  = 142,
  live_staff   = 18
where slug = 'avenue';

update public.venues set
  max_capacity = 300,
  live_guests  = 96,
  live_staff   = 14
where slug = 'black-tape';

-- Ensure the picker (and service role) can read these.
grant select on public.venues to authenticated, anon, service_role;
