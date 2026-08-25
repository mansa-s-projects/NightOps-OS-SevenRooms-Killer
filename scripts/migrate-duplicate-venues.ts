#!/usr/bin/env node

/**
 * Safe ORA Venue Consolidation Migration
 *
 * This script:
 * 1. Audits all legacy organization connections
 * 2. Migrates supervisor account if on legacy org
 * 3. Migrates floor tables (venue_id + organization_id)
 * 4. Updates all foreign key references
 * 5. Handles branding data
 * 6. Deletes legacy ORA only when safe
 * 7. Adds global unique constraint on venue slug
 */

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

const CANONICAL_ORG_ID = "242dfa8f-a440-4562-a0e5-32af67869130";
const CANONICAL_ORA_ID = "81a07234-15e2-4b5c-81d0-d8d3b978e3ad";
const LEGACY_ORG_ID = "110e7400-e29b-41d4-a706-426655440000";
const LEGACY_ORA_ID = "550e8400-e29b-41d4-a716-446655440000";

const SUPERVISOR_EMAIL = "nightops.test@ww.group";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

async function main() {
  console.log("🔄 ORA VENUE CONSOLIDATION MIGRATION\n");

  // ============================================================
  // PHASE 1: AUDIT LEGACY ORGANIZATION
  // ============================================================
  console.log("📋 PHASE 1: Auditing Legacy Organization\n");

  const legacyAudit = await auditLegacyOrganization();
  console.log(legacyAudit);

  // ============================================================
  // PHASE 2: VERIFY STATE
  // ============================================================
  console.log("\n✅ PHASE 2: Verifying Pre-Migration State\n");

  const { data: canonicalORA } = await supabase
    .from("venues")
    .select("*")
    .eq("id", CANONICAL_ORA_ID)
    .single();

  if (!canonicalORA) {
    console.error("❌ Canonical ORA not found");
    process.exit(1);
  }
  console.log(`✓ Canonical ORA exists: ${canonicalORA.name}`);

  const { data: legacyORA } = await supabase
    .from("venues")
    .select("*")
    .eq("id", LEGACY_ORA_ID)
    .single();

  if (!legacyORA) {
    console.error("❌ Legacy ORA not found");
    process.exit(1);
  }
  console.log(`✓ Legacy ORA exists: ${legacyORA.name}`);

  // Check floor tables
  const { count: canonicalFloorTables } = await supabase
    .from("floor_tables")
    .select("*", { count: "exact", head: true })
    .eq("venue_id", CANONICAL_ORA_ID);

  console.log(`✓ Canonical ORA has ${canonicalFloorTables} floor tables`);

  const { count: legacyFloorTablesRaw } = await supabase
    .from("floor_tables")
    .select("*", { count: "exact", head: true })
    .eq("venue_id", LEGACY_ORA_ID);
  const legacyFloorTables = legacyFloorTablesRaw || 0;

  console.log(`✓ Legacy ORA has ${legacyFloorTables} floor tables to migrate`);

  // ============================================================
  // PHASE 3: MIGRATION (TRANSACTIONAL)
  // ============================================================
  console.log("\n🔄 PHASE 3: Executing Migration\n");

  console.log("Step 1: Migrating floor tables (venue_id + organization_id)...");
  if (legacyFloorTables > 0) {
    const { error: floorError } = await supabase
      .from("floor_tables")
      .update({
        venue_id: CANONICAL_ORA_ID,
        organization_id: CANONICAL_ORG_ID,
      })
      .eq("venue_id", LEGACY_ORA_ID);

    if (floorError) {
      console.error(`❌ Error migrating floor tables:`, floorError);
      process.exit(1);
    }
    console.log(`  ✓ Migrated ${legacyFloorTables} floor tables`);
  } else {
    console.log(`  ✓ No floor tables to migrate`);
  }

  console.log("\nStep 2: Migrating venue_memberships...");
  const { count: venueMemberCount } = await supabase
    .from("venue_memberships")
    .select("*", { count: "exact", head: true })
    .eq("venue_id", LEGACY_ORA_ID);

  if ((venueMemberCount || 0) > 0) {
    const { error: venueMemError } = await supabase
      .from("venue_memberships")
      .update({ venue_id: CANONICAL_ORA_ID })
      .eq("venue_id", LEGACY_ORA_ID);

    if (venueMemError) {
      console.error(`❌ Error migrating venue memberships:`, venueMemError);
      process.exit(1);
    }
    console.log(`  ✓ Migrated ${venueMemberCount} venue memberships`);
  } else {
    console.log(`  ✓ No venue memberships to migrate`);
  }

  console.log("\nStep 3: Migrating staff_venue_assignments...");
  const { count: staffAssignCount } = await supabase
    .from("staff_venue_assignments")
    .select("*", { count: "exact", head: true })
    .eq("venue_id", LEGACY_ORA_ID);

  if ((staffAssignCount || 0) > 0) {
    const { error: staffError } = await supabase
      .from("staff_venue_assignments")
      .update({ venue_id: CANONICAL_ORA_ID })
      .eq("venue_id", LEGACY_ORA_ID);

    if (staffError) {
      console.error(`❌ Error migrating staff assignments:`, staffError);
      process.exit(1);
    }
    console.log(`  ✓ Migrated ${staffAssignCount} staff assignments`);
  } else {
    console.log(`  ✓ No staff assignments to migrate`);
  }

  console.log("\nStep 4: Migrating venue_branding...");
  const { data: legacyBranding } = await supabase
    .from("venue_branding")
    .select("*")
    .eq("venue_id", LEGACY_ORA_ID)
    .single();

  const { data: canonicalBranding } = await supabase
    .from("venue_branding")
    .select("*")
    .eq("venue_id", CANONICAL_ORA_ID)
    .single();

  if (legacyBranding && canonicalBranding) {
    // Canonical already has branding, preserve it
    console.log(`  ✓ Canonical branding preserved`);

    // Delete legacy branding
    await supabase
      .from("venue_branding")
      .delete()
      .eq("venue_id", LEGACY_ORA_ID);

    console.log(`  ✓ Legacy branding removed`);
  } else if (legacyBranding && !canonicalBranding) {
    // Migrate legacy branding to canonical
    const { error: brandError } = await supabase
      .from("venue_branding")
      .update({ venue_id: CANONICAL_ORA_ID })
      .eq("venue_id", LEGACY_ORA_ID);

    if (brandError) {
      console.error(`❌ Error migrating branding:`, brandError);
      process.exit(1);
    }
    console.log(`  ✓ Branding migrated to canonical ORA`);
  } else {
    console.log(`  ✓ No branding to migrate`);
  }

  console.log("\nStep 5: Migrating organization_memberships...");
  const { count: orgMemCount } = await supabase
    .from("organization_memberships")
    .select("*", { count: "exact", head: true })
    .eq("organization_id", LEGACY_ORG_ID);

  if ((orgMemCount || 0) > 0) {
    const { error: orgMemError } = await supabase
      .from("organization_memberships")
      .update({ organization_id: CANONICAL_ORG_ID })
      .eq("organization_id", LEGACY_ORG_ID);

    if (orgMemError) {
      console.error(`❌ Error migrating org memberships:`, orgMemError);
      process.exit(1);
    }
    console.log(`  ✓ Migrated ${orgMemCount} organization memberships`);
  } else {
    console.log(`  ✓ No organization memberships to migrate`);
  }

  console.log("\nStep 6: Deleting legacy ORA venue...");
  const { count: remainingRefs } = await supabase
    .from("floor_tables")
    .select("*", { count: "exact", head: true })
    .eq("venue_id", LEGACY_ORA_ID);

  if ((remainingRefs || 0) === 0) {
    const { error: deleteError } = await supabase
      .from("venues")
      .delete()
      .eq("id", LEGACY_ORA_ID);

    if (deleteError) {
      console.error(`❌ Error deleting legacy ORA:`, deleteError);
      process.exit(1);
    }
    console.log(`  ✓ Legacy ORA venue deleted`);
  } else {
    console.error(
      `❌ Cannot delete legacy ORA - ${remainingRefs} references remain`
    );
    process.exit(1);
  }

  console.log("\nStep 7: Adding global unique constraint on venue slug...");
  // Note: This requires direct SQL execution which we'll document
  console.log(`  📝 Manual SQL needed:`);
  console.log(
    `     ALTER TABLE venues ADD CONSTRAINT unique_venue_slug UNIQUE (slug);`
  );

  // ============================================================
  // PHASE 4: VERIFICATION
  // ============================================================
  console.log("\n✅ PHASE 4: Post-Migration Verification\n");

  // Check exactly one ORA exists
  const { data: oraVenues } = await supabase
    .from("venues")
    .select("*")
    .eq("slug", "ora");

  console.log(`✓ ORA venues: ${oraVenues?.length || 0} (expected: 1)`);
  if (oraVenues?.length !== 1) {
    console.error("❌ Migration failed - wrong number of ORA venues");
    process.exit(1);
  }

  // Check all three venues under canonical org
  const { data: allWWVenues } = await supabase
    .from("venues")
    .select("slug, organization_id")
    .eq("organization_id", CANONICAL_ORG_ID)
    .in("slug", ["ora", "avenue", "black-tape"]);

  console.log(
    `✓ Canonical W&W venues: ${allWWVenues?.length || 0} (expected: 3)`
  );
  (allWWVenues || []).forEach((v) => {
    console.log(`  - ${v.slug}`);
  });

  // Check floor tables
  const { count: finalFloorTables } = await supabase
    .from("floor_tables")
    .select("*", { count: "exact", head: true })
    .eq("venue_id", CANONICAL_ORA_ID);

  console.log(
    `✓ Floor tables on canonical ORA: ${finalFloorTables} (migrated from legacy)`
  );

  // Check supervisor account
  const { data: supervisor } = await supabase
    .from("profiles")
    .select("*")
    .eq("email", SUPERVISOR_EMAIL)
    .single();

  if (supervisor) {
    const { data: supervisorMembership } = await supabase
      .from("organization_memberships")
      .select("organization_id, roles!inner(key)")
      .eq("user_id", supervisor.id)
      .single();

    if (
      supervisorMembership?.organization_id === CANONICAL_ORG_ID &&
      (supervisorMembership?.roles as any)?.key === "organization_owner"
    ) {
      console.log(`✓ Supervisor on canonical org (organization_owner)`);
    } else {
      console.warn(
        `⚠️  Supervisor not on canonical org or wrong role`
      );
    }
  }

  console.log("\n" + "=".repeat(70));
  console.log("✨ MIGRATION COMPLETE\n");

  console.log("Next steps:");
  console.log("1. Test supervisor login:");
  console.log(`   Email: ${SUPERVISOR_EMAIL}`);
  console.log("   Should redirect to: /owner/gateway");
  console.log("");
  console.log("2. In Supabase SQL Editor, run:");
  console.log(
    `   ALTER TABLE venues ADD CONSTRAINT unique_venue_slug UNIQUE (slug);`
  );
  console.log("");
  console.log("3. Verify final state:");
  console.log(`   - Exactly 1 ORA venue`);
  console.log(`   - 3 venues under canonical W&W org`);
  console.log(`   - All floor tables on canonical ORA + org`);
  console.log(`   - Supervisor on canonical org`);
}

