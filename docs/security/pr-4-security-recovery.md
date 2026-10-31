# PR 4 security recovery

Reviewed on 25 October 2026 against `edf7f9335a8c7f9dd330ef24f9cae56a1f55ad13` on `fix/full-production-recovery`.

## Review findings

All nine unresolved threads were confirmed. Two threads duplicate the create-user authorization/schema findings.

| Thread / finding | Remediation | Regression coverage |
| --- | --- | --- |
| 4247728620: migration 026 disables RLS and grants public access | Retire unsafe 022/025/026 overrides for new installs; add an atomic forward recovery migration restoring tenant policies, grants and membership helpers on previously affected databases | All public tables require RLS; anonymous reads/writes denied; fresh chain, legacy allow-all recovery and repeat recovery |
| 4247728654: 024 references nonexistent guests | Reference `guest_profiles` | Every migration replayed in order |
| 4247728666: 028 staff conflicts with 024 | Add missing columns before indexes without dropping tables or rows; align other overlapping table definitions and editor conflict keys | Existing staff row survives; expected columns exist; editor inserts remain authorized |
| 4247728675: create-user is unauthenticated | Verify session and real platform/target-organization owner authorization before provisioning; validate role scope and target venue; forbid platform-owner grants | Anonymous, ordinary member, wrong organization, wrong venue and platform escalation denied; legitimate provisioning succeeds |
| 4247728683: server actions only check membership | Require operation-specific, target-scope role permissions before privileged writes; scope approval updates to venue; protect immutable scope payloads; validate payroll foreign records | Low-privilege direct action calls denied; sibling venue approvals unchanged; actual permission resolver rejects permission bleed |
| 4247728692: recursive profiles policy | Use nonrecursive identity visibility through private definer boolean lookups; remove self-service updates to privilege-bearing profile columns | Profile reads succeed under authenticated role; other profiles and self-promotion denied |
| 4247728700: nonexistent profile role/org columns | Write actual profile columns; persist role in canonical org/venue memberships; delete newly created auth account if provisioning fails | Profile payload, membership payload and compensating rollback tests |
| 4247814635: duplicate account security/schema finding | Same account-provisioning changes | Same handler tests |
| 4371292431: incident PATCH organization-only scope | Constrain update by incident ID, organization ID and venue ID; require incident permission; unmatched IDs return 404 | Handler and SQL tests cover sibling venue, another org, nonexistent ID and authorized update |

## Related defects found during verification

* Removed shared authentication fallbacks that turned invalid sessions or cookies into platform owners, and legacy permission fallbacks that returned dummy privileged identities.
* Calendar/show policy generators referenced organization columns absent from child tables. Child policies now derive scope through their parents in recovery.
* Calendar conflict detection used `tsrange` for `timestamptz`; changed to `tstzrange` so migration 010 compiles.
* Repaired column/index overlaps beyond staff in migration 028, including floor-editor unique upsert keys. Existing rows and IDs are retained.
* The forward recovery also removes anonymous token-nonnull booking reads and unrestricted SECURITY DEFINER execution. Public branding, published calendars/services and public booking submissions retain explicit access. Server-side booking routes retain service-role access.
* Show-control RPCs retain functionality with invoker RLS, verified target-venue permissions and the authenticated actor, instead of caller-selected audit identities.

## Validation

* `npm run typecheck`: passed.
* `npm run test:ui:run`: 57 tests passed across 9 files, including 27 new security tests.
* `npm run test:security:db`: 77 checks passed, including 30 ordered migrations, fresh and legacy recovery security suites, staff preservation and repeat recovery.
* ESLint on changed application/auth/action/test files: passed without warnings.
* `npm run build`: passed.
* `git diff --check`: passed.

Local database checks use ephemeral PGlite (PostgreSQL), with a minimal Supabase Auth schema fixture. Only `CREATE EXTENSION pgcrypto` is omitted in this mode because that extension is not bundled. No other migration SQL is altered. This does not substitute for native Supabase staging validation.

`.github/workflows/security-regression.yml` runs the original migration SQL unchanged on a disposable PostgreSQL 16 service, plus the unit suite, type checking and build. Its native result must be checked after publication; it is not claimed as a local pass. The test runner refuses application `DATABASE_URL` values and accepts native connections only through `NIGHTOPS_SECURITY_TEST_DATABASE_URL` for a named localhost test database.

## Release gates and compatibility notes

No live Supabase migrations, owner grants, user provisioning, merges or deployments were performed. Vercel Git deployments are disabled for this PR branch in `vercel.json`; other branches are unchanged.

Before any release, require a passing native database CI run, security review of the generated policy map and operation permissions, and approved staging validation of real staff, floor, show-control, booking and payroll flows. Payroll periods are organization-wide records, so payroll actions now require organization-scoped financial permissions. Existing venue-only financial users need an approved organization finance grant for those actions. User creation now requires explicit organization and, for venue roles, venue identifiers; the owner form supplies those fields and real role keys.

Unknown/unscoped tables fail closed to platform-owner-only access. This is deliberate protection for legacy allow-all installations, but staging must verify less common role/module combinations before release. Floor editor slug access rejects ambiguous slugs rather than broadening access across organizations.

Do not mark the nine review threads resolved solely from local tests. Leave them available for reviewer verification. Editing historical migrations repairs new installations only; existing deployments require the reviewed forward recovery migration. Do not rewrite migration history or run `db push` against a live project as part of this PR update.
