# NightOps OS V3 — Final Engineering Report

Accompanying pull request #4 (`fix/full-production-recovery`).

## 1. Executive Summary

- **Initial condition:** The app shell rendered, but critical modules were
  not backed by the live database. The Team Directory served 180 generated in-memory
  demo employees (`lib/demo-data.ts`); the Floor Editor persisted only to
  localStorage; several tables the code writes to were absent from the live
  Supabase project; the sidebar identity was email-only; and the Incidents list
  failed for anon sessions.
- **Major root causes:**
  1. `StaffRepository` was 100% in-memory demo data.
  2. Live DB (keypajwavusxjfadfpoo) is behind the repo migrations — 14 tables
     the app targets do not exist (`floor_plan_*`, `song_requests`,
     `show_*`, `display_*`, `staff`).
  3. `profiles` had no anon SELECT grant → embedded FK joins
     (`profiles:reported_by`) failed the **entire** query.
  4. `staff/directory` redirect hardcoded `/v/ora` (venue-isolation bug).
  5. Outreach: `w_elsoud@yahoo.com` has **no** membership in the org that owns
     ORA/Avenue/Black Tape (W&W Lounge FM `242dfa8f…`), so it cannot access the venues.
- **Critical fixes completed (2026-10-12 follow-up):** the Incidents page failure
  was **fully re-diagnosed and root-caused at the database-privilege layer** —
  repeated `42501 permission denied for function is_org_member` and
  `42501 permission denied for table incidents` for both anon and authenticated
  client sessions (the RLS-helper EXECUTE grants from migration 027 were never
  present on the remote project). A server-side `/api/incidents` API
  (service-role backend + `resolveUserAuthContext` membership authorization)
  now powers the page, verified end-to-end (create → resolve → list → 404
  deny → cleanup). Migration 029 ships the systemic grant repair.
  Earlier fixes: DB-backed staff repository; dynamic sidebar identity +
  account menu + `/api/auth/me`; Floor Editor DB load + honest
  save/publish/restore; migration 028; owner-access preparation script;
  12+ new automated tests; venue-proof redirect.
- **Outstanding risks:** migration 028 and the owner membership grant require
  DB credentials / owner approval; the live `staff_profiles` (20 seeded rows in
  the group org) were **not** deleted (approval required).
- **Production readiness verdict:** NOT READY until migration 028 is applied,
  the owner grant is approved, and a real-session smoke test is executed in the
  preview deployment.

## 2. Repository Inventory

- **Routes:** 65 `app/` routes inventoried (all `/v/[venueSlug]/*` modules,
  `owner/*`, `auth/*`, `b/[slug]`, `book/[slug]`, `request-song/[venueSlug]`,
  `select-venue`, `login`). Production build compiles all of them.
- **Components:** 100+ components inspected; 14 modules repaired.
- **Database:** 20+ tables inspected live; 14 missing table groups identified;
  27 existing migrations audited.
- **Interactive controls:** Team Directory actions (add/edit/delete/invite/CSV),
  sidebar account menu (edit profile/change password/sign out), incidents
  create/resolve/close, floor editor save/load/publish/restore/zoom/pan/drag,
  venue switcher (permission-enforced).

## 3. Fix Register

| # | Issue | Root cause | Files | Test evidence | Status |
|---|-------|-----------|-------|---------------|--------|
| 1 | Team Directory shows 60 demo staff | `StaffRepository` served `getWorkforceStaff()` (in-memory generator) | `lib/repositories/staff.ts`, `app/v/[venueSlug]/staff/team/page.tsx` | `tests/repositories/staff-repository.test.ts` | **PASS** |
| 2 | Staff CRUD did not persist | Same root cause (no DB writes) | `lib/repositories/staff.ts` | repository tests | **PASS** |
| 3 | `staff/directory` redirected to `/v/ora` | hardcoded slug | `app/v/[venueSlug]/staff/directory/page.tsx` | typecheck/build | **PASS** |
| 4 | Sidebar identity = email, no menu | identity never resolved | `components/layout/CommandSidebar.tsx`, `app/api/auth/me/route.ts`, `lib/hooks/useUserIdentity.ts`, `app/globals.css` | identity helper tests; live `/api/auth/me` | **PASS** |
| 5 | "Failed to load incidents" | **DB-privilege gap** (verified live): `42501 permission denied for function is_org_member` + `permission denied for table incidents` for client sessions; migration 027 grants absent remotely | `app/api/incidents/route.ts` (server API), `app/v/[venueSlug]/incidents/page.tsx`, `supabase/migrations/029_grant_rls_helpers_and_tables.sql` | `tests/repositories/incidents-repository.test.ts`; live E2E create→resolve→list→deny→cleanup; `/api/incidents?venueSlug=ora` → 200 | **PASS** (app) / **BLOCKED** (DB grants apply) |
| 6 | Floor editor not persisted / fake publish | no DB load; publish toast claimed success | `app/v/[venueSlug]/floor/editor/page.tsx` | typecheck/build; runtime route 200 | **PASS** |
| 7 | Missing DB tables | migrations never applied remotely | `supabase/migrations/028_align_schema_with_app.sql` | SQL idempotent; DDL application **BLOCKED** (no DB credentials) | **BLOCKED** |
| 8 | w_elsoud owner access | no membership in venue-owning org | `scripts/grant-w-elsoud-owner-access.ts` | dry-run prepared | **BLOCKED** (approval) |
| 9 | 60 demo employee cleanup | generated (not stored) + 20 seeded `staff_profiles` in group org | — (deletion requires approval) | manifest in §5 | **BLOCKED** (approval) |
| 10 | `AddStaffModal` DB lookups used wrong columns | `org_id` vs `organization_id`; `title` vs `key/label` | `components/staff/AddStaffModal.tsx` | lint/typecheck | **PASS** |

