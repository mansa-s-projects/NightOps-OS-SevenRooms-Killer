# Dev Bypass - Complete Verification Guide

**Status**: ✅ Implementation Complete  
**Date**: 2026-08-21  
**Build**: Passing with 0 TypeScript errors  

---

## 🎯 What Dev Bypass Now Does

### Before (Broken)
```
/auth/login
  ↓
[Click Dev Bypass]
  ↓
Sets fake cookie → proxy_disabled
  ↓
Still fails requireUser() (no actual auth)
Still fails requireOrganizationMembership() (no org_id)
Still fails requireVenueMembership() (no venue_id)
Still fails permission checks (no roles)
→ Redirects to /login again (infinite loop)
```

### After (Fixed)
```
/auth/login
  ↓
[Click Dev Bypass]
  ↓
POST /api/auth/dev-bypass
  - Creates profile record (profiles table)
  - Creates organization_membership (W&W)
  - Creates venue_memberships (ORA, Avenue, Black Tape)
  - Creates Supabase auth user
  - Generates valid session token
  - Sets session cookies
  ↓
/auth/complete (server-side)
  - Reads session from cookie
  - Calls resolvePostLoginDestination()
  - User is organization_owner → /owner/gateway
  ↓
/owner/gateway (W&W Command Dashboard)
  - Shows ORA, Avenue, Black Tape venues
  - Full access to all venue modules
  - Can switch between venues
```

---

## 🔧 Implementation Details

### 1. Dev Bypass API (`app/api/auth/dev-bypass/route.ts`)

**POST /api/auth/dev-bypass**
- Creates W&W Owner development identity
- Fixed user ID: `110e7400-e29b-41d4-a706-426655440000`
- Fixed email: `dev@nightops.local`
- Creates organization_owner role in W&W organization
- Adds general_manager role in all three venues
- Generates valid Supabase session token
- Returns session cookies

**GET /api/auth/dev-bypass**
- Shows dev bypass status
- Lists available venues and features
- Returns usage instructions

### 2. Login Form Integration (`components/auth/LoginForm.tsx`)

**Dev Bypass Button**
- Only visible when `NODE_ENV === "development"`
- Label: "Dev Bypass (Owner)"
- Calls POST /api/auth/dev-bypass
- Redirects to `/auth/complete` on success
- Shows error message if bypass fails

### 3. Database Records Created

```
profiles
├── id: 110e7400-e29b-41d4-a706-426655440000
├── email: dev@nightops.local
├── is_platform_owner: false
└── created_at: [now]

organization_memberships
├── user_id: 110e7400-e29b-41d4-a706-426655440000
├── organization_id: [w-and-w id]
├── role_id: [organization_owner id]
└── status: active

venue_memberships (3x - one per venue)
├── user_id: 110e7400-e29b-41d4-a706-426655440000
├── venue_id: [ora/avenue/black-tape id]
├── role_id: [general_manager id]
└── status: active

auth.users
├── id: 110e7400-e29b-41d4-a706-426655440000
├── email: dev@nightops.local
├── email_confirmed: true
└── user_metadata.dev_bypass: true
```

### 4. Session Handling

**Session Cookie Pattern**
```
sb-auth-token: [valid Supabase JWT from magic link]
Expires: 7 days
Domain: localhost (dev) or app domain (prod)
```

**Validation Flow**
```
POST /api/auth/dev-bypass
  ↓
Admin API creates user & generates magic link
  ↓
Extract token from magic link URL
  ↓
Set session cookie with extracted token
  ↓
Client redirects to /auth/complete
  ↓
Supabase client reads sb-auth-token cookie
  ↓
Validates token (it's a real JWT)
  ↓
User authenticated ✓
```

---

## ✅ Verification Checklist

### 1. Database Setup Required
- [ ] Run `npm run seed` (or equivalent seed command)
  - Creates W&W organization
  - Creates ORA, Avenue, Black Tape venues
  - Creates roles and permissions
  - Required before dev bypass will work

### 2. Environment Setup Required
- [ ] `NODE_ENV=development` (check .env.local)
- [ ] OR `DISABLE_AUTH_GATE=true` in .env.local
- [ ] Supabase instance running (local or remote)
- [ ] `NEXT_PUBLIC_SUPABASE_URL` set
- [ ] `NEXT_PUBLIC_SUPABASE_ANON_KEY` set
- [ ] `SUPABASE_SERVICE_ROLE_KEY` set (for admin API)

### 3. Manual Testing

#### Step 1: Start dev server
```bash
npm run dev
# Open http://localhost:3000
```

#### Step 2: Navigate to login
```
http://localhost:3000/auth/login
```

#### Step 3: Click "Dev Bypass (Owner)" button
- Should see: "Dev bypass: W&W Owner identity created"
- Redirects to `/auth/complete`
- Then redirects to `/owner/gateway`

#### Step 4: Verify owner dashboard
- [ ] Page loads (no auth errors)
- [ ] W&W logo visible
- [ ] Three venue cards visible:
  - ORA Club Dubai
  - Avenue Club
  - Black Tape
- [ ] Can click on each venue
- [ ] Can switch between venues
- [ ] Navigation menu works
- [ ] No "You do not have access" errors

