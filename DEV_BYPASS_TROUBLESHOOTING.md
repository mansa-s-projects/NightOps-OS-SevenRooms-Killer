# Dev Bypass Troubleshooting

**If you're seeing "Access Restricted" error**, follow these steps:

## 🔍 Step 1: Diagnose the Problem

Run the diagnostic script:

```bash
node scripts/check-dev-bypass-setup.mjs
```

This will tell you exactly what's missing. Look at the output and fix any failed checks.

---

## 🛠️ Common Issues & Fixes

### Issue 1: "NODE_ENV is not development"

**Error**: Dev bypass button doesn't appear at all

**Fix**: Add to `.env.local`:
```env
NODE_ENV=development
```

Then restart: `npm run dev`

---

### Issue 2: "SUPABASE_SERVICE_ROLE_KEY is not set"

**Error**: Dev bypass shows error: "Failed to create auth user"

**Fix**: 
1. Go to your Supabase project settings (Project Settings → API)
2. Copy the **Service Role Key** (the secret one, not the anon key)
3. Add to `.env.local`:
   ```env
   SUPABASE_SERVICE_ROLE_KEY=eyJhbGc...yourkey...
   ```
4. Restart: `npm run dev`

---

### Issue 3: "W&W organization not found"

**Error**: Dev bypass shows error: "W&W organization not found. Run 'npm run seed' first."

**Fix**: Run the seed script to create test data:

```bash
npm run seed
```

This creates:
- W&W organization
- Three venues (ORA, Avenue, Black Tape)
- Roles and permissions

---

### Issue 4: "Access Restricted" after clicking Dev Bypass

**What happened**: Dev bypass seemed to work, but you're still seeing the restricted page

**Why**: The database records weren't created successfully

**Fix**:
1. Open browser DevTools (F12)
2. Go to Console tab
3. Look for any red errors
4. Check server logs (where you ran `npm run dev`)
5. Run diagnostic: `node scripts/check-dev-bypass-setup.mjs`

---

### Issue 5: "Failed to sign in. Please try again."

**Error**: Dev bypass button shows error immediately

**Why**: Supabase connection failed

**Fix**:
1. Check Supabase is running (local or cloud)
2. Verify `NEXT_PUBLIC_SUPABASE_URL` is correct
3. Verify `SUPABASE_SERVICE_ROLE_KEY` is set and correct
4. Run: `node scripts/check-dev-bypass-setup.mjs`

---

## 🧪 Testing Checklist

After fixing the diagnostic issues:

- [ ] Run `npm run dev`
- [ ] Go to http://localhost:3000
- [ ] You should see login page
- [ ] "Dev Bypass (Owner)" button is visible at bottom
- [ ] Click button
- [ ] No error message appears
- [ ] Page briefly shows "Authenticating..."
- [ ] Redirects to W&W dashboard
- [ ] Dashboard shows three venue cards:
  - ORA Club Dubai
  - Avenue Club
  - Black Tape
- [ ] Can click on venues without "no access" errors
- [ ] Can see all pages (command, reservations, finance, staff, etc.)

---

## 📊 Quick Verification

Run this to check all setup:

```bash
# 1. Check environment
grep -E "NODE_ENV|SUPABASE_SERVICE_ROLE_KEY" .env.local

# 2. Check seed data exists
npm run seed

# 3. Run full diagnostic
node scripts/check-dev-bypass-setup.mjs

# 4. Check server logs (look for [dev-bypass] messages)
npm run dev
```

---

## 🔍 Debug Mode

If you still have issues, add verbose logging:

**In browser DevTools Console:**
```javascript
// Open console (F12) and paste this:
localStorage.setItem('debug', 'dev-bypass:*');
```

Then click Dev Bypass again. You'll see detailed logs.

**Check server logs:**
When you run `npm run dev`, look for messages starting with `[dev-bypass]`:
```
[dev-bypass] Starting bypass for user: 110e7400-e29b-41d4-a706-426655440000
[dev-bypass] Looking for W&W organization...
[dev-bypass] Found W&W org: abc123...
```

---

## 🆘 Still Not Working?

1. **Run diagnostic first**:
   ```bash
   node scripts/check-dev-bypass-setup.mjs
   ```

2. **Share the output** - it will tell you exactly what to fix

3. **Check common issues**:
   - ✓ `npm run seed` was executed
   - ✓ `NODE_ENV=development` in `.env.local`
   - ✓ `SUPABASE_SERVICE_ROLE_KEY` is set
   - ✓ Service role key is correct (not anon key)
   - ✓ Supabase is running/accessible

4. **Try these commands**:
   ```bash
   # Clear cache and rebuild
   rm -rf .next
   npm run build
   npm run dev
   ```

5. **Check logs carefully**:
   - Browser console errors (F12)
   - Server logs (in terminal running `npm run dev`)
   - Look for [dev-bypass] messages

---

## ✅ Success Indicators

When Dev Bypass is working correctly:

```
[dev-bypass] Starting bypass for user: 110e7400...
[dev-bypass] Looking for W&W organization...
[dev-bypass] Found W&W org: [id]
[dev-bypass] Looking for W&W venues...
[dev-bypass] Found venues: ora, avenue, black-tape
[dev-bypass] Looking for organization_owner role...
[dev-bypass] Found org_owner role: [id]
✓ Browser redirects to /owner/gateway
✓ Dashboard shows three venue cards
✓ No "Access Restricted" error
```

---

## 🚀 You're Ready When

- [ ] Diagnostic script passes all checks
- [ ] Dev Bypass button appears on login page
- [ ] Button click shows no errors
- [ ] You land on W&W dashboard
- [ ] All three venues are visible
- [ ] No "Access Restricted" messages

---

**Last Updated**: 2026-08-21  
**Status**: Use this if Dev Bypass doesn't work
