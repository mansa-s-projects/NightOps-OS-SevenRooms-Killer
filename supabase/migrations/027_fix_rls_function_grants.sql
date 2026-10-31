-- ============================================================
-- 027_fix_rls_function_grants.sql
-- Restore EXECUTE + SELECT grants for RLS helper functions/tables
-- ============================================================
-- WHAT THIS FIXES
-- --------------
-- On the remote project (keypajwavusxjfadfpoo) authenticated (and anon)
-- sessions failed with:
--   permission denied for function is_org_member   (SQLSTATE 42501)
-- whenever a query hit an RLS policy referencing the public-schema helper
-- functions (is_org_member, is_organization_member, is_venue_member,
-- is_platform_owner, has_*_permission, ...).
--
-- PostgreSQL requires EXECUTE privilege on a function even when it is
-- SECURITY DEFINER, so the helper functions MUST be granted to the roles that
-- run RLS-evaluated queries.
--
-- HOW TO APPLY
-- ------------
-- Open the Supabase dashboard -> SQL Editor for project keypajwavusxjfadfpoo
-- and run this whole file, OR from the repo root (on a machine where the
-- supabase CLI can spawn native binaries):
--   supabase db push --db-url "$DATABASE_URL"
--
-- This migration is idempotent and safe to run repeatedly.
-- ============================================================

-- 1) Grant EXECUTE on every public-schema routine to the roles used by the app
DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT n.nspname AS schema, p.proname AS name,
           pg_get_function_identity_arguments(p.oid) AS args
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.prokind IN ('f','p') -- functions + procedures
  LOOP
    BEGIN
      EXECUTE format(
        'GRANT EXECUTE ON FUNCTION %I.%I(%s) TO anon, authenticated, service_role',
        r.schema, r.name, r.args
      );
    EXCEPTION WHEN OTHERS THEN
      RAISE NOTICE 'Could not grant on %(%), %', r.name, r.args, SQLERRM;
    END;
  END LOOP;
END $$;

-- 2) Membership/provider tables read by the RLS helpers (definer-owned, but
--    explicit grants are harmless and future-proof) + public booking flows.
GRANT SELECT ON public.organization_memberships TO anon, authenticated, service_role;
GRANT SELECT ON public.venue_memberships TO anon, authenticated, service_role;
GRANT SELECT ON public.roles TO anon, authenticated, service_role;
GRANT SELECT ON public.permissions TO anon, authenticated, service_role;
GRANT SELECT ON public.role_permissions TO anon, authenticated, service_role;
GRANT SELECT ON public.profiles TO authenticated, service_role;

-- 3) Public pre-auth pages (online booking /b, /book, /request-song and the
--    canonical-venue resolver) read venue + org rows through the anon client.
--    RLS still gates rows: only policies that explicitly allow anon (e.g.
--    org_branding_select USING(true), booking_*_public_select) become visible.
GRANT SELECT ON public.venues TO anon, authenticated, service_role;
GRANT SELECT ON public.organizations TO anon, authenticated, service_role;

-- 4) Sanity check helper (optional): confirm the grants took effect.
--    select has_function_privilege('authenticated','public.is_org_member(uuid)','EXECUTE');
