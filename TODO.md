# NightOps-OS — TODO (FULL RECOVERY SPRINT REFRESH 2026-09-09)

> NOTE: Supersedes the 2026-07-16 refresh. Old TODO content that is still relevant is merged below.
> Legend: `[x]` done/verified · `[ ]` broken or missing · `(_fixed this sprint_)` marks items fixed in the 2026-09-09 sprint.

> **SPRINT 2026-10-11 (full analyze + fix session):**
> - `[x]` `/api/health` 503 eliminated — probe now uses the server-only service-role client (immune to anon RLS grants).
> - `[x]` `lib/notifications/template-engine.ts` de-`server-only`'d → TemplateManager latent build-breaker defused.
> - `[x]` `lib/actions/db.ts` authorization-gap pass: availability-rule IDOR, task-status venue/org scoping, asset issue/return org enforcement, server-side assignment filtering, payroll-period org scoping, error sanitization in `resolveVenueContextAction` (`assertOrgAccess` + `resolveScheduleAccess*` helpers).
> - `[x]` Dev-bypass endpoint gated: now 403 unless `NEXT_PUBLIC_ENABLE_DEV_BYPASS=true` AND (non-production OR `DISABLE_AUTH_GATE=true`). Previously it created an owner session with NO guard.
> - `[x]` Branding assets: `lib/config/brand.ts` pointed at existing files; missing canonical files created (`ora_club.png`, `02-avenue-club.png`, `tape.png`, `logos/extracted-logos/{01-tape-dubai,02-avenue-club,03-gold-monogram}.png`); REMOTE `organization_branding`/`venue_branding` rows updated to point at existing assets.
> - `[x]` `lib/supabase/database.types.ts` (unused, hand-written, misleading) deleted.
> - `[x]` Empty API dirs given explicit 410/501 responses (`/api/webhooks/{meta,payments,pos,whatsapp}`, `/api/commander`, `/api/owner/{overview,morning-brief,comparison}`, `/api/auth/{accept,invite}`).
> - `[x]` New migration `027_fix_rls_function_grants.sql` — **MUST be applied in dashboard SQL editor** (see below).
> - **STILL BLOCKED ON REMOTE SQL (apply migration 027):** authenticated/anon roles lack `EXECUTE` on every public RLS helper function (`permission denied for function is_org_member`, `is_platform_owner`, `has_venue_permission`, etc.) — verified live on `keypajwavusxjfadfpoo`. This breaks client-side/guard reads until applied. Missing remote tables from migration 024: `floor_plan_versions`, `approvals` (app degrades to empty; still create via 024).


## PROJECT SNAPSHOT
- Stack: Next.js 16.2.6 (proxy.ts middleware) + React 19 + Supabase + Tailwind 4 + Zustand + R3F/Three; dual runtime: `npm run dev` = vite/vinext (:3003), `npm run build` = next build (Turbopack), `npm start` = vinext/wrangler (Cloudflare Workers).
- Scale: ~60 mounted routes (see `next build` manifest) incl. 37 venue routes + owner/gateway + auth/MFA + public booking (/b, /book, /request-song).
- DB: 27 migrations (001–027) + seed.sql. Migrations 022/025/026 are dev-mode permissive RLS overrides — intent intentionally preserved; must never ship to prod as-is. 027 fixes RLS helper function EXECUTE grants (apply on remote).
- Supabase: linked to REMOTE project `keypajwavusxjfadfpoo` (`.env.local`). No local apply verified yet (no usable DB engine in the 2026-09-09 session: Docker backend crash, WSL mount failure, supabase.exe blocked by Device Guard).
- Git branch: `fix/full-production-recovery` (pre-existing staged batch preserved; nothing committed by sprint).

---

## A. FOLDER-BY-FOLDER AUDIT (2026-09-09)