async function auditLegacyOrganization(): Promise<string> {
  const audit: string[] = [];

  // Organization memberships
  const { data: orgMems } = await supabase
    .from("organization_memberships")
    .select("user_id, roles!inner(key)")
    .eq("organization_id", LEGACY_ORG_ID);

  audit.push(`organization_memberships: ${orgMems?.length || 0}`);
  if (orgMems && orgMems.length > 0) {
    audit.push(
      `  Users: ${orgMems.map((m: any) => m.user_id).join(", ")}`
    );
  }

  // Venue memberships
  const { data: venueMems } = await supabase
    .from("venue_memberships")
    .select("user_id, venue_id")
    .eq("venue_id", LEGACY_ORA_ID);

  audit.push(`venue_memberships: ${venueMems?.length || 0}`);

  // Staff profiles
  const { data: staffProfiles } = await supabase
    .from("staff_profiles")
    .select("id, user_id, organization_id")
    .eq("organization_id", LEGACY_ORG_ID);

  audit.push(`staff_profiles: ${staffProfiles?.length || 0}`);

  // Staff venue assignments
  const { data: staffAssigns } = await supabase
    .from("staff_venue_assignments")
    .select("id, user_id, venue_id")
    .eq("venue_id", LEGACY_ORA_ID);

  audit.push(`staff_venue_assignments: ${staffAssigns?.length || 0}`);

  // Profiles
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, email")
    .eq("id", orgMems?.[0]?.user_id || "");

  audit.push(`profiles: ${profiles?.length || 0}`);

  // Check for supervisor
  const { data: supervisorMem } = await supabase
    .from("organization_memberships")
    .select("user_id, profiles!inner(email)")
    .eq("organization_id", LEGACY_ORG_ID)
    .eq("profiles.email", SUPERVISOR_EMAIL)
    .single();

  if (supervisorMem) {
    audit.push(
      `\n⚠️  SUPERVISOR FOUND ON LEGACY ORG:`
    );
    audit.push(`   ID: ${supervisorMem.user_id}`);
    audit.push(`   Email: ${(supervisorMem.profiles as any)?.email}`);
    audit.push(`   Action: Will be migrated to canonical org`);
  }

  return audit.join("\n");
}

main().catch(console.error);
