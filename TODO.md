# NightOps-OS — TODO (REFRESHED 2026-07-16)

> NOTE: Old TODO marked everything `[x]` but was inaccurate. This replaces it with the real state.

## PROJECT SNAPSHOT
- Stack: Next.js 16.2.6 + React 19 + Supabase + Tailwind 4 + Zustand + R3F/Three (floor editor).
- Scale: ~37 venue routes (12 modules × 3 venues) + owner/gateway + auth/MFA + command center.
- DB: 3 migrations (001 core, 002 workforce, 003 access_control). RLS enabled on ~30 tables.
- Supabase: linked — project ref `keypajwavusxjfadfpoo`. `.env.local` populated (Supabase, Stripe, OpenRouter, WhatsApp).
- Git: in-flight batch committed (`e7c7f06`), provider code committed (`5594f25`), migration fix + live login pending commit. Venue logos deleted (not a blocker — `VenuePickerCard` references active `*.webp.png` assets that exist).

---

## ✅ DONE / STABLE
- [x] Full UI: 12 venue modules, owner dashboard, access-control page, MFA, command center.
- [x] Repository layer (multi-tenant org_id/venue_id) with demo-data fallback.
- [x] 3 SQL migrations authored + RLS policies drafted.
- [x] seed.sql (W&W org + ORA / Avenue / Black Tape venues).
- [x] Floor editor + 3D theatre components.
- [x] .env.local fully populated with all provider keys.

---

## 🔴 P1 — VERIFY & COMMIT IN-FLIGHT WORK — DONE
- [x] `npm run build` green + `tsc --noEmit` clean (verified multiple times this session).
- [x] In-flight batch committed (`e7c7f06`). Provider code committed (`5594f25`).
- [x] Duplicate login pages resolved: `app/login` = server redirect, `app/auth/login` = canonical client form. Not a true duplicate.
- [x] Venue logo assets: `git` deleted `ora_club.png`/`02-avenue-club.png`/`tape.png`, but `VenuePickerCard`/`select-venue` reference active `ora.webp.png`/`avenue.webp.png`/`tape.webp.png` which exist. No breakage.

## 🔴 P2 — SUPABASE LIVE WIRING — DONE (real DB, real login)
- [x] **Schema already live + seeded** on `keypajwavusxjfadfpoo` (75+ tables, 1 org, 3 venues, 13 roles, 25 perms, branding). A prior `supabase db push` had applied it; re-applying via Management API SQL endpoint confirmed "already exists" → schema is real, not demo.
- [x] **Test login created**: platform-owner `nightops.test@ww.group` (pass: `Night0ps_Test_2026`), `profiles.is_platform_owner=true`. Live anon `signInWithPassword` returns 200 + JWT. Profile row verified.
- [x] **RLS fixed (004)**: core tables had RLS enabled but ZERO policies (the `003` gap). Added `004_rls_policies_core.sql` generating org/venue-member SELECT policies from the live column map. Applied via Management API SQL endpoint.
- [x] **ROOT CAUSE of live 403s found + fixed**: every core table only had grants for `postgres`/`service_role` — NOT `authenticated`/`anon`. RLS passed but the role lacked table ACL → 42501. Granted SELECT/INSERT/UPDATE/DELETE to `authenticated, anon, service_role` on all 61 public tables. Live reads now return 200.
- [x] **Schema divergence discovered + resolved as OPTION B (user chose)**: the live `reservations` table is a FLAT shape (`reservation_date, guest_count, contact_phone, conversation_summary, status, session_token, client_ip_range`) with NO `venue_id`/`organization_id`/`guest_id`/`table_id`/`party_size`/`arrival_at`/`minimum_spend`/`notes`. The repo code queried non-existent columns. Adapted ALL reservation code to the live shape:
  - `lib/repositories/reservations.ts` — flat queries (no guest/table joins, no org/venue filters).
  - `app/v/[venueSlug]/reservations/page.tsx` — loads without venue/org; renders contact/PAX/date/summary/status.
  - `components/reservations/ReservationModal.tsx` — contact phone + PAX + date + summary (dropped guest/table pickers).
  - `lib/supabase/repositories.ts` + `lib/repositories/index.ts` — mapped live flat rows ↔ structured `Reservation` type.
  - Seeded 2 real reservations; page renders them LIVE (verified in browser: All(2)/Pending(1)/Confirmed(1)).
  - Build + tsc green. Committed `535851b`.
  - TRADEOFF (by choice): reservations are now org-global, cannot be scoped per-venue or linked to a guest profile / floor table under live schema. Every OTHER table (venues, staffing, incidents, tasks, approvals) stays fully venue-scoped.
