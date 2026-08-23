-- ============================================================
-- 023_fix_missing_schema.sql - Create missing tables and columns
-- ============================================================

-- 1. Create floor_plan_versions table (referenced by floor/versions/page.tsx)
CREATE TABLE IF NOT EXISTS public.floor_plan_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  venue_id UUID NOT NULL REFERENCES public.venues ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES public.organizations ON DELETE CASCADE,
  floor_plan_data JSONB NOT NULL DEFAULT '{}',
  version_number INT NOT NULL,
  created_by UUID REFERENCES public.profiles,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  is_active BOOLEAN DEFAULT false,
  UNIQUE(venue_id, version_number)
);

CREATE INDEX IF NOT EXISTS idx_floor_plan_versions_venue ON public.floor_plan_versions(venue_id);
CREATE INDEX IF NOT EXISTS idx_floor_plan_versions_org ON public.floor_plan_versions(organization_id);

ALTER TABLE public.floor_plan_versions ENABLE ROW LEVEL SECURITY;

CREATE POLICY floor_plan_versions_select ON public.floor_plan_versions
  FOR SELECT USING (public.is_organization_member(organization_id) OR public.is_platform_owner());

CREATE POLICY floor_plan_versions_insert ON public.floor_plan_versions
  FOR INSERT WITH CHECK (public.is_organization_member(organization_id) OR public.is_platform_owner());

CREATE POLICY floor_plan_versions_update ON public.floor_plan_versions
  FOR UPDATE USING (public.is_organization_member(organization_id) OR public.is_platform_owner());

CREATE POLICY floor_plan_versions_delete ON public.floor_plan_versions
  FOR DELETE USING (public.is_organization_member(organization_id) OR public.is_platform_owner());

-- 2. Add missing venue_id column to promoters table if it doesn't exist
ALTER TABLE public.promoters ADD COLUMN IF NOT EXISTS venue_id UUID REFERENCES public.venues ON DELETE CASCADE;

-- 3. Fix guest_profiles RLS - ensure it uses new org membership check
DROP POLICY IF EXISTS org_member_guests ON public.guest_profiles;

CREATE POLICY org_member_guests ON public.guest_profiles
  FOR SELECT USING (
    public.is_organization_member(organization_id) OR public.is_platform_owner()
  );

-- 4. Ensure approval_requests has RLS (from 001 but might be missing new policies)
DROP POLICY IF EXISTS org_member_approval_requests ON public.approval_requests;

CREATE POLICY org_member_approval_requests ON public.approval_requests
  FOR SELECT USING (
    public.is_organization_member(organization_id) OR public.is_platform_owner()
  );

-- 5. Ensure incidents has RLS with new org membership check
DROP POLICY IF EXISTS org_member_incidents ON public.incidents;

CREATE POLICY org_member_incidents ON public.incidents
  FOR SELECT USING (
    public.is_organization_member(organization_id) OR public.is_platform_owner()
  );
