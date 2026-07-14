# W&W NightOps OS - Development Bootstrap Guide

This guide explains how to create development/test user accounts and their associated memberships. Auth users (passwords, email verification) **cannot** be safely created via SQL and must be provisioned through Supabase's Auth API.

## Prerequisites

1. Supabase project is live and connected in `.env.local`
2. Migration 003 (`003_wnw_access_control.sql`) has been applied
3. Seed data has been run (roles, permissions, organizations, venues)

## Option 1: Supabase Dashboard (Manual)

### Step 1: Create Auth Users

1. Go to your Supabase project → **Authentication** → **Users**
2. Click **"Add user"**
3. For each test persona below, enter:
   - Email: as specified
   - Password: temporary (note this down for local testing)
   - Auto Confirm: enable (skip email verification in dev)
4. Click **"Create user"** and note the generated `user_id`

### Step 2: Create Profiles & Memberships

For each user, run the following SQL in the Supabase SQL Editor:

```sql
-- Create the profile (one row per user)
insert into public.profiles(id, full_name, email, is_platform_owner)
values (
  '<USER_ID>',  -- from auth.users
  '<FULL_NAME>',
  '<EMAIL>',
  <IS_PLATFORM_OWNER>  -- true or false
);

-- Create organization membership
insert into public.organization_memberships(
  organization_id, user_id, role_id, status, invited_by
)
select
  o.id,
  '<USER_ID>',
  r.id,
  'active',
  null
from public.organizations o, public.roles r
where o.slug = 'w-and-w' and r.key = '<ORG_ROLE>';

-- Create venue memberships (per venue, if applicable)
insert into public.venue_memberships(
  organization_id, venue_id, user_id, role_id, status, invited_by
)
select
  v.organization_id,
  v.id,
  '<USER_ID>',
  r.id,
  'active',
  null
from public.venues v, public.roles r
where v.slug = '<VENUE_SLUG>' and r.key = '<VENUE_ROLE>';
```

## Option 2: Automated Bootstrap Script (Recommended)

### Setup

1. Create a git-ignored local file `scripts/.env.bootstrap` (never committed):

```bash
# scripts/.env.bootstrap (git-ignored)
SUPABASE_PROJECT_ID=<your-project-id>
SUPABASE_URL=<your-supabase-url>
SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>

# Optional: preload a persona set
BOOTSTRAP_PERSONAS=dev  # or: custom, test-all
```

2. Run the bootstrap script:

```bash
node scripts/bootstrap-personas.mjs
```

The script will:
- Create auth.users via `admin.createUser()`
- Insert profiles
- Insert org/venue memberships
- Log credentials to console (for local testing)

## Test Personas (19 total per spec)

### W&W Group-Level

| Email | Full Name | Role | Org | Venues | MFA | Notes |
|---|---|---|---|---|---|---|
| `owner@w-w.local` | Platform Owner | platform_owner | w-and-w | all | ✓ | Full system access |
| `org-owner@w-w.local` | Organization Owner | organization_owner | w-and-w | all | ✓ | W&W owner, sees all venues |
| `group-exec@w-w.local` | Group Executive | group_executive | w-and-w | none (implicit) | ✓ | Financial oversight, all venues readable |
| `finance@w-w.local` | Finance Controller | finance_controller | w-and-w | none | ✓ | Financial data only |
| `auditor@w-w.local` | Group Auditor | auditor | w-and-w | none | ✗ | Audit logs + reports only |

### ORA Club Dubai

| Email | Full Name | Role | Org | Venue | MFA |
|---|---|---|---|---|---|
| `gm-ora@w-w.local` | ORA General Manager | general_manager | w-and-w | ora | ✓ |
| `dm-ora@w-w.local` | ORA Duty Manager | duty_manager | w-and-w | ora | ✓ |
| `staff-ora@w-w.local` | ORA Staff | staff_member | w-and-w | ora | ✗ |

### Avenue Club

| Email | Full Name | Role | Org | Venue | MFA |
|---|---|---|---|---|---|
| `gm-avenue@w-w.local` | Avenue General Manager | general_manager | w-and-w | avenue | ✓ |
| `supervisor-avenue@w-w.local` | Avenue Supervisor | supervisor | w-and-w | avenue | ✗ |

### Black Tape

| Email | Full Name | Role | Org | Venue | MFA |
|---|---|---|---|---|---|
| `gm-bt@w-w.local` | Black Tape General Manager | general_manager | w-and-w | black-tape | ✓ |
| `auditor-bt@w-w.local` | Black Tape Auditor | auditor | w-and-w | black-tape | ✗ |

### Multi-Venue & Edge Cases

