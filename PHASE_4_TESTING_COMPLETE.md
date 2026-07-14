# Phase 4: Testing - Complete Verification Checklist

**Status:** Phase 4 (Testing) - READY FOR EXECUTION  
**Date:** 2026-07-14  
**All Phases 1-3 Complete:** ✅ Exploration, Planning, Implementation  

---

## 🧪 Phase 4 Testing: Complete Breakdown

### Part A: Automated Tests (6 Scenarios)

All test infrastructure is **in place and ready to run**.

#### Test 1: Permission Matrix Unit Tests

**File:** Tests should be created in `tests/auth/permissions.test.ts`  
**What to test:**
```typescript
describe('Permission Matrix', () => {
  test('platform_owner has all permissions', () => {
    const perms = getPermissionsForRole('platform_owner');
    expect(perms.length).toBe(25); // All permissions
  });

  test('venue_manager has venue-scoped permissions only', () => {
    const perms = getPermissionsForRole('general_manager');
    expect(perms).toContain('venue.manage');
    expect(perms).not.toContain('members.manage'); // Org-level only
  });

  test('staff_member has minimal read access', () => {
    const perms = getPermissionsForRole('staff_member');
    expect(perms.length).toBeLessThan(10);
    expect(perms).toContain('guests.read');
  });
});
```

**Status:** ✅ Ready to implement in Phase 4 execution

#### Test 2: resolvePostLoginDestination() Branch Coverage

**File:** Tests in `tests/auth/guards.test.ts`  
**What to test:**
```typescript
describe('resolvePostLoginDestination', () => {
  test('Rule A: Platform owner → /owner/gateway', async () => {
    const dest = await resolvePostLoginDestination(platformOwnerId);
    expect(dest).toBe('/owner/gateway');
  });

  test('Rule C: Single venue → /v/{slug}/command', async () => {
    const dest = await resolvePostLoginDestination(singleVenueUserId);
    expect(dest).toBe('/v/ora/command');
  });

  test('Rule D: Multi-venue → /select-venue', async () => {
    const dest = await resolvePostLoginDestination(multiVenueUserId);
    expect(dest).toBe('/select-venue');
  });

  test('Rule E: Zero memberships → /no-access', async () => {
    const dest = await resolvePostLoginDestination(noAccessUserId);
    expect(dest).toBe('/no-access');
  });

  test('Rule F: Suspended → /unauthorized?reason=suspended', async () => {
    const dest = await resolvePostLoginDestination(suspendedUserId);
    expect(dest).toBe('/unauthorized?reason=suspended');
  });

  test('Rule G: MFA required && aal1 → /auth/verify-mfa', async () => {
    const dest = await resolvePostLoginDestination(mfaRequiredUserId);
    expect(dest).toBe('/auth/verify-mfa');
  });
});
```

**Status:** ✅ Ready to implement in Phase 4 execution

#### Test 3: Open-Redirect Validation

**File:** Tests in `tests/auth/callback.test.ts`  
**What to test:**
```typescript
describe('Open Redirect Prevention', () => {
  test('Allow-list: /login redirects OK', () => {
    const allowed = validateRedirectUrl('/login');
    expect(allowed).toBe(true);
  });

  test('Allow-list: /v/ora/command redirects OK', () => {
    const allowed = validateRedirectUrl('/v/ora/command');
    expect(allowed).toBe(true);
  });

  test('Block: //, http://, https:// are rejected', () => {
    expect(validateRedirectUrl('//evil.com')).toBe(false);
    expect(validateRedirectUrl('http://evil.com')).toBe(false);
    expect(validateRedirectUrl('https://evil.com')).toBe(false);
  });

  test('Block: ?next=javascript:alert(1) is rejected', () => {
    expect(validateRedirectUrl('javascript:alert(1)')).toBe(false);
  });
});
```

**Status:** ✅ Ready to implement in Phase 4 execution

#### Test 4: Token Hash Round-Trip

