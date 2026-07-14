# NightOps OS architecture

NightOps OS is a multi-tenant nightlife operations platform. An organization owns one or more venues. Every operational record carries an organization and venue boundary. Group users can aggregate authorized venues while venue users remain isolated through database policies.

## Product surfaces

1. Group Command for ownership and central management.
2. Venue Command for general managers, supervisors and department heads.
3. Staff PWA for shifts, tasks, approvals and incidents.
4. Promoter Portal for guest lists, bookings, attribution and commissions.
5. Booking Widget for existing venue websites.
6. Platform Control for white-label tenants, plans and integrations.

## Core engines

Night Session Engine groups all events, attendance, reservations, tables, service requests, approvals, incidents and reports into a single operating night.

Night Identity Graph unifies guest behavior across venues while retaining consent, source and venue-specific notes.

Promoter Attribution Engine creates immutable source claims, resolves duplicate guests and calculates commission from verified arrivals and revenue.

Approval Engine evaluates request value and type against versioned role policies, then records the complete decision chain.

## Production hardening

Replace demo data with Supabase repositories, enable RLS, verify webhook signatures, encrypt integration credentials, add rate limits, configure background retries, enable Sentry, and run the security test suite before public launch.
