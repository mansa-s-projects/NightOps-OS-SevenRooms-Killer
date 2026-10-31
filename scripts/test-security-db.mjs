import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';

// Never consume the application's DATABASE_URL or Supabase project credentials.
// Native mode requires a dedicated, explicitly named disposable localhost DB.
const nativeUrl = process.env.NIGHTOPS_SECURITY_TEST_DATABASE_URL;
let db;
if (nativeUrl) {
  const url = new URL(nativeUrl);
  if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) || !/^\/nightops_security_test(?:_\w+)?$/.test(url.pathname)) {
    throw new Error('Refusing anything except a disposable localhost nightops_security_test database');
  }
  const { Client } = await import('pg');
  const client = new Client({ connectionString: nativeUrl }); await client.connect();
  db = { exec: sql => client.query(sql), query: sql => client.query(sql), close: () => client.end() };
} else {
  const { PGlite } = await import('@electric-sql/pglite'); db = new PGlite();
  console.log('Embedded PostgreSQL mode: pgcrypto extension installation is omitted; native CI executes original SQL unchanged.');
}
let checks = 0;
const check = async (sql, expected, message) => {
  const { rows } = await db.query(sql);
  assert.equal(Object.values(rows[0])[0], expected, message); checks++;
};
const denied = async (sql, message) => {
  let blocked = false;
  try { await db.exec(sql); } catch (error) {
    if (!['42501', '23514'].includes(error.code)) throw error;
    blocked = true;
  }
  assert.ok(blocked, message); checks++;
};
const as = async user => {
  await db.exec(`RESET ROLE; SET ROLE authenticated; SELECT set_config('request.jwt.claim.sub','${user}',false);`);
};
const userA='10000000-0000-0000-0000-000000000001', userB='10000000-0000-0000-0000-000000000002';
const orgA='20000000-0000-0000-0000-000000000001', orgB='20000000-0000-0000-0000-000000000002';
const venueA='30000000-0000-0000-0000-000000000001', venueB='30000000-0000-0000-0000-000000000002', venueC='30000000-0000-0000-0000-000000000003';
const incidentA='40000000-0000-0000-0000-000000000001', incidentB='40000000-0000-0000-0000-000000000002', incidentC='40000000-0000-0000-0000-000000000003';
const role='50000000-0000-0000-0000-000000000001';
try {
  await db.exec(`CREATE SCHEMA auth;
    CREATE TABLE auth.users(id uuid PRIMARY KEY, email text);
    CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;
    GRANT USAGE ON SCHEMA auth TO anon, authenticated, service_role;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    CREATE FUNCTION auth.role() RETURNS text LANGUAGE sql STABLE AS $$ SELECT coalesce(nullif(current_setting('request.jwt.claim.role',true),''),current_user) $$;`);
  const files = (await readdir('supabase/migrations')).filter(f => f.endsWith('.sql')).sort();
  const recovery = files.find(f => f.endsWith('_security_recovery.sql'));
  for (const file of files) {
    let sql = await readFile(`supabase/migrations/${file}`, 'utf8');
    if (!nativeUrl) sql = sql.replace(/create extension if not exists "?pgcrypto"?;/gi, '');
    try { await db.exec(sql); } catch (e) { throw new Error(`Migration ${file}: ${e.message}`, { cause: e }); }
    checks++; console.log(`Migration passed: ${file}`);
    if (file.startsWith('024_')) {
      await db.exec(`INSERT INTO public.organizations(id,name,slug) VALUES ('90000000-0000-0000-0000-000000000001','Preservation fixture','preservation-fixture');
      INSERT INTO public.staff(id,organization_id,full_name) VALUES ('90000000-0000-0000-0000-000000000002','90000000-0000-0000-0000-000000000001','Preserved Staff');`);
    }

  }
  await check("SELECT full_name FROM public.staff WHERE id='90000000-0000-0000-0000-000000000002'",'Preserved Staff','staff alignment preserves preexisting rows');
  await check("SELECT count(*)::int FROM information_schema.columns WHERE table_schema='public' AND table_name='staff' AND column_name IN ('venue_id','department','employment_type','updated_at')",4,'staff has required app columns');
  await db.exec(`
    INSERT INTO auth.users VALUES ('${userA}','a@test.invalid'),('${userB}','b@test.invalid');
    INSERT INTO public.profiles(id,full_name,email) VALUES ('${userA}','A','a@test.invalid'),('${userB}','B','b@test.invalid');
    INSERT INTO public.organizations(id,name,slug) VALUES ('${orgA}','Org A','org-a'),('${orgB}','Org B','org-b');
    INSERT INTO public.venues(id,organization_id,name,slug) VALUES ('${venueA}','${orgA}','A','a'),('${venueB}','${orgA}','B','b'),('${venueC}','${orgB}','C','c');
    INSERT INTO public.roles(id,key,scope,label) VALUES ('${role}','security-test','venue','Security');
    INSERT INTO public.permissions(key,category) VALUES ('incidents.view','venue'),('incidents.manage','venue'),('floor.read','venue'),('floor.write','venue');
    INSERT INTO public.role_permissions SELECT '${role}',id FROM public.permissions WHERE key IN ('incidents.view','incidents.manage','floor.read','floor.write');
    INSERT INTO public.venue_memberships(organization_id,venue_id,user_id,role_id) VALUES ('${orgA}','${venueA}','${userA}','${role}'),('${orgB}','${venueC}','${userB}','${role}');
    INSERT INTO public.incidents(id,organization_id,venue_id,reported_by,category,severity,description) VALUES
      ('${incidentA}','${orgA}','${venueA}','${userA}','test','low','A'),
      ('${incidentB}','${orgA}','${venueB}','${userA}','test','low','B'),
      ('${incidentC}','${orgB}','${venueC}','${userB}','test','low','C');
  `);
  async function securitySuite(label) {
    await db.exec('RESET ROLE');
    await check(`SELECT count(*)::int FROM pg_tables t JOIN pg_class c ON c.relname=t.tablename JOIN pg_namespace n ON n.oid=c.relnamespace AND n.nspname=t.schemaname WHERE t.schemaname='public' AND NOT c.relrowsecurity`,0, 'all public tables require RLS');
    await check(`SELECT count(*)::int FROM information_schema.role_table_grants WHERE table_schema='public' AND grantee IN ('PUBLIC','anon') AND privilege_type IN ('UPDATE','DELETE','TRUNCATE')`,0,'no public destructive grants');
    await check(`SELECT has_column_privilege('authenticated','public.profiles','is_platform_owner','UPDATE')`,false,'cannot self-promote via profile');
    await db.exec(`SET ROLE anon; SELECT set_config('request.jwt.claim.sub','',false);`);
    await denied('SELECT * FROM public.incidents','anonymous incidents read denied');
    await denied(`INSERT INTO public.incidents(organization_id,venue_id,reported_by,category,severity,description) VALUES ('${orgA}','${venueA}','${userA}','test','low','anon')`,'anonymous write denied');
    await as(userA);
    await check('SELECT count(*)::int FROM public.profiles',1,'profile reads do not recurse or disclose other users');
    await check('SELECT count(*)::int FROM public.incidents',1,'only own venue is visible');
    await db.exec(`INSERT INTO public.floor_plan_objects(venue_slug,element_id) VALUES ('a','element-${label}')`);
    await check(`SELECT count(*)::int FROM public.floor_plan_objects WHERE element_id='element-${label}'`,1,'floor editor can persist authorized objects');
    await denied(`INSERT INTO public.floor_plan_objects(venue_slug,element_id) VALUES ('b','forbidden-${label}')`,'floor editor cannot write sibling venue objects');
    await denied(`SELECT public.promote_next_song('${venueB}','${orgA}',NULL)`,'show RPC cannot target a sibling venue');
    await check(`WITH updated AS (UPDATE public.incidents SET status='closed' WHERE id='${incidentB}' RETURNING id) SELECT count(*)::int FROM updated`,0,'same-org sibling venue update denied');
    await check(`WITH updated AS (UPDATE public.incidents SET status='closed' WHERE id='${incidentC}' RETURNING id) SELECT count(*)::int FROM updated`,0,'cross-org update denied');
    await check(`WITH deleted AS (DELETE FROM public.incidents WHERE id='${incidentB}' RETURNING id) SELECT count(*)::int FROM deleted`,0,'sibling venue deletion denied');
    await check(`WITH updated AS (UPDATE public.incidents SET status='under_review' WHERE id='${incidentA}' RETURNING id) SELECT count(*)::int FROM updated`,1,'authorized update works');
    await denied(`UPDATE public.incidents SET venue_id='${venueB}' WHERE id='${incidentA}'`,'WITH CHECK prevents relocation');
    await denied(`UPDATE public.profiles SET is_platform_owner=true WHERE id='${userA}'`,'self privilege escalation denied');
    await denied(`INSERT INTO public.incidents(organization_id,venue_id,reported_by,category,severity,description) VALUES ('${orgA}','${venueB}','${userA}','test','low','cross-venue')`,'cross-venue insert denied');
    await denied(`INSERT INTO public.incidents(organization_id,venue_id,reported_by,category,severity,description) VALUES ('${orgB}','${venueA}','${userA}','test','low','mismatched-org')`,'organization/venue mismatch denied');
    await check(`SELECT public.is_platform_owner() IS TRUE`,false,'ordinary user is not owner');
    await db.exec('RESET ROLE');
    await db.exec(`DELETE FROM public.role_permissions WHERE role_id='${role}' AND permission_id=(SELECT id FROM public.permissions WHERE key='incidents.manage')`);
    await as(userA);
    await check(`WITH updated AS (UPDATE public.incidents SET status='closed' WHERE id='${incidentA}' RETURNING id) SELECT count(*)::int FROM updated`,0,'read permission does not authorize mutation');
    await denied(`INSERT INTO public.incidents(organization_id,venue_id,reported_by,category,severity,description) VALUES ('${orgA}','${venueA}','${userA}','test','low','read-only')`,'read permission does not authorize insertion');
    await db.exec(`RESET ROLE; INSERT INTO public.role_permissions SELECT '${role}',id FROM public.permissions WHERE key='incidents.manage'`);
    await db.exec(`UPDATE public.venue_memberships SET status='suspended' WHERE user_id='${userA}'`);
    await as(userA); await check('SELECT count(*)::int FROM public.incidents',0,'suspended membership is denied');
    await db.exec(`RESET ROLE; UPDATE public.venue_memberships SET status='active' WHERE user_id='${userA}'`);
    console.log(`${label}: security checks passed`);
  }
  // SQL functions in select must use SELECT, kept explicit for portability.
  await securitySuite('fresh database');
  await db.exec(`
    CREATE OR REPLACE FUNCTION public.is_platform_owner() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT true $$;
    DO $$ DECLARE r record; BEGIN FOR r IN SELECT tablename FROM pg_tables WHERE schemaname='public' LOOP
      EXECUTE format('ALTER TABLE public.%I DISABLE ROW LEVEL SECURITY',r.tablename);
      EXECUTE format('CREATE POLICY legacy_allow_all ON public.%I FOR ALL USING (true) WITH CHECK (true)',r.tablename);
    END LOOP; END $$;
    GRANT ALL ON ALL TABLES IN SCHEMA public TO PUBLIC,anon,authenticated;
  `);
  await db.exec(await readFile(`supabase/migrations/${recovery}`, 'utf8'));
  await securitySuite('legacy unsafe policy recovery');
  await db.exec(await readFile(`supabase/migrations/${recovery}`, 'utf8'));
  checks++; console.log(`PASS: ${checks} migration and security checks, including idempotent recovery.`);
} finally { await db.close(); }