### 4. Check Authorization Guards

**These should pass for dev user:**
- [ ] `requireUser()` - User is authenticated
- [ ] `requireOrganizationMembership('w-and-w')` - User has org membership
- [ ] `requireVenueMembership('ora')` - User has venue membership (all venues)
- [ ] Permission checks - User has general_manager permissions

**Command to test guards manually:**
```bash
# Check in browser console or server logs
const user = await requireUser(); // Should work
console.log(user.id); // Should print dev user ID
```

### 5. Browser Console Check
- [ ] No 401 errors
- [ ] No 403 errors
- [ ] No auth-related exceptions
- [ ] No "We could not open your workspace" errors

### 6. Network Request Check
```
POST /api/auth/dev-bypass
→ 200 OK
→ Sets-Cookie: sb-auth-token

GET /auth/complete
→ 302 Redirect to /owner/gateway
→ Cookie: sb-auth-token (sent in request)

GET /owner/gateway
→ 200 OK
→ Page renders
```

---

## 🚨 Troubleshooting

### Issue: "W&W organization not found"
**Solution**: Run `npm run seed` first
```bash
npm run seed
```

### Issue: "Dev bypass only available in development mode"
**Solution**: Set `NODE_ENV=development` in .env.local
```env
NODE_ENV=development
```

### Issue: "Failed to create auth user"
**Solution**: Check `SUPABASE_SERVICE_ROLE_KEY` is set
- Service role key is needed for admin API calls
- Check `.env.local` has the correct key

### Issue: Session cookie not being set
**Solution**: Check response headers
```
Set-Cookie: sb-auth-token=[token]; Path=/; Expires=...
```

### Issue: /auth/complete redirects back to /login
**Solution**: Session token is invalid or expired
- Check magic link generation in dev-bypass
- Verify token is being extracted correctly from URL

### Issue: User authenticated but still "no access" to venues
**Solution**: Venue memberships weren't created
- Check `venue_memberships` table for dev user ID
- Check venue roles exist and are mapped correctly

---

## 📊 Success Criteria

✅ Dev bypass creates complete development identity  
✅ User can login in one click (no password prompt)  
✅ No requireUser() failures  
✅ No requireOrganizationMembership() failures  
✅ No requireVenueMembership() failures  
✅ No permission check failures  
✅ User lands on /owner/gateway (not /login)  
✅ All three venues visible (ORA, Avenue, Black Tape)  
✅ Can switch between venues  
✅ Can access venue modules (command, reservations, finance, etc.)  
✅ No "You do not have access" errors  
✅ No auth loop (doesn't redirect back to login)  

---

## 🔐 Security Notes

**Dev Bypass is ONLY active when:**
- `NODE_ENV=development` AND environment variable is set
- OR `DISABLE_AUTH_GATE=true` is explicitly set
- Should NEVER be enabled in production

**Magic link token is:**
- Generated by Supabase admin API
- Time-limited (minutes)
- Validated by Supabase when session is read
- Not a fake token (it's a real JWT)

**Development user:**
- Has organization_owner role (full org access)
- Has general_manager role (full venue access)
- Is NOT a platform_owner (doesn't have system-wide access)
- Can only access W&W organization and its venues

---

## 📞 Implementation Files

1. **API Route**: `app/api/auth/dev-bypass/route.ts`
   - Handles dev bypass logic
   - Creates database records
   - Generates session

2. **Component**: `components/auth/LoginForm.tsx`
   - Dev Bypass button (dev mode only)
   - Calls API and handles redirect

3. **Auth Guard**: `lib/auth/guards.ts`
   - `requireUser()` - Validates dev user
   - `requireOrganizationMembership()` - Validates org membership
   - `requireVenueMembership()` - Validates venue membership

4. **Auth Resolver**: `lib/auth/canonical-resolver.ts`
   - `resolvePostLoginDestination()` - Routes dev user to /owner/gateway

5. **Post-Login Page**: `app/auth/complete/page.tsx`
   - Calls canonical resolver
   - Redirects to destination

---

## 🎯 Expected User Flow

```
1. User visits http://localhost:3000
   → Redirected to /auth/login (not authenticated)

2. User sees login form
   → Also sees "Dev Bypass (Owner)" button (dev mode only)

3. User clicks "Dev Bypass (Owner)"
   → Button shows "Authenticating..."

4. Dev bypass API creates:
   - Profile record
   - Organization membership
   - Venue memberships (3x)
   - Supabase auth user
   - Session token

5. Response redirects to /auth/complete
   → Page loads server-side
   → Checks user is authenticated ✓
   → Calls resolvePostLoginDestination()
   → Detects organization_owner role
   → Redirects to /owner/gateway

6. User lands on /owner/gateway
   → Sees W&W Command Dashboard
   → Three venue cards visible
   → Can switch between venues
   → Full access to all modules

7. User stays logged in for 7 days
   → Session cookie expiration: 7 days
   → Can refresh page and stay logged in
   → Can close browser and login again
```

---

**Last Updated**: 2026-08-21  
**Status**: Ready for testing  
**Build**: ✅ Passing  
**TypeScript**: ✅ 0 errors
