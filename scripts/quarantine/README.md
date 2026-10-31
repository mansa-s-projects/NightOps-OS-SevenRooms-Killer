# Quarantined Scripts

**⚠️ WARNING: These scripts contain hardcoded credentials and/or perform destructive remote mutations. DO NOT RUN CASUALLY.**

## Quarantined Files

| Script | Risk Level | Reason |
|--------|------------|--------|
| `test-db-connection.ts` | HIGH | Contains hardcoded remote Supabase pooler DSN with project ref + password list |
| `reset-dino-password.ts` | HIGH | Contains hardcoded real password, mutates remote auth users |
| `migrate-duplicate-venues.ts` | HIGH | Performs bulk remote updates/deletes on venues table |
| `reset-dev-data.mjs` | HIGH | Deletes remote auth users and recreates them |
| `fix-test-supervisor.ts` | MEDIUM | Mutates remote user roles/permissions |
| `seed-development-data.ts` | MEDIUM | Inserts data directly into remote Supabase |
| `test-db-permissions.ts` | MEDIUM | Signs in to remote Supabase with real credentials |

## Safe Alternatives

For local development:
- Use `npm run seed` (runs `scripts/seed-supabase.ts` which only outputs SQL)
- Use Supabase Dashboard SQL Editor for migrations
- Use `scripts/check-dev-bypass-setup.mjs` for verifying dev environment

For remote operations:
- Use Supabase Dashboard (SQL Editor, Auth, Database)
- Use `supabase` CLI with proper environment variables
- Never commit scripts with hardcoded credentials

## Recovery

If you need to run any of these scripts:
1. Review the code thoroughly
2. Replace hardcoded credentials with environment variables
3. Test against a local Supabase instance first
4. Get explicit approval before running against production

**These scripts were moved here on 2026-10-25 as part of the security hardening sprint.**