-- Expand venues SELECT RLS to also allow venue_members and staff assignments
-- (is_venue_member already checks: platform_owner, venue_memberships, org_exec roles)
DROP POLICY IF EXISTS venues_select ON public.venues;
CREATE POLICY venues_select ON public.venues
  FOR SELECT
  USING (
    is_org_member(organization_id)
    OR is_platform_owner()
    OR is_venue_member(id)
  );