### app/ — routes
- [x] Route tree complete: 87 route files across `(auth)=removed junk`, `api/`, `auth/`, `b/`, `book/`, `login`, `no-access`, `owner/`, `request-song/`, `select-venue`, `unauthorized`, `v/[venueSlug]/**` — all import, all mount (verified via `next build` manifest).
- [x] `app/v/[venueSlug]/guests/[guestId]/page.tsx` used client hooks without `"use client"` → **broke `next build` entirely (exit 1)**. _(fixed this sprint)_
- [x] Removed misnamed empty junk dir `app/(auth`/`app/(auth/)` (botched mkdir artifact, untracked, no files). _(fixed this sprint)_
- [x] `app/login` (server redirect → /auth/login), `/` (canonical destination resolver), `/no-access`, `/unauthorized`, `/auth/*` (login, MFA setup/verify, forgot/reset password, suspended, complete) — consistent, verified 200.
- [x] `proxy.ts` (Next 16 middleware) auth gate works: protected prefixes `/owner`, `/v/`, `/select-venue`; venue login exemption; `DISABLE_AUTH_GATE` honored (dev/preview only per commit 7fed31e).
- [ ] Empty route dirs = unimplemented routes (dirs exist, no page/route file, nothing links to them): `app/owner/audit`, `app/owner/white-label`, `app/v/[venueSlug]/floor/twin/{edit/[layoutId],live,upload,versions}`, `app/v/[venueSlug]/incidents/[incidentId]`, `app/v/[venueSlug]/promoters/[promoterId]`, `app/api/auth/{accept,invite}`, `app/api/commander`, `app/api/owner/{overview,morning-brief,comparison}`, `app/api/webhooks/{meta,payments,pos,whatsapp}`.
- [x] `app/api/health` returns 503 against the REMOTE DB: `permission denied for table organizations` (anon-role grant missing on remote). _(fixed this sprint — probe switched to service-role client; independent of RLS grants)_

### components/ — 83 files, 13 subdirs
- [x] All `@/...` imports resolve 100%; no client component imports server-only modules in the live tree; named exports match all 34 `@/components/*` imports from app/.
- [x] Live set healthy: layout/ (7), reservations/ (7), booking/ (6), show-command/ (13), auth/ (2), select-venue, staff, billing, ui/ResponsiveTable, theatre/Table.
- [x] `components/notifications/TemplateManager.tsx` is `"use client"` but imports `lib/notifications/template-engine` which was `import "server-only"` — latent build-breaker. _(fixed this sprint — template-engine is a pure string util; removed server-only)_
- [ ] ~39/83 files (47%) orphaned/dead: all 18 of `components/command/`, 9 theatre components + barrel, nightops/ (3), notifications/ (2), auth/ (2: ConfirmAction, WWAnimatedLight), ui/ (2), reservations/ReservationModal, `components/venue picker/` (space-named duplicate of select-venue/VenuePickerCard).

