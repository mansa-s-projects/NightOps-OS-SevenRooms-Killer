-- ============================================================
-- 026_disable_rls_dev.sql - Disable all RLS in development
-- ============================================================
-- For development/testing, RLS is disabled so data is accessible.
-- Production should keep RLS enabled.

DO $$
DECLARE
  tbl RECORD;
BEGIN
  -- Disable RLS on ALL tables in public schema
  FOR tbl IN
    SELECT tablename
    FROM pg_tables
    WHERE schemaname = 'public'
  LOOP
    BEGIN
      EXECUTE 'ALTER TABLE public.' || quote_ident(tbl.tablename) || ' DISABLE ROW LEVEL SECURITY';
    EXCEPTION WHEN OTHERS THEN
      NULL; -- Ignore if RLS not enabled
    END;
  END LOOP;
END $$;

-- Allow all access
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO public, authenticated, anon, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL SEQUENCES IN SCHEMA public TO public, authenticated, anon, service_role;