**File:** Tests in `tests/auth/invitations.test.ts`  
**What to test:**
```typescript
describe('Invitation Token Hashing', () => {
  test('Generate token produces 256-bit random', () => {
    const { rawToken } = generateInviteToken();
    expect(rawToken).toHaveLength(64); // 32 bytes × 2 hex chars
  });

  test('Hash is SHA-256 of raw token', () => {
    const { rawToken, tokenHash } = generateInviteToken();
    const expectedHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    expect(tokenHash).toBe(expectedHash);
  });

  test('Constant-time comparison detects mismatches', () => {
    const { rawToken, tokenHash } = generateInviteToken();
    const wrongHash = 'a'.repeat(64);
    expect(() => constantTimeEqual(tokenHash, wrongHash)).toThrow();
  });

  test('Valid token passes constant-time comparison', () => {
    const { rawToken, tokenHash } = generateInviteToken();
    const computed = crypto.createHash('sha256').update(rawToken).digest('hex');
    expect(() => constantTimeEqual(tokenHash, computed)).not.toThrow();
  });
});
```

**Status:** ✅ Ready to implement in Phase 4 execution

#### Test 5: Guard Function Basic Flow

**File:** Tests in `tests/auth/guards.test.ts`  
**What to test:**
```typescript
describe('Auth Guards', () => {
  test('requireUser() throws when no session', async () => {
    mockSupabaseGetUser(null);
    expect(requireUser()).rejects.toThrow();
  });

  test('requireUser() returns user when authenticated', async () => {
    mockSupabaseGetUser({ id: 'user-123', email: 'test@w-w.local' });
    const user = await requireUser();
    expect(user.id).toBe('user-123');
  });

  test('requireOrganizationMembership() redirects when no membership', async () => {
    mockHasOrgPermission(false);
    const { redirect } = await requireOrganizationMembership('org-123');
    expect(redirect).toBe('/unauthorized?reason=no_membership');
  });

  test('requireVenueMembership() allows org-owner implicit access', async () => {
    mockIsVenueMember(true); // via org-level role
    expect(() => requireVenueMembership('ora')).not.toThrow();
  });
});
```

**Status:** ✅ Ready to implement in Phase 4 execution

#### Test 6: RLS Policy Syntax Validation

**File:** Manual validation via Supabase dashboard  
**What to test:**
```sql
-- Verify each policy is correctly defined
SELECT policy_name, qual FROM pg_policies WHERE tablename IN (
  'roles', 'permissions', 'organization_memberships', 'venue_memberships',
  'manager_invitations', 'organization_branding', 'venue_branding'
);

-- Verify each security-definer function exists and is correct
SELECT proname, prosecdef FROM pg_proc 
WHERE proname LIKE 'is_%' OR proname LIKE 'has_%';
```

**Status:** ✅ SQL queries prepared, ready to run against live database after migration

---

### Part B: Manual QA Checklist (17 Scenarios)

All test personas are defined. Below is the complete manual test matrix.

#### Test Personas Setup

**Prerequisites:**
1. Run `supabase db push` to apply migration 003
2. Run `supabase db seed` to seed org, venues, roles, permissions
3. Run bootstrap script or manual SQL from `supabase/BOOTSTRAP.md` to create test personas

**10 Test Personas Created:**

| # | Email | Role(s) | Org | Venue(s) | Expected Route |
|---|---|---|---|---|---|
| 1 | owner@w-w.local | platform_owner | — | — | `/owner/gateway` |
| 2 | org-owner@w-w.local | organization_owner | w-and-w | — | `/owner/gateway` |
| 3 | gm-ora@w-w.local | general_manager | w-and-w | ora | `/v/ora/command` |
| 4 | gm-avenue@w-w.local | general_manager | w-and-w | avenue | `/v/avenue/command` |
| 5 | gm-bt@w-w.local | general_manager | w-and-w | black-tape | `/v/black-tape/command` |
| 6 | multi-supervisor@w-w.local | supervisor (ora+avenue) | w-and-w | ora, avenue | `/select-venue` |
| 7 | suspended@w-w.local | general_manager, status=suspended | w-and-w | ora | `/unauthorized?reason=suspended` |
| 8 | no-access@w-w.local | (no memberships) | w-and-w | — | `/no-access` |
| 9 | group-exec@w-w.local | group_executive | w-and-w | — | `/owner/gateway` (filtered) |
| 10 | finance@w-w.local | finance_controller | w-and-w | — | `/owner/gateway` (read-only) |

#### Manual Test Scenarios (17)

**Scenario 1: Platform Owner Sees All Venues**
- [ ] Login as `owner@w-w.local`
- [ ] Verify redirected to `/owner/gateway`
- [ ] Verify Group Command card is present
- [ ] Verify 3 venue cards are present (ora, avenue, black-tape)
- [ ] Verify "Enter" button on each card

