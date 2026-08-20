# W&W Authentication - Quick Reference

## One Login Gateway

**All users** enter credentials at: `/auth/login`

There is **no second login page**.

---

## User Journeys

### Owner
```
/auth/login
    ↓
/auth/complete (server resolves)
    ↓
/owner/gateway (W&W Command)
    ↓
Click venue card
    ↓
/v/[venue]/command
```

### Venue Manager
```
/auth/login
    ↓
/auth/complete (server resolves)
    ↓
/v/ora/command
```

### Reservations Agent
```
/auth/login
    ↓
/auth/complete (server resolves)
    ↓
/v/ora/reservations
```

### Accountant
```
/auth/login
    ↓
/auth/complete (server resolves)
    ↓
/v/ora/finance
```

### Host / Door
```
/auth/login
    ↓
/auth/complete (server resolves)
    ↓
/v/ora/reservations
```

### Security
```
/auth/login
    ↓
/auth/complete (server resolves)
    ↓
/v/ora/incidents
```

### Multi-Venue Staff
```
/auth/login
    ↓
/auth/complete (server resolves)
    ↓
/select-venue (pick one)
    ↓
/v/[selected]/[module]
```

### No Access
```
/auth/login
    ↓
/auth/complete (server resolves)
    ↓
/no-access
```

### Suspended User
```
/auth/login
    ↓
/auth/complete (server resolves)
    ↓
/auth/suspended
```

---

## Key Files

| File | Purpose |
|------|---------|
| `app/auth/login/page.tsx` | W&W login form |
| `app/auth/complete/page.tsx` | Server-side redirect resolver |
| `components/auth/LoginForm.tsx` | Login form component |
| `lib/auth/canonical-resolver.ts` | Single source of truth for auth |
| `app/v/[venueSlug]/page.tsx` | Venue root → role-based routing |
| `app/v/[venueSlug]/login/page.tsx` | Redirect-only (no form) |

---

## Critical Rule

🚫 **Never create a second login page**

If you're tempted to add venue-specific password prompts:
- ❌ Don't create `/v/[slug]/login` with a form
- ❌ Don't ask users to re-enter password
- ❌ Don't show role selection UI

✅ Instead:
- Users login once at `/auth/login`
- System routes them based on database role assignment
- They land in correct workspace

---

## Authentication Flow (Technical)

1. User enters email/password at `/auth/login`
2. `LoginForm` calls `supabase.auth.signInWithPassword()`
3. On success: `window.location.assign("/auth/complete")`
4. Browser performs full-page load to `/auth/complete`
5. `/auth/complete` verifies session server-side
6. Calls `resolvePostLoginDestination(user.id)`
7. Canonical resolver returns: `{ destination: "/v/ora/command" }`
8. Server performs `redirect(destination)`
9. Browser navigates to final destination
10. User lands in workspace - **no second login**

---

## Authorization Checks

**Canonical Resolver** checks:

- ✅ User is authenticated (Supabase session exists)
- ✅ User is not suspended (membership.suspended_at is null)
- ✅ User has organization membership
- ✅ User has venue membership (for venue routes)
- ✅ User has active role
- ✅ User has required permissions

All in one place: `lib/auth/canonical-resolver.ts`

---

## Common Mistakes to Avoid

❌ **Mistake 1**: Routing based on query parameter
```javascript
// DON'T DO THIS
const destination = searchParams.get('destination');
redirect(destination); // User could enter any URL
```

✅ **Correct**: Server resolves from database
```javascript
// DO THIS
const result = await resolvePostLoginDestination(user.id);
redirect(result.destination); // From database, server-trusted
```

---

❌ **Mistake 2**: Client-side destination fetch
```javascript
// DON'T DO THIS (race condition)
const res = await fetch('/api/auth/destination');
const destination = res.json().destination;
window.location.href = destination; // Could fail, show error
```

✅ **Correct**: Server-side redirect
```javascript
// DO THIS (reliable)
window.location.assign('/auth/complete'); // Full page load
// Server handles destination on next request
```

---

❌ **Mistake 3**: Multiple login pages
```
/auth/login → /v/ora/login → /v/avenue/login
```

✅ **Correct**: Single login
```
/auth/login → /auth/complete → /v/[slug]/[module]
```

---

## Testing

### Test Unauthenticated Redirect
```bash
curl -L http://localhost:3009/v/ora
# Should redirect to /auth/login
```

### Test Venue Login Redirect
```bash
curl -L http://localhost:3009/v/ora/login
# Should redirect to /auth/login (not show login form)
```

### Test Authenticated Routing
```bash
# After login, navigate to /v/ora
# Should route to /v/ora/[module] based on role
```

---

## Adding New Role

1. Update `roles` table with new role
2. Assign role to user via invitation system
3. Add mapping in `/app/v/[venueSlug]/page.tsx`:
   ```typescript
   const roleDestinationMap: Record<string, string> = {
     my_new_role: `/v/${venueSlug}/my-module`,
     // ... other roles
   };
   ```
4. User will be routed automatically on next login

---

## Inviting New Staff

1. Owner goes to Team Management (not yet built)
2. Enters: name, email, role, venues
3. System generates secure token
4. Sends email with invitation link
5. Staff clicks link, creates password
6. Staff signs in → `/auth/login`
7. System routes to `/v/[venue]/[module]`
8. Staff starts working - no role selection needed

---

## Removing User Access

1. Update `venue_memberships.status` to 'inactive'
2. On next login, `resolvePostLoginDestination()` detects no venues
3. User is routed to `/no-access`
4. No manual redirect needed

---

## Session Persistence

After login, Supabase session is stored in browser. On next visit:

1. User navigates to `/v/ora`
2. Page checks `supabase.auth.getUser()`
3. Session exists → user is authenticated
4. Destination resolved → user routed to `/v/ora/[module]`
5. No login prompt needed

---

## Logout

```typescript
await supabase.auth.signOut();
// Session cleared
// User tries to access /v/ora
// → No session found → redirect to /auth/login
```

---

## Summary

| Before | After |
|--------|-------|
| Login twice | Login once |
| Multiple login pages | One login page |
| Fragile client redirects | Reliable server redirects |
| No role assignment flow | Invitation system |
| Manual venue access | Automatic role-based routing |

**Result**: Simple, secure, production-grade authentication.

---

## Questions?

See `AUTHENTICATION_FIX_VERIFICATION.md` for detailed verification.  
See `AUTH_IMPLEMENTATION.md` for technical details.  
Check `lib/auth/canonical-resolver.ts` for authorization logic.