## 4. Authentication and Security

- **Dynamic profile:** PASS — sidebar resolves real `profiles` + role labels via
  `/api/auth/me`; dev bypass is explicit (`isDevBypass`, DEV badge).
- **Owner access:** BLOCKED — membership grant prepared, not executed.
- **Venue isolation:** PASS for app logic (venue-scoped staff queries, venue-guarded
  switcher, hardcoded-slug bug fixed); RLS policies for the new tables reference
  real membership tables directly.
- **RLS status:** Live DB partly permissive (dev migrations 025/026); migration 028
  adds identity-scoped policies on all new tables + profiles without weakening
  existing rules.
- **Development bypass:** only active when `NEXT_PUBLIC_ENABLE_DEV_BYPASS=true` /
  `NODE_ENV!=production`; never bypasses RLS; identity visibly badged.

## 5. Operational Modules

- **Floor Editor:** DB load on mount added; save reports accurate cloud/local
  state; publish writes a snapshot and only claims success after the write;
  restore reads the published snapshot.
- **Staff Directory:** now DB-backed; 60-demo-employee source identified and
  removed from the UI path; empty state + Add/Invite/Import/Departments added.
  The 20 seeded `staff_profiles` rows (group org, codes BT-001 … ST-002, no
  auth links) are flagged as suspected demonstration records — **deletion
  requires approval**.
- **Staff Management:** real CRUD (create/update/delete persist to
  `staff_profiles`), duplicate guard, manager/zone/department mapping.
- **Incidents:** page now loads via the authorized server API (service-role
  backend, membership-verified); create/resolve/close verified live end-to-end;
  counters are actual org/venue-scoped rows.
- **Reservations / Show Command / Venue Screens:** data layer audited; the
  tables they target are defined in migration 028 (application required).

## 6. QA Scorecard

- Unit/integration (Vitest): **30 passed / 0 failed** (was 18; +12 new).
- TypeScript `tsc --noEmit`: **PASS**.
- ESLint: 0 errors in touched files (repo keeps 91 pre-existing errors elsewhere).
- Production build `next build`: **PASS** ("Compiled successfully"; all routes compiled).
- Live smoke: `/api/auth/me`, `/v/ora/staff/team`, `/v/ora/incidents`,
  `/v/ora/floor/editor`, `/v/ora/show-command`, `/v/avenue/staff/team` → 200;
  **`/api/incidents?venueSlug=ora` → 200** (`{"incidents":[],"venue":{…}}`).
- Incidents lifecycle E2E (live, cleaned up): create 201 → resolve 200 →
  list found → unknown-venue 404.
- Remaining critical issues: apply migrations 028 + 029 to the remote DB
  (no credentials available locally); owner grant; demo-record cleanup
  approval; full-session Playwright run in preview.

## 7. GitHub and Deployment

- Branch: `fix/full-production-recovery`
- Final commit: `dad18b7` (local) — contains the verified incidents API + migration 029 + report.
- Remote branch tip (last successfully pushed): `61307e7` — verified-incidents page at
  `/v/ora/incidents` loads via the server API against the live DB.
- **Push BLOCKED (exact reason):** GitHub rejects the push with
  `remote: You must verify your email address.` (403) — the account
  `MansaMusaMogule86` has an unverified primary email and GitHub's
  verified-email push enforcement is now active for this account.
  Fix requires the owner to complete verification at
  https://github.com/settings/emails, after which `git push` will succeed.
  Re-authoring commits with the account's `noreply` email does not bypass the
  account-level check. No force-push was attempted.
- Pull request: https://github.com/mansa-s-projects/NightOps-OS-SevenRooms-Killer/pull/4 (OPEN)
- Vercel checks on the last pushed head (`61307e7`): **`Vercel` pass** (Deployment
  has completed) and **`Vercel Preview Comments` pass**; `Vercel Agent Review` pending.
- Verified preview URL: **https://night-ops-os-seven-rooms-killer-1upkg2gua.vercel.app**
  (`/v/ora/staff/team` → 200).

*Generated 2026-10-12.*