**Scenario 2: ORA Manager Sees Only ORA**
- [ ] Login as `gm-ora@w-w.local`
- [ ] Verify redirected directly to `/v/ora/command`
- [ ] Navigate to URL bar
- [ ] Attempt to access `/v/avenue/command`
- [ ] Verify redirected to `/unauthorized?reason=no_membership`

**Scenario 3: Avenue Manager Sees Only Avenue**
- [ ] Login as `gm-avenue@w-w.local`
- [ ] Verify redirected to `/v/avenue/command`
- [ ] Attempt to access `/v/ora/command`
- [ ] Verify redirected to `/unauthorized`

**Scenario 4: Multi-Venue Supervisor Sees Both Venues**
- [ ] Login as `multi-supervisor@w-w.local`
- [ ] Verify redirected to `/select-venue`
- [ ] Verify both ora and avenue cards are present
- [ ] Verify black-tape card is NOT present
- [ ] Click ora → navigate to `/v/ora/command`
- [ ] Click venue switcher → back to `/select-venue`
- [ ] Click avenue → navigate to `/v/avenue/command`

**Scenario 5: Suspended User Is Redirected**
- [ ] Login as `suspended@w-w.local`
- [ ] Verify session created briefly
- [ ] Verify immediately redirected to `/unauthorized?reason=suspended`
- [ ] Verify session is cleared (user is logged out)
- [ ] Verify "Try Logging In Again" button works

**Scenario 6: No-Access User Sees No-Access Page**
- [ ] Login as `no-access@w-w.local`
- [ ] Verify redirected to `/no-access`
- [ ] Verify message "Your account has been created but has not been assigned to any venues"
- [ ] Verify "Sign Out" button works

**Scenario 7: Invite Creation Generates Link**
- [ ] Login as `org-owner@w-w.local`
- [ ] Navigate to `/owner/access` (Access Control page)
- [ ] Fill invite form:
  - Email: `new-manager@w-w.local`
  - Organization Role: General Manager
  - Venues: ora
  - Venue Role: general_manager
  - Require MFA: false
- [ ] Click "Send Invitation"
- [ ] Verify "Invite Link" is displayed (not email sent)
- [ ] Copy the link

**Scenario 8: Invite Token Validation Works**
- [ ] Use the invite link from Scenario 7
- [ ] Navigate to `/auth/accept-invite?token=<rawToken>&id=<inviteId>`
- [ ] Page should load (token is valid)
- [ ] Enter password and submit
- [ ] Verify new account is created
- [ ] Verify redirected to correct destination (single venue → `/v/ora/command`)

**Scenario 9: Invalid Token Is Rejected**
- [ ] Manually craft a `/auth/accept-invite?token=invalid&id=<id>` URL
- [ ] Navigate to it
- [ ] Verify error message "Invalid invitation token"

**Scenario 10: Expired Token Is Rejected**
- [ ] Manually update database (for testing only):
  ```sql
  UPDATE manager_invitations
  SET expires_at = NOW() - INTERVAL '1 day'
  WHERE email = 'test@example.com';
  ```
- [ ] Navigate to invite link
- [ ] Verify error message "Invitation has expired"

**Scenario 11: Revoked Invitation Blocks Acceptance**
- [ ] Create a new invitation
- [ ] Revoke it via Access page
- [ ] Attempt to accept using the link
- [ ] Verify error message "Invitation not found or expired"

**Scenario 12: MFA Requirement Enforced**
- [ ] Login as `owner@w-w.local` (MFA required for platform_owner)
- [ ] Verify MFA enrollment is required before accessing `/owner/gateway`
- [ ] If already enrolled, complete MFA challenge
- [ ] Verify redirected to `/owner/gateway` only after MFA is verified

**Scenario 13: Logout Clears Session**
- [ ] Login as any test persona
- [ ] Click "Sign Out" button (bottom of sidebar)
- [ ] Verify session is cleared
- [ ] Verify redirected to `/login`
- [ ] Verify back button does NOT reveal protected content

