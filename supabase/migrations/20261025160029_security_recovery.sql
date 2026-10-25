-- Forward recovery for installations that already ran 022/025/026/029.
-- Run only after isolated security tests and operator approval. No row deletion.
BEGIN;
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


CREATE SCHEMA IF NOT EXISTS nightops_private;
REVOKE ALL ON SCHEMA nightops_private FROM PUBLIC, anon;
GRANT USAGE ON SCHEMA nightops_private TO authenticated, service_role;

-- Definer lookup prevents profiles/membership policy recursion. It returns only
-- an authorization boolean for the verified caller and never accepts a user ID.
CREATE OR REPLACE FUNCTION nightops_private.scope_access(org uuid, venue uuid, perm text DEFAULT NULL)
RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = pg_catalog AS $$
BEGIN
  IF auth.uid() IS NULL THEN RETURN false; END IF;
  IF public.is_platform_owner() THEN RETURN true; END IF;
  IF venue IS NOT NULL THEN
    IF NOT EXISTS (SELECT 1 FROM public.venues v WHERE v.id = venue AND (org IS NULL OR v.organization_id = org)) THEN RETURN false; END IF;
    IF perm IS NULL THEN RETURN public.is_venue_member(venue); END IF;
    RETURN public.has_venue_permission(venue, perm);
  END IF;
  IF org IS NULL THEN RETURN false; END IF;
  IF perm IS NULL THEN RETURN public.is_organization_member(org); END IF;
  IF public.has_organization_permission(org, perm) THEN RETURN true; END IF;
  -- Guests and workforce records are shared within an organization by design.
  IF perm IN ('guests.read','guests.write','staff.manage') THEN
    RETURN EXISTS (
      SELECT 1 FROM public.venue_memberships vm
      JOIN public.venues v ON v.id = vm.venue_id AND v.organization_id = vm.organization_id
      JOIN public.role_permissions rp ON rp.role_id = vm.role_id
      JOIN public.permissions p ON p.id = rp.permission_id
      WHERE vm.user_id = auth.uid() AND vm.organization_id = org
        AND vm.status = 'active' AND p.key = perm
    );
  END IF;
  RETURN false;
