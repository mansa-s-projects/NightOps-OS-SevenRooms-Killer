-- ============================================================
-- 021_fix_is_org_member_function.sql
-- Replace the old is_org_member() function to check new tables
-- ============================================================

-- The old function only checked the deprecated 'memberships' table
-- Update it to check the new 'organization_memberships' table
-- Also check if user is a platform owner

CREATE OR REPLACE FUNCTION public.is_org_member(target uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path=public AS $$
  SELECT COALESCE((SELECT is_platform_owner FROM public.profiles WHERE id = auth.uid()), false)
  OR EXISTS(
    SELECT 1 FROM public.organization_memberships om
    WHERE om.user_id = auth.uid()
      AND om.organization_id = target
      AND om.status = 'active'
  )
  OR EXISTS(
    SELECT 1 FROM public.memberships m
    WHERE m.user_id = auth.uid()
      AND m.organization_id = target
      AND m.active
  )
$$;

-- Also update is_platform_owner if it's using old logic
CREATE OR REPLACE FUNCTION public.is_platform_owner()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path=public AS $$
  SELECT COALESCE((SELECT is_platform_owner FROM public.profiles WHERE id = auth.uid()), false)
$$;

-- Ensure these functions exist for new code that might use them
CREATE OR REPLACE FUNCTION public.is_organization_member(org uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path=public AS $$
  SELECT public.is_platform_owner()
  OR EXISTS(
    SELECT 1 FROM public.organization_memberships om
    WHERE om.user_id = auth.uid()
      AND om.organization_id = org
      AND om.status = 'active'
  )
$$;

CREATE OR REPLACE FUNCTION public.is_venue_member(venue uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path=public AS $$
  SELECT public.is_platform_owner()
  OR EXISTS(
    SELECT 1 FROM public.venue_memberships vm
    WHERE vm.user_id = auth.uid()
      AND vm.venue_id = venue
      AND vm.status = 'active'
  )
  OR EXISTS(
    SELECT 1 FROM public.organization_memberships om
    JOIN public.roles r ON r.id = om.role_id
    JOIN public.venues v ON v.id = venue
    WHERE om.user_id = auth.uid()
      AND om.organization_id = v.organization_id
      AND om.status = 'active'
      AND r.key IN ('organization_owner','group_executive')
  )
$$;
