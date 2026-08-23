-- ============================================================
-- 022_dev_mode_rls_override.sql
-- Development-mode RLS override for easier testing
-- ============================================================

-- For development, allow authenticated users to read all organization data
-- if they have ANY active organization membership (not just the specific org)

CREATE OR REPLACE FUNCTION public.is_org_member(target uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path=public AS $$
  SELECT COALESCE((SELECT is_platform_owner FROM public.profiles WHERE id = auth.uid()), false)
  OR (auth.uid() IS NOT NULL AND (SELECT COUNT(*) FROM public.organization_memberships WHERE user_id = auth.uid() AND status = 'active') > 0)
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
  OR EXISTS(
    SELECT 1 FROM public.venue_memberships vm
    WHERE vm.user_id = auth.uid()
      AND vm.status = 'active'
  )
$$;