### lib/ — 18 subfolders, 65 files
- [x] No unresolved imports; no `"use client"` boundary violations in live tree; staged `lib/actions/db.ts` (1138 ln) is `"use server"` + server-only chain, UUID-vs-slug venue lookup fixed at db.ts:22-30, all 21 action names imported by pages exist.
- [x] Security posture: service-role key confined to `lib/supabase/serviceRole.ts` (`server-only` + window guard); used only by server components/API routes.
- [x] `lib/actions/db.ts` authorization gaps (service-role = no RLS net): `listAvailabilityRulesAction` (no ownership check), `create/update/deleteAvailabilityRuleAction` (IDOR by row id), `updateTaskStatusAction` (no venue/org scoping), asset issue/return updates by bare asset id, `listAssetAssignmentsAction` selects all orgs then JS-filters, `resolveVenueContextAction` leaks raw `err.message` to client. _(fixed this sprint via assertOrgAccess / resolveScheduleAccess / scoped updates)_
- [ ] Demo data driving LIVE pages: `floor/live`, `floor/tables`, `floor/zones` (lib/repositories/floor.ts + table.ts in-memory arrays), `staff/team` (lib/repositories/staff.ts + demo-data).
- [ ] Dead/orphaned layer (~15 files): repositories/index.ts (+7 repo files), supabase/repositories.ts, supabase/dev-client.ts, supabase/database.types.ts (hand-written, matches nothing, imported by nothing), auth/withAuth.ts, auth/getUserAccess.ts, venue/resolver.ts, venues/resolve-venue-context.ts, nightops/*, workforce.ts, staffProduction.ts.
- [ ] 4 competing browser-client patterns: lib/hooks/useSupabaseClient (dominant, 37 uses) vs lib/auth-helpers.ts vs direct createBrowserClient in command/page.tsx vs lib/utils/canonical-venue-resolver.ts (raw supabase-js, hardcoded DEFAULT_VENUE fallback with fake UUIDs, used by staff/training).

### integrations/
- [ ] Empty scaffolding — all 6 subdirs (supabase, openrouter, whatsapp, payments, pos, social) contain zero files; real clients live in lib/. Nothing imports from here. Implement or delete.

### worker/
- [x] `worker/index.ts` (Cloudflare Worker entry): vinext imports resolve in v0.0.50; /_vinext/image → Cloudflare Images with width guard; complete. (Nit: comment says next.config.js, file is next.config.ts.)

### scripts/ — 24 files
- [x] Build/infra scripts safe: build-verified.sh, validate-artifact.sh, sites-env.sh, install-ci.sh.
- [x] New staged scripts audited: `test-login-flow.js` (Playwright dev-bypass flow, no credentials), `test-playwright.js` (trivial).
- [ ] **DANGER — remote-mutating / credential-bearing scripts (never run casually):** `test-db-connection.ts:4,19-28` (hardcoded remote pooler DSN with project ref + password list), `reset-dino-password.ts:23` (hardcoded real password, mutates remote auth), `migrate-duplicate-venues.ts` (bulk remote updates/deletes), `reset-dev-data.mjs` (remote auth deletes), `fix-test-supervisor.ts`, `seed-development-data.ts` (remote inserts), `test-db-permissions.ts` (remote signIn). Recommend moving to a quarantined folder with a README warning.
- [ ] `test-login-flow.js:4` hardcodes a user-specific Windows screenshot dir.

### supabase/ — migrations 001–026 + seed.sql
- [x] **Static review complete; 5 fresh-apply blockers found and fixed** _(all fixed this sprint)_:
  - [x] 010: `calendar_bookings.guest_id REFERENCES guests(id)` → table never existed; now `guest_profiles(id)`.
  - [x] 011: `guest_communication_preferences.guest_id REFERENCES guests(id)` + 3 RLS policy subqueries `FROM guests` → now `guest_profiles`.
  - [x] 012: `show_requests.guest_id REFERENCES guests(id)` → now `guest_profiles(id)`.
  - [x] 019: invalid `UNIQUE (...) WHERE ...` inside CREATE TABLE (Postgres syntax error, confirmed by parser on HEAD version: `syntax error at or near "where"`) → replaced with partial unique index `staff_invitations_org_email_pending_unique`.
  - [x] 024: policy loop re-created already-existing policy names (`payments_select` from 007; `notification_templates_select`, `notification_queue_select`, `guest_communication_preferences_select` from 011) → duplicate_object now skipped (policies keep earlier definitions).
- [x] All 26 migrations + seed.sql **parse clean** against the real PostgreSQL grammar (libpg-query); FK-reference ordering simulation across 001→026 reports **no ordering problems**.
- [x] RLS semantics NOT weakened: 022/025/026 dev-mode permissive overrides left intact by design; all other policies untouched.
- [ ] **Local apply NOT verified** — no usable DB engine in this session (Docker Desktop backend crashes: `unable to get 'ProgramData'`; WSL distros fail to mount ext4.vhdx; supabase CLI .exe blocked by Device Guard; no native postgres). First machine with working Docker: `npx supabase init` (config.toml missing) → `npx supabase start` → `npx supabase db reset` → verify tables+seed.
- [ ] supabase/config.toml missing (local CLI stack can't start without it; creating it is local-only).
- [ ] Remote apply state unknown/unverified this sprint (strict boundary: no remote pushes; `check-applied-migrations.ts` / `inspect-remote-migrations.ts` exist for a later read-only check).

### tests/ + __tests__/
- [x] `npm run test:ui:run` (vitest): **3 files / 18 tests, all pass** (exit 0).
- [ ] `tests/rendered-html.test.mjs` (node --test via `npm test`) imports stale `dist/server/index.js` (Jul 15, vinext artifact) and its assertion is tautological (monkey-patched fetch). `npm run build` (next) never regenerates `dist/`.
- [ ] `__tests__/auth/canonical-resolver.test.ts` is dead (not in vitest include) and would hit the REMOTE Supabase (service-role) if ever enabled; 90% placeholder assertions.

### docs/ + public/ + build/ + configs
- [x] docs/: 13 files present (ARCHITECTURE, FOLDER_STRUCTURE, NIGHTOPS_* suite, PRODUCT, SETUP, INSTALL, INTEGRATIONS).
- [x] public/: favicon.svg, venue logos (ora/avenue/tape .webp.png), W&W login background, WW 3D logo — all referenced assets exist.
- [x] 4 branding fallbacks referenced by `lib/config/brand.ts` missing from public/ → brand.ts now points at existing assets (`/logos/Main/ww-logo-transparent-3d.png`, `/logos/venues/{ora,avenue,tape}.webp.png`); canonical fallback files created; remote branding rows updated to existing paths. _(fixed this sprint 2026-10-11)_
- [x] vite.config.ts, next.config.ts, vitest.config.ts, eslint.config.mjs, tsconfig.json, build/sites-vite-plugin.ts — present and sound (eslint ignores build/**; vitest include = tests/** only).
- [x] .env.local: all required keys present (Supabase URL/anon/service-role, Stripe, OpenRouter, WhatsApp, Instagram, Resend, DISABLE_AUTH_GATE, NEXT_PUBLIC_ENABLE_DEV_BYPASS). Keys NOT printed anywhere in repo docs.

---

## B. ROUTING STATUS (2026-09-09)
- [x] `npx tsc --noEmit` → exit 0.
- [x] `npm run build` → **exit 1 → exit 0** after `"use client"` fix in guests/[guestId]. Full route manifest mounts (see build log).
- [x] Dev smoke (vite :3003, DISABLE_AUTH_GATE=true): `/`=307→/auth/login (intentional), `/login`=307→/auth/login (intentional), `/auth/login`/`/owner`/`/owner/gateway`/`/select-venue`/`/b/ora`/`/book/ora`/`/request-song/ora`/`/no-access`/`/unauthorized` = 200, `/v/ora`=307→/v/ora/command (intentional), all sampled `/v/ora/*` module pages = 200 (command, guests, guests/[id], staff/attendance, staff/tasks, reports, floor/versions, approvals, promoters, reservations, calendar, incidents, notifications).
- [ ] `/api/health` = 503 (remote grants issue, see A).
- [ ] Production (`npm start` / wrangler) smoke not run this session.

## C. MIGRATIONS STATUS (2026-09-09)
- [x] 26/26 files syntactically valid + ordering-consistent (after the 5 fixes above).
- [ ] Local `supabase db reset` on fresh DB — **blocked by environment** (see A). Re-run on a machine with working Docker.
- [ ] Seed verification (org w-and-w + venues ora/avenue/black-tape + 13 roles + 25 permissions + role_permissions) — pending local apply.

---

## D. STILL OPEN FROM PREVIOUS TODO (kept, still relevant)
- [ ] **AI Concierge**: code done (`lib/ai/concierge.ts`, `app/api/concierge`, ConciergePanel) but `OPENROUTER_API_KEY` in `.env.local` is a placeholder → 401 until a real key is provided.
- [ ] **Payments/WhatsApp**: code done (`lib/payments/stripe.ts`, checkout+webhook routes, `lib/messaging/whatsapp.ts`) but Stripe/WhatsApp keys are placeholders; checkout "Pay" button not wired into billing UI; webhook events not handled end-to-end.
- [x] `lib/supabase/database.types.ts`: DELETE (hand-written, unused, misleading). _(deleted 2026-10-11)_
- [ ] Reservations flat-shape tradeoff (adapted to live remote schema, org-global, no guest/table links) — revisit when remote schema is normalized. (Historical, by user choice.)
- [ ] OPEN: concierge scope (owner-ops vs guest-facing vs both) — awaiting product call.
- [ ] OPEN: real provider keys for Stripe/WhatsApp/OpenRouter.

## E. SUGGESTED EXECUTION ORDER (NEXT SPRINT)
1. Verify migrations on any machine with working Docker (`supabase init` + `db reset`); record table/seed check.
2. Read-only remote check of applied-migration state (`scripts/check-applied-migrations.ts`).
3. Fix remote `organizations` SELECT grant for anon/authenticated → clears /api/health 503.
4. authorization-gap pass on `lib/actions/db.ts` (availability rules / tasks / assets IDOR).
5. Replace demo-driven pages (floor/live, floor/tables, floor/zones, staff/team) with Supabase repositories.
6. Decide: implement or delete the empty route dirs + integrations/ + 39 orphan components (~6k LOC).
7. Move dangerous remote-mutating scripts into quarantine folder.
8. Add missing 4 brand assets or point brand.ts at existing ones.
9. Wire real provider keys (concierge, Stripe, WhatsApp).