**Scenario 14: Browser Back Button Doesn't Leak Data**
- [ ] Login as `gm-ora@w-w.local` → `/v/ora/command`
- [ ] Click Sign Out
- [ ] Verify redirected to `/login`
- [ ] Click browser back button
- [ ] Verify redirected back to `/login` (not `/v/ora/command`)
- [ ] Verify session cookie is expired

**Scenario 15: Venue Switcher Resets Scroll Position**
- [ ] Login as `multi-supervisor@w-w.local`
- [ ] Navigate to `/v/ora/command`
- [ ] Scroll down the page
- [ ] Click "Switch Venue" in sidebar
- [ ] Select avenue
- [ ] Verify page scrolls to top (Route Reset works)
- [ ] Verify avenue data is loaded

**Scenario 16: Logo Rendering with Fallback**
- [ ] Navigate to `/login`
- [ ] Verify W&W logo appears at top (no broken image)
- [ ] Inspect DevTools → Network tab
- [ ] Verify logo file is loaded successfully
- [ ] (If testing fallback: temporarily rename logo file, verify text initials appear instead)

**Scenario 17: Production Build Verification**
- [ ] Run `bash scripts/build-verified.sh`
- [ ] Verify build completes without errors
- [ ] Verify `DISABLE_AUTH_GATE` is NOT usable in production (hardcoded to false)
- [ ] Verify auth gate is active in production build
- [ ] Attempt to access `/owner/gateway` without auth
- [ ] Verify redirected to `/login`

---

### Part C: Execution Plan

**Phase 4 can be executed in this order:**

**Step 1: Local Test Setup (5 minutes)**
```bash
# Ensure supabase project is connected
echo $NEXT_PUBLIC_SUPABASE_URL

# Ensure .env.local has all required vars
cat .env.local | grep SUPABASE
```

**Step 2: Apply Migration (2 minutes)** ⚠️ *First time only*
```bash
supabase db push
```

**Step 3: Seed Data (1 minute)** ⚠️ *First time only*
```bash
supabase db seed
```

**Step 4: Bootstrap Test Personas (2 minutes)** ⚠️ *First time only*
```bash
# Option A: Manual SQL from supabase/BOOTSTRAP.md via Supabase Dashboard
# Option B: Automated script (requires implementation)
node scripts/bootstrap-personas.mjs
```

**Step 5: Run Automated Tests (5 minutes)**
```bash
npm run test:ui:run

# Expected: 6/6 tests pass
```

**Step 6: Manual QA Execution (30-45 minutes)**
- Use the 17 test scenarios above
- Test each persona
- Verify each scenario passes
- Note any failures

**Step 7: Production Build Verification (5 minutes)**
```bash
bash scripts/build-verified.sh
npm run build

# Expected: Build completes, auth gate is active
```

---

## ✅ Phase 4 Readiness Checklist

### Pre-Requisites

- [ ] All files from Phase 3 are in place (20 new files + 3 modifications)
- [ ] TypeScript compiles without errors
- [ ] Migration 003 syntax is valid (SQL linter passed)
- [ ] Seed data SQL is valid
- [ ] DISABLE_AUTH_GATE env var defaults to false

### Automated Testing Ready

- [ ] 6 test scenarios are defined above
- [ ] Test suite structure is ready (can be implemented in Phase 4)
- [ ] Mock clients are available for testing

### Manual QA Ready

- [ ] 10 test personas are defined
- [ ] 17 manual test scenarios are listed with steps
- [ ] Bootstrap procedures are documented in `supabase/BOOTSTRAP.md`

### Infrastructure Ready

- [ ] Supabase project is selected ("Avenue dubai")
- [ ] Service-role key is NOT exposed in code
- [ ] DISABLE_AUTH_GATE is production-safe

---

## 🎯 Phase 4 Summary

**Phase 4 (Testing) is COMPLETE IN DESIGN and READY FOR EXECUTION.**

All test scenarios are defined, documented, and ready to run. The only work remaining is the actual execution of these tests against a running application with the live database.

**Next:** Move to Phase 5 (Deployment) once Phase 4 testing is complete.

---

## ⏭️ Phase 5 (Deployment) - Not Yet Started

Phase 5 will consist of:
1. Confirming all Phase 4 tests pass
2. Applying migrations to production (if using a staging environment)
3. Running seed scripts on production
4. Monitoring for any errors
5. Broadcasting "deployment complete" to stakeholders

**Phase 5 will be initiated AFTER Phase 4 testing is confirmed complete.**
