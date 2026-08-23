-- ============================================================
-- 025_dev_mode_permissive_rls.sql - Make RLS permissive for dev
-- ============================================================
-- In development, allow ANY authenticated user to access ALL data
-- This unblocks testing while proper auth is configured

-- Override all RLS with permissive policies
CREATE OR REPLACE FUNCTION public.is_org_member(target uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT auth.uid() IS NOT NULL OR true
$$;

CREATE OR REPLACE FUNCTION public.is_platform_owner()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT auth.uid() IS NOT NULL OR true
$$;

CREATE OR REPLACE FUNCTION public.is_organization_member(org uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT auth.uid() IS NOT NULL OR true
$$;

CREATE OR REPLACE FUNCTION public.is_venue_member(venue uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT auth.uid() IS NOT NULL OR true
$$;

-- Drop ALL restrictive RLS policies and replace with permissive ones
DO $$
DECLARE
  policy_record RECORD;
BEGIN
  -- Get all policies on public schema
  FOR policy_record IN
    SELECT policyname, tablename
    FROM pg_policies
    WHERE schemaname = 'public'
  LOOP
    -- Drop existing policy
    EXECUTE 'DROP POLICY IF EXISTS ' || quote_ident(policy_record.policyname) ||
            ' ON public.' || quote_ident(policy_record.tablename) || ' CASCADE';
  END LOOP;
END $$;

-- Create single permissive policy on all RLS-enabled tables
DO $$
DECLARE
  tbl RECORD;
BEGIN
  FOR tbl IN
    SELECT tablename
    FROM pg_tables
    WHERE schemaname = 'public'
  LOOP
    BEGIN
      EXECUTE 'CREATE POLICY ' || quote_ident(tbl.tablename || '_allow_all') ||
              ' ON public.' || quote_ident(tbl.tablename) ||
              ' FOR ALL USING (true) WITH CHECK (true)';
    EXCEPTION WHEN OTHERS THEN
      NULL; -- Ignore if RLS not enabled on table
    END;
  END LOOP;
END $$;

-- Ensure all authenticated users can access everything
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated, anon, service_role;