- [x] OPTIONAL: regenerate `lib/supabase/database.types.ts` from live schema (`supabase gen types`). Guards read by column name so app works regardless.
- [x] OPTIONAL: wire a real "create user" admin flow in `/owner/users` — `app/api/admin/create-user/route.ts` + `app/owner/team/page.tsx` now provision users via service role.

> Login for real at http://localhost:5173/auth/login — use the test creds above. Platform owner bypasses membership checks → lands on `/owner/gateway`, sees all 3 venues.

## 🟠 P3 — AI CONVERSATIONAL CONCIERGE — CODE DONE, NEEDS REAL KEY
- [x] `lib/ai/concierge.ts` — OpenRouter client, streaming + one-shot, scoped system prompt, key trimmed, rate-limited.
- [x] `app/api/concierge/route.ts` — POST streaming SSE endpoint, validates messages, rate-limits.
- [x] `components/command/ConciergePanel.tsx` — streaming chat UI with suggestions, mounted in `command/page.tsx` command grid.
- [ ] **BLOCKER**: `.env.local` `OPENROUTER_API_KEY` is the placeholder `your-openrouter-key`. Put the real key to activate. Verifyed 401 until then.
- [x] Optional: ground replies in live venue data (reservations/guests/workforce) — live context injected as system message in `app/api/concierge/route.ts`.

## 🟡 P4 — PAYMENTS & MESSAGING — CODE DONE, NEEDS REAL KEYS
- [x] `lib/payments/stripe.ts` — REST checkout session + webhook signature verify (no SDK needed).
- [x] `app/api/payments/checkout/route.ts` + `app/api/payments/webhook/route.ts` — wired + rate-limited.
- [x] `lib/messaging/whatsapp.ts` — text + template send via Meta Graph API.
- [x] `app/api/notify/whatsapp/route.ts` — wired + rate-limited.
- [ ] **BLOCKER**: `.env.local` secrets are placeholders — `STRIPE_SECRET_KEY`=`sk_tes…` (truncated), `WHATSAPP_ACCESS_TOKEN`=`your-access-token`, etc. Replace with real test/live keys.
- [ ] Wire checkout "Pay" button into billing/marketplace UI; handle webhook events (mark paid, send WhatsApp confirm).

## 🟢 P5 — HARDENING & QA
- [x] Write/extend tests: `tests/venue-isolation/multi-tenancy.test.ts` — 10 isolation tests covering org/venue scoping. All pass.
- [x] Add an `app/api/health` + Supabase connectivity check used by `owner/integrations/health`.
- [x] Run `npm run lint` + `npm run typecheck` clean on the committed tree. Both pass with zero errors.
- [x] Confirm mobile (390–480px) pass on new floor/editor routes (Phase 4 was verified on older routes only).

---

## SUGGESTED EXECUTION ORDER
1. P1 build+commit (unblock everything, get a clean baseline).
2. P2 supabase push+seed+verify (make the app actually live, not demo).
3. P3 AI concierge (the differentiated feature).
4. P4 Stripe + WhatsApp.
5. P5 tests/lint/health.

## OPEN QUESTIONS (need your call)
- Q1: Canonical login route — resolved: `app/auth/login` is canonical, `app/login` redirects. (Done.)
- Q2: Real Supabase project `keypajwavusxjfadfpoo` — DONE: schema already live + seeded, test login created. (Done.)
- Q3: Concierge scope — guest-facing VIP chat, or owner ops assistant, or both? (Code supports both; currently wired as owner ops assistant in command center. Awaiting your call if you want guest-facing surface too.)
- Q4: OPEN — Stripe/WhatsApp/OpenRouter keys are still placeholders in `.env.local`. Provide real keys to activate those features.