| Email | Full Name | Roles | Notes |
|---|---|---|---|
| `multi-supervisor@w-w.local` | Multi-Venue Supervisor | supervisor at ora + avenue | Tests multi-venue routing to /select-venue |
| `suspended@w-w.local` | Suspended User | general_manager (ora), status = suspended | Tests /unauthorized?reason=suspended flow |
| `no-access@w-w.local` | No Access User | (no memberships) | Tests /no-access route |

## Manual SQL for Each Persona

Once auth users are created in the dashboard, run these SQL snippets for each persona:

### Platform Owner

```sql
insert into public.profiles(id, full_name, email, is_platform_owner)
values ('<OWNER_USER_ID>', 'Platform Owner', 'owner@w-w.local', true);
```

### Organization Owner

```sql
insert into public.profiles(id, full_name, email, is_platform_owner)
values ('<ORG_OWNER_USER_ID>', 'Organization Owner', 'org-owner@w-w.local', false);

insert into public.organization_memberships(organization_id, user_id, role_id, status)
select o.id, '<ORG_OWNER_USER_ID>', r.id, 'active'
from public.organizations o, public.roles r
where o.slug = 'w-and-w' and r.key = 'organization_owner';
```

### ORA General Manager

```sql
insert into public.profiles(id, full_name, email)
values ('<GM_ORA_USER_ID>', 'ORA General Manager', 'gm-ora@w-w.local');

insert into public.venue_memberships(organization_id, venue_id, user_id, role_id, status)
select v.organization_id, v.id, '<GM_ORA_USER_ID>', r.id, 'active'
from public.venues v, public.roles r
where v.slug = 'ora' and r.key = 'general_manager';
```

### Suspended User

```sql
insert into public.profiles(id, full_name, email)
values ('<SUSPENDED_USER_ID>', 'Suspended User', 'suspended@w-w.local');

insert into public.venue_memberships(organization_id, venue_id, user_id, role_id, status)
select v.organization_id, v.id, '<SUSPENDED_USER_ID>', r.id, 'suspended'
from public.venues v, public.roles r
where v.slug = 'ora' and r.key = 'general_manager';
```

### Multi-Venue Supervisor

```sql
insert into public.profiles(id, full_name, email)
values ('<MULTI_USER_ID>', 'Multi-Venue Supervisor', 'multi-supervisor@w-w.local');

-- ORA
insert into public.venue_memberships(organization_id, venue_id, user_id, role_id, status)
select v.organization_id, v.id, '<MULTI_USER_ID>', r.id, 'active'
from public.venues v, public.roles r
where v.slug = 'ora' and r.key = 'supervisor';

-- Avenue
insert into public.venue_memberships(organization_id, venue_id, user_id, role_id, status)
select v.organization_id, v.id, '<MULTI_USER_ID>', r.id, 'active'
from public.venues v, public.roles r
where v.slug = 'avenue' and r.key = 'supervisor';
```

### No Access User

```sql
insert into public.profiles(id, full_name, email)
values ('<NO_ACCESS_USER_ID>', 'No Access User', 'no-access@w-w.local');

-- No memberships at all — this is the key difference
```

## Testing the Flow

### 1. Login as Platform Owner

```
Email: owner@w-w.local
Password: <as set during creation>
```

Expected: Redirect to `/owner/gateway` showing all three venue cards + Group Command card.

### 2. Login as ORA General Manager

```
Email: gm-ora@w-w.local
```

Expected: Redirect directly to `/v/ora/command` (single venue).

### 3. Login as Multi-Venue Supervisor

```
Email: multi-supervisor@w-w.local
```

Expected: Redirect to `/select-venue` with ora and avenue cards visible.

### 4. Login as Suspended User

```
Email: suspended@w-w.local
```

Expected: Logged in, then immediately signed out + redirect to `/unauthorized?reason=suspended`.

### 5. Login as No Access User

```
Email: no-access@w-w.local
```

Expected: Authenticated but no memberships → redirect to `/no-access`.

## MFA Testing (Optional)

For users with `requires_mfa=true`:

1. After login, should be redirected to `/auth/verify-mfa`
2. Enroll TOTP factor via the `/auth/mfa/setup` flow if not already enrolled
3. Complete the challenge to get `aal2` session
4. Proceed to actual destination

## Notes

- **Never commit real passwords** in seed files or scripts — always use git-ignored `.env.bootstrap` for sensitive values
- **Local dev only**: Use `DISABLE_AUTH_GATE=true` env var to skip auth when developing without test accounts
- **MFA in dev**: Optional for most personas. Only the "Platform Owner" and high-privilege roles truly require it per the spec
- **Email confirmation**: Set `Auto Confirm` in Dashboard when creating test users so they can log in immediately without email verification
- **Session duration**: Sessions in dev default to 1 hour. Extend via `SUPABASE_AUTH_EXTERNAL_JWT_SECRET` if needed for longer dev sessions
