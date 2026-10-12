/**
 * QA inspection script — reads live Supabase schema/data without mutating anything.
 * Run: npx tsx scripts/_qa-inspect-core.ts
 */
import { createClient } from "@supabase/supabase-js";
import fs from "fs";

// Load .env.local manually
if (fs.existsSync(".env.local")) {
  const envLocal = fs.readFileSync(".env.local", "utf8");
  for (const line of envLocal.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const parts = trimmed.split("=");
    if (parts.length >= 2) {
      const key = parts[0].trim();
      const val = parts.slice(1).join("=").trim().replace(/^['"]|['"]$/g, "");
      process.env[key] = val;
    }
  }
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const sb = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });

const TABLES = [
  "profiles",
  "staff",
  "staff_profiles",
  "departments",
  "roles",
  "staff_roles",
  "staff_departments",
  "staff_venue_assignments",
  "venue_memberships",
  "organization_memberships",
  "memberships",
  "incidents",
  "floor_plan_zones",
  "floor_plan_objects",
  "floor_plans",
  "song_requests",
  "shows",
  "show_requests",
  "display_commands",
  "display_targets",
  "reservations",
  "venues",
  "organizations",
];

async function tryTable(name: string) {
  const { data, error } = await sb.from(name).select("*").limit(3);
  if (error) {
    console.log(`TABLE ${name}: MISSING/ERR → ${error.message}`);
    return;
  }
  const keys = data.length > 0 ? Object.keys(data[0]).join(", ") : "(empty)";
  console.log(`TABLE ${name}: OK (${data.length ? "rows>0" : "empty"}) cols=[${keys}]`);
}

async function main() {
  console.log("=== LIVE SUPABASE INSPECTION ===");
  console.log(`URL: ${url}`);

  const { data: { users }, error: authErr } = await sb.auth.admin.listUsers();
  if (authErr) console.log(`AUTH USERS: ERR ${authErr.message}`);
  else {
    console.log(`AUTH USERS: ${users.length}`);
    for (const u of users) {
      const meta = u.user_metadata || {};
      console.log(`  ${u.email} → ${u.id} | name=${meta.full_name ?? meta.name ?? "?"}`);
    }
  }

  for (const t of TABLES) await tryTable(t);

  // Venues with org
  const { data: venues } = await sb.from("venues").select("id, name, slug, organization_id");
  console.log("\nVENUES:");
  for (const v of venues || []) console.log(`  ${v.slug} → id=${v.id} org=${v.organization_id}`);

  // memberships for w_elsoud
  const target = users?.find((u: any) => u.email === "w_elsoud@yahoo.com");
  if (target) {
    console.log(`\n=== w_elsoud@yahoo.com → ${target.id} ===`);
    for (const t of ["memberships", "organization_memberships", "venue_memberships", "staff_profiles"]) {
      const { data: rows, error } = await sb.from(t).select("*").eq("user_id", target.id);
      console.log(`${t}:`, error ? `ERR ${error.message}` : (rows?.length ? JSON.stringify(rows) : "(no rows)"));
    }
    const { data: prof } = await sb.from("profiles").select("*").eq("id", target.id);
    console.log(`profiles:`, JSON.stringify(prof));
  } else {
    console.log("\nw_elsoud@yahoo.com NOT FOUND in auth users");
  }

  // Sample data for key tables
  console.log("\n=== SAMPLE DATA ===");
  const { data: depts } = await sb.from("departments").select("*").limit(10);
  console.log(`departments:`, JSON.stringify(depts));
  const { data: roles } = await sb.from("roles").select("*").limit(20);
  console.log(`roles:`, JSON.stringify(roles));
  const { data: profiles } = await sb.from("profiles").select("*");
  console.log(`profiles rows:`, JSON.stringify(profiles));
  const { data: sp } = await sb.from("staff_profiles").select("*").limit(10);
  console.log(`staff_profiles sample:`, JSON.stringify(sp));
  const { data: vm } = await sb.from("venue_memberships").select(`*, venues(name, slug), roles(key, label)`);
  console.log(`venue_memberships:`, JSON.stringify(vm));
  const { data: om } = await sb.from("organization_memberships").select(`*, organizations(name, slug), roles(key, label)`);
  console.log(`organization_memberships:`, JSON.stringify(om));

  // incidents columns explicit
  const { data: incSample, error: incErr } = await sb.from("incidents").select("*").limit(1);
  if (incErr) console.log(`\nincidents sample: ERR ${incErr.message}`);
  else console.log(`\nincidents sample cols: ${incSample.length ? Object.keys(incSample[0]).join(", ") : "(empty)"}`);

  // staff sample
  const { data: staffSample, error: staffErr } = await sb.from("staff").select("*").limit(5);
  if (staffErr) console.log(`\nstaff sample: ERR ${staffErr.message}`);
  else {
    console.log(`\nstaff sample (${(await sb.from("staff").select("id", { count: "exact", head: true })).count ?? "?"} total):`);
    for (const s of staffSample || []) console.log(`  ${s.id} | ${s.full_name} | ${s.email} | org=${s.organization_id} | status=${s.status}`);
  }

  // staff_profiles count
  const { count: spCount } = await sb.from("staff_profiles").select("id", { count: "exact", head: true });
  console.log(`\nstaff_profiles total rows: ${spCount ?? "?"}`);

  const { count: incCount } = await sb.from("incidents").select("id", { count: "exact", head: true });
  console.log(`incidents total rows: ${incCount ?? "?"}`);

  await sb.auth.signOut();
}

main().catch((e) => {
  console.error("Fatal:", e);
  process.exit(1);
});