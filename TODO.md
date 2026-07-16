# NightOps-OS — TODO (REFRESHED 2026-07-16)

> NOTE: Old TODO marked everything `[x]` but was inaccurate. This replaces it with the real state.

## PROJECT SNAPSHOT
- Stack: Next.js 16.2.6 + React 19 + Supabase + Tailwind 4 + Zustand + R3F/Three (floor editor).
- Scale: ~37 venue routes (12 modules × 3 venues) + owner/gateway + auth/MFA + command center.
- DB: 3 migrations (001 core, 002 workforce, 003 access_control). RLS enabled on ~30 tables.
- Supabase: linked — project ref `keypajwavusxjfadfpoo`. `.env.local` populated (Supabase, Stripe, OpenRouter, WhatsApp).
- Git: **30+ modified files uncommitted** + untracked new routes (floor/editor, deployment, inventory, revenue-heatmaps, api/auth). Venue logos deleted (asset consolidation pending).

---

## ✅ DONE / STABLE
- [x] Full UI: 12 venue modules, owner dashboard, access-control page, MFA, command center.
- [x] Repository layer (multi-tenant org_id/venue_id) with demo-data fallback.
- [x] 3 SQL migrations authored + RLS policies drafted.
- [x] seed.sql (W&W org + ORA / Avenue / Black Tape venues).
- [x] Floor editor + 3D theatre components.
- [x] .env.local fully populated with all provider keys.

---

## 🔴 P1 — VERIFY & COMMIT IN-FLIGHT WORK (do first)
- [ ] **Run `npm run build`** to confirm current 30+ uncommitted edits still compile (build was green before this batch — must re-verify before committing).
- [ ] **Commit the in-flight batch**: `git add -A && git commit -m "phase5: venue modules + floor editor + auth refinements"`.
- [ ] Resolve the **duplicate login pages**: `app/login/page.tsx` AND `app/auth/login/page.tsx` both modified — pick one canonical route, redirect the other.
- [ ] Restore/repoint venue logo assets (deleted: `ora_club.png`, `02-avenue-club.png`, `tape.png`). Either re-add or update `VenuePickerCard.tsx` paths to active assets.

## 🔴 P2 — SUPABASE LIVE WIRING (memory: "Next: Supabase wiring")
- [ ] **Push migrations to linked project**: `supabase db push` (or `supabase migration up`) against `keypajwavusxjfadfpoo`.
- [ ] **Run `supabase db seed`** (seed.sql) and verify rows land (organizations, venues, roles, permissions).
- [ ] Confirm RLS actually enforces tenancy: query as anon + as a non-member and assert denied.
- [ ] Flip app off demo-data fallback for live env (gate on `NEXT_PUBLIC_SUPABASE_URL` present) — verify a real reservation/guest write round-trips.
- [ ] Add DB types regen to `package.json` (supabase gen types → lib/supabase/database.types.ts) and confirm it matches current schema.

## 🟠 P3 — AI CONVERSATIONAL CONCIERGE (memory: explicit next priority, NOT started)
- [ ] OpenRouter SDK is configured (OPENROUTER_API_KEY set) but **zero code consumes it** — only a stray `app/chatgpt-auth.ts` reference.
- [ ] Build `lib/ai/concierge.ts`: OpenRouter client + streaming chat against a venue/system context.
- [ ] Add `/api/concierge` route (server-side, key protected, rate-limited).
- [ ] Wire a concierge UI panel into the command center or owner gateway.
- [ ] Add guardrails: system prompt scope, no PII leakage, fallback to demo when key absent.

## 🟡 P4 — PAYMENTS & MESSAGING (keys set, no implementation found)
- [ ] **Stripe**: only table-component references exist, no checkout/payment intent. Implement `lib/payments/stripe.ts` + webhook handler (`STRIPE_WEBHOOK_SECRET` present). Connect to marketplace/billing.
- [ ] **WhatsApp**: `WHATSAPP_*` keys set, no code path. Build notification sender (`lib/messaging/whatsapp.ts`) for guest/VIP alerts.

## 🟢 P5 — HARDENING & QA
- [ ] Write/extend tests: repository fallback + multi-tenancy isolation (org_id/venue_id) is currently under-tested.
- [ ] Add an `app/api/health` + Supabase connectivity check used by `owner/integrations/health`.
- [ ] Run `npm run lint` + `npm run typecheck` clean on the committed tree.
- [ ] Confirm mobile (390–480px) pass on new floor/editor routes (Phase 4 was verified on older routes only).

---

## SUGGESTED EXECUTION ORDER
1. P1 build+commit (unblock everything, get a clean baseline).
2. P2 supabase push+seed+verify (make the app actually live, not demo).
3. P3 AI concierge (the differentiated feature).
4. P4 Stripe + WhatsApp.
5. P5 tests/lint/health.

## OPEN QUESTIONS (need your call)
- Q1: Canonical login route — `app/login` or `app/auth/login`? (I'll default to `app/auth/login` and redirect `app/login`.)
- Q2: Real Supabase project `keypajwavusxjfadfpoo` — push migrations there, or keep local-only for now?
- Q3: Concierge scope — guest-facing VIP chat, or owner ops assistant, or both?
