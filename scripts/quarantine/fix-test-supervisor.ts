import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "fs";
import { resolve } from "path";

// Load .env.local
const envPath = resolve(".env.local");
let envContent = "";
try {
  envContent = readFileSync(envPath, "utf-8");
} catch (e) {
  console.error("❌ Cannot read .env.local");
  process.exit(1);
}

const env: Record<string, string> = {};
envContent.split("\n").forEach((line) => {
  if (!line.trim() || line.startsWith("#")) return;
  const [key, value] = line.split("=");
  if (key && value) {
    env[key.trim()] = value.trim();
  }
});

Object.assign(process.env, env);

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error("Missing Supabase credentials in .env.local");
  console.error("Need: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function main() {
  console.log("🔍 Finding test supervisor account...\n");

  // 1. Find all auth users
  const { data: allUsers, error: usersError } = await supabase.auth.admin.listUsers();

  if (usersError) {
    console.error("Error listing users:", usersError);
    process.exit(1);
  }

  if (!allUsers?.users || allUsers.users.length === 0) {
    console.error("❌ No users found in auth.users");
    console.error("\nYou need to:");
    console.error("1. Create a test supervisor in Supabase");
    console.error("2. Or run: npm run seed:dev");
    process.exit(1);
  }

  console.log(`Found ${allUsers.users.length} auth users:`);
  console.log("");

  // Show all users
  allUsers.users.forEach((user, idx) => {
    console.log(`${idx + 1}. ${user.email} (ID: ${user.id})`);
  });

  // Try to find supervisor
  const supervisor = allUsers.users.find(
    (u) =>
      u.email?.includes("supervisor") ||
      u.email?.includes("admin") ||
      u.email?.includes("test")
  );

  if (!supervisor) {
    console.error(
      "\n❌ No test supervisor found among auth users."
    );
    console.error("\nCreate one in Supabase or use email pattern:");
    console.error("- supervisor@...");
    console.error("- admin@...");
    console.error("- test@...");
    process.exit(1);
  }

  const supervisorId = supervisor.id;
  console.log(`\n✓ Found supervisor: ${supervisor.email}`);
  console.log(`  ID: ${supervisorId}\n`);

  // 2. Check current database records
  console.log("📋 Checking database records...\n");

  // Profiles
  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", supervisorId)
    .single();

  console.log(`profiles: ${profile ? "✓ EXISTS" : "❌ MISSING"}`);
  if (profile) {
    console.log(`  - email: ${profile.email}`);
    console.log(`  - display_name: ${profile.display_name}`);
  }

  // Organization memberships
  const { data: orgMemberships } = await supabase
    .from("organization_memberships")
    .select("*, organizations!inner(slug), roles!inner(key)")
    .eq("user_id", supervisorId);

  console.log(
    `\norganization_memberships: ${orgMemberships?.length || 0} found`
  );
  (orgMemberships || []).forEach((m: any) => {
    console.log(`  - ${m.organizations.slug}: ${m.roles.key} (${m.status})`);
  });

  // Venue memberships
  const { data: venueMemberships } = await supabase
    .from("venue_memberships")
    .select("*, venues!inner(slug), roles!inner(key)")
    .eq("user_id", supervisorId);

  console.log(`\nvenue_memberships: ${venueMemberships?.length || 0} found`);
  (venueMemberships || []).forEach((m: any) => {
    console.log(`  - ${m.venues.slug}: ${m.roles.key} (${m.status})`);
  });

  // Staff profiles
  const { data: staffProfile } = await supabase
    .from("staff_profiles")
    .select("*")
    .eq("user_id", supervisorId)
    .single();

  console.log(`\nstaff_profiles: ${staffProfile ? "✓ EXISTS" : "❌ MISSING"}`);

  // Staff venue assignments
  const { data: staffAssignments } = await supabase
    .from("staff_venue_assignments")
    .select("*, venues!inner(slug)")
    .eq("user_id", supervisorId);

  console.log(
    `\nstaff_venue_assignments: ${staffAssignments?.length || 0} found`
  );
  (staffAssignments || []).forEach((a: any) => {
    console.log(`  - ${a.venues.slug}`);
  });

  // 3. Fix records if needed
  console.log("\n🔧 Fixing records...\n");

  // List all organizations first
  const { data: allOrgs } = await supabase
    .from("organizations")
    .select("id, slug, name");

  console.log(`📍 Found ${allOrgs?.length || 0} organizations:`);
  (allOrgs || []).forEach((o: any) => {
    console.log(`   - ${o.slug}: ${o.name}`);
  });

  // Get W&W org (try both slugs)
  let org = null;

  // Try ww-group first (from seed:dev)
  if (allOrgs) {
    org = allOrgs.find((o: any) => o.slug === "ww-group");
  }

  // Try w-and-w (from supabase/seed.sql)
  if (!org && allOrgs) {
    org = allOrgs.find((o: any) => o.slug === "w-and-w");
  }

  if (!org) {
    console.error("\n❌ Organization not found");
    console.error("   Need: ww-group or w-and-w");
    console.error("   Run: npm run seed:dev");
    process.exit(1);
  }

  // Get venues
  const { data: venues } = await supabase
    .from("venues")
    .select("id, slug")
    .eq("organization_id", org.id);

  const venueIds = (venues || []).map((v) => v.id);
  const venueSlugs = (venues || []).map((v) => v.slug);

  console.log(`Organization: ${org.id}`);
  console.log(`Venues: ${venueSlugs.length > 0 ? venueSlugs.join(", ") : "NONE"}\n`);

  // Ensure profile exists
  const { error: profileError } = await supabase
    .from("profiles")
    .upsert({
      id: supervisorId,
      email: supervisor.email || "",
      display_name: (supervisor.email || "").split("@")[0],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

  if (profileError) {
    console.error("❌ Profile error:", profileError);
  } else {
    console.log("✓ Profile record fixed");
  }

  // Get organization_owner role
  const { data: orgOwnerRole } = await supabase
    .from("roles")
    .select("id")
    .eq("key", "organization_owner")
    .single();

  if (!orgOwnerRole) {
    console.error("❌ organization_owner role not found");
    process.exit(1);
  }

  // Ensure organization membership
  const { error: orgMemberError } = await supabase
    .from("organization_memberships")
    .upsert({
      user_id: supervisorId,
      organization_id: org.id,
      role_id: orgOwnerRole.id,
      status: "active",
      invited_by: supervisorId,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

  if (orgMemberError) {
    console.error("❌ Organization membership error:", orgMemberError);
  } else {
    console.log("✓ Organization membership fixed (organization_owner)");
  }

  // Get general_manager role for venues
  const { data: gmRole } = await supabase
    .from("roles")
    .select("id")
    .eq("key", "general_manager")
    .single();

  if (!gmRole) {
    console.error("❌ general_manager role not found");
    process.exit(1);
  }

  // Ensure venue memberships for all W&W venues
  for (const venueId of venueIds) {
    const { error: venueMemberError } = await supabase
      .from("venue_memberships")
      .upsert({
        user_id: supervisorId,
        venue_id: venueId,
        role_id: gmRole.id,
        status: "active",
        invited_by: supervisorId,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });

    if (venueMemberError) {
      console.error(`❌ Venue membership error for ${venueId}:`, venueMemberError);
    } else {
      const venue = venues?.find((v) => v.id === venueId);
      console.log(`✓ Venue membership fixed (${venue?.slug})`);
    }
  }

  console.log("\n✅ All records fixed!");
  console.log("\nNext steps:");
  console.log("1. npm run dev");
  console.log(`2. Login with: ${supervisor.email}`);
  console.log("3. You should be directed to /owner/gateway");
}

main().catch(console.error);