END $$;
REVOKE ALL ON FUNCTION nightops_private.scope_access(uuid,uuid,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION nightops_private.scope_access(uuid,uuid,text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.active_org_member(org uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog AS $$
 SELECT auth.uid() IS NOT NULL AND public.is_organization_member(org)
$$;
CREATE OR REPLACE FUNCTION public.active_venue_member(v uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog AS $$
 SELECT auth.uid() IS NOT NULL AND public.is_venue_member(v)
$$;

CREATE OR REPLACE FUNCTION nightops_private.slug_access(slug text, perm text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT auth.uid() IS NOT NULL
   AND (SELECT count(*) FROM public.venues v WHERE v.slug=$1)=1
   AND EXISTS (SELECT 1 FROM public.venues v WHERE v.slug=$1 AND nightops_private.scope_access(v.organization_id,v.id,perm))
$$;
REVOKE ALL ON FUNCTION nightops_private.slug_access(text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION nightops_private.slug_access(text,text) TO authenticated,service_role;
-- Preserve identity enrichment without exposing unrelated profiles or recursion.
CREATE OR REPLACE FUNCTION nightops_private.profile_visible(target uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT auth.uid() IS NOT NULL AND (target=auth.uid() OR public.is_platform_owner() OR EXISTS (
   SELECT 1 FROM public.staff_profiles sp WHERE sp.profile_id=target
   AND nightops_private.scope_access(sp.organization_id,sp.venue_id,'staff.manage')
 ))
$$;
REVOKE ALL ON FUNCTION nightops_private.profile_visible(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION nightops_private.profile_visible(uuid) TO authenticated,service_role;

-- Rebuild policies atomically. Old dev migrations deleted legitimate policies,
-- so merely enabling RLS or removing *_allow_all would not repair them.
DO $$ DECLARE r record; BEGIN
  FOR r IN SELECT tablename, policyname FROM pg_policies WHERE schemaname = 'public' LOOP
    EXECUTE format('DROP POLICY %I ON public.%I', r.policyname, r.tablename);
  END LOOP;
  FOR r IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', r.tablename);
  END LOOP;
END $$;

-- Remove global/public and anonymous mutation privileges, including TRUNCATE
-- which is not protected by RLS. Grant only policy-controlled DML.
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC, anon, authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM PUBLIC, anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM PUBLIC, anon, authenticated;

-- No arbitrary public SECURITY DEFINER RPC execution. Only audited, boolean
-- membership helpers are callable by signed-in clients for policies/guards.
REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_platform_owner(), public.is_org_member(uuid),
 public.is_organization_member(uuid), public.is_organization_owner(uuid),
 public.is_venue_member(uuid), public.has_organization_permission(uuid,text),
 public.has_venue_permission(uuid,text), public.active_org_member(uuid),
 public.active_venue_member(uuid) TO authenticated, service_role;

-- Direct-scope tables. Unknown or unscoped tables remain platform-owner only.
-- The explicit permission map keeps membership separate from write authority.
DO $$ DECLARE
 t record; org_expr text; venue_expr text; read_expr text; write_expr text;
 read_perm text; write_perm text; parent_table text; parent_key text;
BEGIN
 FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
  IF t.tablename IN ('profiles','organization_memberships','venue_memberships','memberships',
    'roles','permissions','role_permissions','user_security_settings','organizations','venues') THEN CONTINUE; END IF;
  org_expr := 'NULL::uuid'; venue_expr := 'NULL::uuid';
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name=t.tablename AND column_name='organization_id') THEN org_expr := 'organization_id'; END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name=t.tablename AND column_name='venue_id') THEN venue_expr := 'venue_id'; END IF;
  read_perm := NULL; write_perm := 'venue.manage';
  IF t.tablename IN ('incidents') THEN read_perm := 'incidents.view'; write_perm := 'incidents.manage';
  ELSIF t.tablename = 'approval_requests' THEN read_perm := 'approval.view'; write_perm := 'approval.decide';
  ELSIF t.tablename IN ('reservations','public_bookings') THEN read_perm := 'reservations.read'; write_perm := 'reservations.write';
  ELSIF t.tablename = 'guest_profiles' THEN read_perm := 'guests.read'; write_perm := 'guests.write';
  ELSIF t.tablename LIKE 'payroll_%' THEN read_perm := 'finance.view'; write_perm := 'finance.approve';
  ELSIF t.tablename IN ('staff','staff_profiles','staff_tasks','staff_assets','departments','shifts','assets','attendance_corrections','training_courses','training_assignments','training_records','performance_records','performance_reviews','time_off_requests','staff_time_off') THEN read_perm := 'staff.manage'; write_perm := 'staff.manage';
  ELSIF t.tablename IN ('show_requests','show_queue_items','now_playing_sessions','song_requests','display_targets','display_commands','display_devices','show_cues','show_audit_logs','intercom_messages') THEN read_perm := 'floor.read'; write_perm := 'floor.write';
  ELSIF t.tablename LIKE 'floor_%' OR t.tablename IN ('booking_calendars','booking_services','calendar_groups','calendar_bookings','availability_schedules','events','bookable_rooms','bookable_equipment') THEN read_perm := 'floor.read'; write_perm := 'floor.write';
  END IF;
  IF org_expr = 'NULL::uuid' AND venue_expr = 'NULL::uuid' THEN
    read_expr := 'public.is_platform_owner()'; write_expr := read_expr;
  ELSE
    read_expr := format('nightops_private.scope_access(%s,%s,%L)', org_expr, venue_expr, read_perm);
    write_expr := format('nightops_private.scope_access(%s,%s,%L)', org_expr, venue_expr, write_perm);
  END IF;
  -- Floor editor uses slugs, which are unique only within each org. Fail closed
  -- on ambiguous slugs rather than admitting a sibling organization's rows.
  IF t.tablename IN ('floor_plan_zones','floor_plan_objects') THEN
    read_expr := 'nightops_private.slug_access(venue_slug,''floor.read'')';
    write_expr := replace(read_expr,'''floor.read''','''floor.write''');
  END IF;
  -- Children inherit authorization through the parent row's own RLS. No
  -- arbitrary foreign key can move a child to an inaccessible parent.
  parent_table := NULL; parent_key := NULL;
  IF t.tablename IN ('availability_rules','availability_overrides') THEN parent_table := 'availability_schedules'; parent_key := 'schedule_id';
  ELSIF t.tablename IN ('show_request_tracks','show_team_assignments','show_status_events') THEN parent_table := 'show_requests'; parent_key := 'show_request_id';
  ELSIF t.tablename IN ('booking_equipment_allocations','booking_form_responses','booking_notifications') THEN parent_table := 'calendar_bookings'; parent_key := 'booking_id';
  ELSIF t.tablename IN ('booking_form_fields','calendar_schedule_assignments') THEN parent_table := 'booking_calendars'; parent_key := 'calendar_id';
  ELSIF t.tablename = 'intercom_acknowledgements' THEN parent_table := 'intercom_messages'; parent_key := 'message_id';
  ELSIF t.tablename = 'attendance' THEN parent_table := 'shifts'; parent_key := 'shift_id';
  ELSIF t.tablename IN ('staff_venue_assignments','staff_role_assignments','staff_skills','staff_certifications','staff_documents','staff_availability','asset_assignments') THEN parent_table := 'staff_profiles'; parent_key := 'staff_id';
  END IF;
  IF parent_table IS NOT NULL THEN
    read_expr := format('EXISTS (SELECT 1 FROM public.%I parent WHERE parent.id = %I.%I)',parent_table,t.tablename,parent_key);
    -- Scope read via parent, and write via its module-specific permission.
    IF parent_table = 'show_requests' OR parent_table='intercom_messages' OR parent_table = 'availability_schedules' OR parent_table = 'booking_calendars' OR parent_table = 'calendar_bookings' THEN write_perm := 'floor.write';
    ELSIF parent_table = 'staff_profiles' OR parent_table = 'shifts' THEN write_perm := 'staff.manage'; END IF;
    write_expr := format('EXISTS (SELECT 1 FROM public.%I parent WHERE parent.id = %I.%I AND nightops_private.scope_access(parent.organization_id,%s,%L))',
      parent_table,t.tablename,parent_key,
      CASE WHEN parent_table='staff_profiles' THEN 'NULL::uuid' ELSE 'parent.venue_id' END, write_perm);
  END IF;
  EXECUTE format('CREATE POLICY security_read ON public.%I FOR SELECT TO authenticated USING (%s)',t.tablename,read_expr);
  EXECUTE format('CREATE POLICY security_insert ON public.%I FOR INSERT TO authenticated WITH CHECK (%s)',t.tablename,write_expr);
  EXECUTE format('CREATE POLICY security_update ON public.%I FOR UPDATE TO authenticated USING (%s) WITH CHECK (%s)',t.tablename,write_expr,write_expr);
  EXECUTE format('CREATE POLICY security_delete ON public.%I FOR DELETE TO authenticated USING (%s)',t.tablename,write_expr);
 END LOOP;
END $$;

-- Identity and membership catalogs are never self-service privilege escalation.
CREATE POLICY profiles_read ON public.profiles FOR SELECT TO authenticated USING (nightops_private.profile_visible(id));
CREATE POLICY profiles_update ON public.profiles FOR UPDATE TO authenticated USING (id=auth.uid()) WITH CHECK (id=auth.uid());
REVOKE INSERT, UPDATE, DELETE ON public.profiles FROM authenticated;
GRANT UPDATE(full_name,phone,avatar_url) ON public.profiles TO authenticated;
CREATE POLICY org_membership_read ON public.organization_memberships FOR SELECT TO authenticated USING (user_id=auth.uid() OR public.has_organization_permission(organization_id,'members.manage'));
CREATE POLICY venue_membership_read ON public.venue_memberships FOR SELECT TO authenticated USING (user_id=auth.uid() OR public.has_organization_permission(organization_id,'members.manage'));
CREATE POLICY legacy_membership_read ON public.memberships FOR SELECT TO authenticated USING (user_id=auth.uid() OR public.is_platform_owner());
-- Provisioning and membership mutations go through authorized server endpoints.
CREATE POLICY settings_read ON public.user_security_settings FOR SELECT TO authenticated USING (user_id=auth.uid() OR public.is_platform_owner());
CREATE POLICY org_read ON public.organizations FOR SELECT TO authenticated USING (public.is_organization_member(id) OR EXISTS (SELECT 1 FROM public.venue_memberships vm WHERE vm.organization_id=organizations.id AND vm.user_id=auth.uid() AND vm.status='active'));
CREATE POLICY venue_read ON public.venues FOR SELECT TO authenticated USING (public.is_venue_member(id));
CREATE POLICY org_write ON public.organizations FOR UPDATE TO authenticated USING (public.has_organization_permission(id,'organization.manage')) WITH CHECK (public.has_organization_permission(id,'organization.manage'));
CREATE POLICY venue_write ON public.venues FOR UPDATE TO authenticated USING (public.has_venue_permission(id,'venue.manage')) WITH CHECK (public.has_venue_permission(id,'venue.manage'));
CREATE POLICY roles_read ON public.roles FOR SELECT TO authenticated USING (true);
CREATE POLICY permissions_read ON public.permissions FOR SELECT TO authenticated USING (true);
CREATE POLICY role_permissions_read ON public.role_permissions FOR SELECT TO authenticated USING (true);
-- Public branding and published booking configuration remain readable.
GRANT SELECT ON public.organization_branding, public.venue_branding, public.booking_calendars, public.booking_services TO anon;
CREATE POLICY public_org_branding ON public.organization_branding FOR SELECT TO anon USING (true);
CREATE POLICY public_venue_branding ON public.venue_branding FOR SELECT TO anon USING (true);
CREATE POLICY published_calendars ON public.booking_calendars FOR SELECT TO anon USING (public_enabled AND status='published');
CREATE POLICY published_services ON public.booking_services FOR SELECT TO anon USING (public_enabled AND status='active');
-- Public booking inserts remain possible; token-based reads/updates belong in
-- server handlers, never a policy that only checks whether a token is nonnull.
GRANT INSERT ON public.public_bookings TO anon;
CREATE POLICY public_booking_insert ON public.public_bookings FOR INSERT TO anon WITH CHECK (true);
CREATE OR REPLACE FUNCTION public.promote_next_song(
  p_venue_id UUID,
  p_org_id UUID,
  p_user_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_catalog
AS $$
DECLARE
  v_next_song RECORD;
  v_new_session RECORD;
BEGIN
  IF auth.uid() IS NULL OR NOT nightops_private.scope_access(p_org_id,p_venue_id,'floor.write') THEN
    RAISE EXCEPTION 'Not authorized for venue' USING ERRCODE='42501';
  END IF;
  -- End current session if active
  UPDATE now_playing_sessions
  SET ended_at = now()
  WHERE venue_id = p_venue_id AND ended_at IS NULL;

  -- Select next queued song request
  SELECT * INTO v_next_song
  FROM song_requests
  WHERE venue_id = p_venue_id
    AND organization_id = p_org_id
    AND status IN ('approved','queued','sent_to_dj')
  ORDER BY priority DESC, queue_position ASC, created_at ASC
  LIMIT 1
  FOR UPDATE;

  IF v_next_song.id IS NOT NULL THEN
    -- Update song status to playing
    UPDATE song_requests
    SET status = 'playing', updated_at = now()
    WHERE id = v_next_song.id;

    -- Create new Now Playing Session
    INSERT INTO now_playing_sessions (
      organization_id, venue_id, track_title, artist, source_url, source_platform, started_at, set_by
    ) VALUES (
      p_org_id, p_venue_id, v_next_song.song_title, v_next_song.artist, v_next_song.source_url, 'youtube', now(), auth.uid()
    ) RETURNING * INTO v_new_session;

    RETURN jsonb_build_object('success', true, 'promoted', true, 'song_title', v_next_song.song_title, 'artist', v_next_song.artist);
  ELSE
    RETURN jsonb_build_object('success', true, 'promoted', false, 'message', 'No approved songs in queue');
  END IF;
END;
$$;

-- B. Dispatch Display Trigger (Atomic Display Trigger Dispatch)
CREATE OR REPLACE FUNCTION public.dispatch_display_trigger(
  p_venue_id UUID,
  p_org_id UUID,
  p_command_type TEXT,
  p_payload JSONB DEFAULT '{}'::jsonb,
  p_user_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_catalog
AS $$
DECLARE
  v_cmd RECORD;
BEGIN
  IF auth.uid() IS NULL OR NOT nightops_private.scope_access(p_org_id,p_venue_id,'floor.write') THEN
    RAISE EXCEPTION 'Not authorized for venue' USING ERRCODE='42501';
  END IF;
  -- Deactivate existing active commands for venue
  UPDATE display_commands
  SET is_active = false
  WHERE venue_id = p_venue_id AND is_active = true;

  -- Insert new active command
  INSERT INTO display_commands (
    organization_id, venue_id, command_type, payload, is_active, issued_by
  ) VALUES (
    p_org_id, p_venue_id, p_command_type, p_payload, true, auth.uid()
  ) RETURNING * INTO v_cmd;

  -- Log audit record
  INSERT INTO show_audit_logs (
    organization_id, venue_id, action_type, entity_type, entity_id, details, performed_by
  ) VALUES (
    p_org_id, p_venue_id, 'display_trigger', 'display_commands', v_cmd.id, jsonb_build_object('command_type', p_command_type), auth.uid()
  );

  RETURN jsonb_build_object('success', true, 'command_id', v_cmd.id, 'command_type', p_command_type);
END;
$$;

GRANT EXECUTE ON FUNCTION public.promote_next_song(uuid,uuid,uuid),
 public.dispatch_display_trigger(uuid,uuid,text,jsonb,uuid) TO authenticated,service_role;
COMMIT;
