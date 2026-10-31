import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "fs";
import { resolve } from "path";

// Load .env.local
const envPath = resolve(".env.local");
const envContent = readFileSync(envPath, "utf-8");
const env: Record<string, string> = {};
envContent.split("\n").forEach((line) => {
  if (!line.trim() || line.startsWith("#")) return;
  const [key, value] = line.split("=");
  if (key && value) {
    env[key.trim()] = value.trim();
  }
});

Object.assign(process.env, env);

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

async function main() {
  console.log("🔍 Inspecting Database Schema\n");

  // 1. Check profiles table
  console.log("📋 PROFILES TABLE:");
  const { data: profiles, error: profilesError } = await supabase
    .from("profiles")
    .select("*")
    .limit(1);

  if (profilesError) {
    console.log(`  ❌ Error: ${profilesError.message}`);
  } else if (profiles && profiles.length > 0) {
    console.log("  Columns:", Object.keys(profiles[0]).join(", "));
  } else {
    console.log("  Table is empty, checking structure from another source...");
  }

  // 2. Check roles
  console.log("\n🎭 ROLES TABLE:");
  const { data: roles } = await supabase
    .from("roles")
    .select("id, key, scope, label");

  if (roles && roles.length > 0) {
    console.log(`  Found ${roles.length} roles:`);
    (roles as any[]).forEach((r) => {
      console.log(`  - ${r.key} (${r.scope}): ${r.label}`);
    });
  } else {
    console.log("  ❌ No roles found!");
  }

  // 3. Check organizations
  console.log("\n🏢 ORGANIZATIONS TABLE:");
  const { data: orgs } = await supabase
    .from("organizations")
    .select("id, slug, name");

  if (orgs && orgs.length > 0) {
    console.log(`  Found ${orgs.length} organizations:`);
    (orgs as any[]).forEach((o) => {
      console.log(`  - ${o.slug}: ${o.name}`);
    });
  } else {
    console.log("  ❌ No organizations found!");
  }

  // 4. Check venues
  console.log("\n🏨 VENUES TABLE:");
  const { data: venues } = await supabase
    .from("venues")
    .select("id, slug, name, organization_id");

  if (venues && venues.length > 0) {
    console.log(`  Found ${venues.length} venues:`);
    (venues as any[]).forEach((v) => {
      console.log(`  - ${v.slug}: ${v.name} (org: ${v.organization_id})`);
    });
  } else {
    console.log("  ❌ No venues found!");
  }

  // 5. Summary
  console.log("\n" + "=".repeat(60));
  console.log("📊 SUMMARY\n");

  const hasProfiles = profiles !== null;
  const hasRoles = roles && roles.length > 0;
  const hasOrgs = orgs && orgs.length > 0;
  const hasVenues = venues && venues.length > 0;

  console.log(`Profiles table: ${hasProfiles ? "✓" : "❌"}`);
  console.log(`Roles table: ${hasRoles ? "✓" : "❌"} (${roles?.length || 0} roles)`);
  console.log(`Organizations: ${hasOrgs ? "✓" : "❌"} (${orgs?.length || 0} orgs)`);
  console.log(`Venues: ${hasVenues ? "✓" : "❌"} (${venues?.length || 0} venues)`);

  if (!hasRoles) {
    console.log("\n❌ CRITICAL: No roles found! The seed data is incomplete.");
    console.log("   Run: npm run seed:dev");
  }
}

main().catch(console.error);
