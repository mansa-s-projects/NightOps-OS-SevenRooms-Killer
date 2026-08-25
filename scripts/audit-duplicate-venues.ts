#!/usr/bin/env node

/**
 * Audit duplicate ORA venues
 * Find all foreign key references and production data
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

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

interface VenueRef {
  table: string;
  count: number;
  sample?: string;
}

async function main() {
  console.log("🔍 Auditing Duplicate ORA Venues\n");

  // 1. Find both ORA venues
  console.log("📍 Finding ORA venue records...\n");
  const { data: oraVenues } = await supabase
    .from("venues")
    .select("id, slug, name, organization_id, created_at")
    .eq("slug", "ora");

  if (!oraVenues || oraVenues.length === 0) {
    console.error("❌ No ORA venues found");
    process.exit(1);
  }

  if (oraVenues.length !== 2) {
    console.warn(`⚠️  Expected 2 ORA venues, found ${oraVenues.length}`);
  }

  const venues = oraVenues.sort(
    (a, b) =>
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  );

  const canonical = venues[venues.length - 1]; // Most recent is canonical
  const legacy = venues[0]; // Oldest is legacy

  console.log("📊 VENUES:");
  console.log(`\nCanonical ORA:`);
  console.log(`  ID: ${canonical.id}`);
  console.log(`  Org: ${canonical.organization_id}`);
  console.log(`  Created: ${canonical.created_at}`);

  console.log(`\nLegacy ORA (DUPLICATE):`);
  console.log(`  ID: ${legacy.id}`);
  console.log(`  Org: ${legacy.organization_id}`);
  console.log(`  Created: ${legacy.created_at}`);

  // 2. Get organization info
  const { data: orgs } = await supabase
    .from("organizations")
    .select("id, slug, name");

  const canonicalOrg = orgs?.find((o) => o.id === canonical.organization_id);
  const legacyOrg = orgs?.find((o) => o.id === legacy.organization_id);

  console.log(`\nCanonical Org: ${canonicalOrg?.slug} (${canonicalOrg?.name})`);
  console.log(`Legacy Org: ${legacyOrg?.slug} (${legacyOrg?.name})`);

  // 3. Audit all tables with venue_id
  console.log("\n" + "=".repeat(70));
  console.log("🔗 FOREIGN KEY REFERENCES\n");

  const tablesToCheck = [
    "reservations",
    "floor_tables",
    "venue_memberships",
    "staff_venue_assignments",
    "booking_calendars",
    "venue_branding",
    "service_periods",
    "table_combinations",
    "reservation_table_assignments",
    "incidents",
    "shifts",
    "floor_zones",
    "tables",
    "venue_settings",
    "guest_lists",
    "promoter_assignments",
  ];

  const results: { canonical: Record<string, number>; legacy: Record<string, number> } = {
    canonical: {},
    legacy: {},
  };

  for (const table of tablesToCheck) {
    // Check canonical
    const { count: canonicalCount, error: canonicalError } = await supabase
      .from(table)
      .select("*", { count: "exact", head: true })
      .eq("venue_id", canonical.id);

    if (!canonicalError && canonicalCount !== null) {
      results.canonical[table] = canonicalCount;
    }

    // Check legacy
    const { count: legacyCount, error: legacyError } = await supabase
      .from(table)
      .select("*", { count: "exact", head: true })
      .eq("venue_id", legacy.id);

    if (!legacyError && legacyCount !== null) {
      results.legacy[table] = legacyCount;
    }
  }

  // 4. Report findings
  console.log("📋 CANONICAL ORA RECORDS:");
  let canonicalTotal = 0;
  Object.entries(results.canonical).forEach(([table, count]) => {
    if (count > 0) {
      console.log(`  ✓ ${table}: ${count}`);
      canonicalTotal += count as number;
    }
  });
  console.log(`\nTotal: ${canonicalTotal} records`);

  console.log("\n📋 LEGACY ORA RECORDS:");
  let legacyTotal = 0;
  Object.entries(results.legacy).forEach(([table, count]) => {
    if (count > 0) {
      console.log(`  ⚠️  ${table}: ${count}`);
      legacyTotal += count as number;
    }
  });
  console.log(`\nTotal: ${legacyTotal} records`);

  // 5. Detailed audit of legacy records
  if (legacyTotal > 0) {
    console.log("\n" + "=".repeat(70));
    console.log("🔎 DETAILED AUDIT OF LEGACY RECORDS\n");

    for (const [table, count] of Object.entries(results.legacy)) {
      if (count > 0) {
        console.log(`\n${table}: ${count} records`);

        const { data: records } = await supabase
          .from(table)
          .select("*")
          .eq("venue_id", legacy.id)
          .limit(5);

        if (records && records.length > 0) {
          console.log("  Sample records:");
          records.forEach((record, idx) => {
            console.log(`    ${idx + 1}. ${JSON.stringify(record).substring(0, 80)}...`);
          });
        }
      }
    }
  }

  // 6. Summary and recommendations
  console.log("\n" + "=".repeat(70));
  console.log("📊 SUMMARY & RECOMMENDATIONS\n");

  console.log(`Canonical ORA: ${canonicalTotal} production records`);
  console.log(`Legacy ORA: ${legacyTotal} records to migrate/delete`);

  if (legacyTotal === 0) {
    console.log("\n✅ SAFE TO DELETE:");
    console.log(`   DELETE FROM venues WHERE id = '${legacy.id}'`);
  } else {
    console.log("\n⚠️  MIGRATION NEEDED:");
    console.log(
      `   Migrate ${legacyTotal} records from legacy to canonical ORA`
    );
    console.log(`   For each table, run:`);
    console.log(
      `   UPDATE table_name SET venue_id = '${canonical.id}' WHERE venue_id = '${legacy.id}'`
    );
  }

  console.log("\n📝 NEXT STEPS:");
  console.log("1. Review detailed audit above");
  console.log("2. Decide which records to migrate");
  console.log("3. If no migration needed, delete legacy");
  console.log("4. Add unique constraint to prevent duplicates");

  // 7. Show constraint SQL
  console.log("\n" + "=".repeat(70));
  console.log("🔐 ADD UNIQUE CONSTRAINT\n");

  console.log("To prevent duplicate venue slugs:");
  console.log(
    `
ALTER TABLE venues
ADD CONSTRAINT unique_venue_slug_per_org
UNIQUE (slug, organization_id);
  `.trim()
  );

  console.log("\nOr globally unique:");
  console.log(
    `
ALTER TABLE venues
ADD CONSTRAINT unique_venue_slug_global
UNIQUE (slug);
  `.trim()
  );
}

main().catch(console.error);
