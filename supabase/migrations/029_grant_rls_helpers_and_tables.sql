-- ============================================================
-- 029_grant_rls_helpers_and_tables.sql
--
-- SYSTEMIC FIX for the live-project permission gap (verified 2026-10-12):
--
--   even authenticated client sessions hit
--     42501 "permission denied for function is_org_member"  (venues)
--     42501 "permission denied for table incidents"          (incidents)
--
-- Root cause: the RLS helper functions (is_org_member,
-- is_organization_member, is_venue_member, is_platform_owner, has_*_permission)
-- lost their EXECUTE grants (functions were recreated by migrations 025/026
-- without grants, and migration 027 was never applied on the remote project),
-- and several tables lack SELECT grants for the anon/authenticated roles that
-- the application's client queries rely on.
--
-- Safe to run repeatedly. No destructive operations.
-- ============================================================

-- 1) EXECUTE on every public-schema routine for the app roles
DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT n.nspname AS schema, p.proname AS name,
           pg_get_function_identity_arguments(p.oid) AS args
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.prokind IN ('f','p')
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

-- 2) Table privileges required by client-side queries (venues, incidents,
--    profiles are embedded in FK joins for reporter/staff names, plus the
--    membership catalogs used by RLS helper functions).
GRANT SELECT ON public.venues                  TO anon, authenticated, service_role;
GRANT SELECT ON public.organizations           TO anon, authenticated, service_role;
GRANT SELECT ON public.incidents               TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.incidents TO authenticated, service_role;
GRANT SELECT ON public.profiles                TO anon, authenticated, service_role;
GRANT SELECT, UPDATE ON public.profiles        TO authenticated, service_role;

GRANT SELECT ON public.organization_memberships TO anon, authenticated, service_role;
GRANT SELECT ON public.venue_memberships        TO anon, authenticated, service_role;
GRANT SELECT ON public.roles                    TO anon, authenticated, service_role;
GRANT SELECT ON public.staff_profiles           TO anon, authenticated, service_role;
GRANT SELECT ON public.departments              TO anon, authenticated, service_role;

-- 3) Default privileges so future tables created by migrations are usable by
--    the same roles without further manual grants.
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO anon;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, USAGE ON SEQUENCES TO anon, authenticated, service_role;

-- 4) Sanity check helper (return 1 row when healthy):
-- select proname from pg_proc p
--   join pg_namespace n on n.oid = p.pronamespace
--   where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'EXECUTE')
--   limit 1;