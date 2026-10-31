#!/usr/bin/env node

/**
 * Reset Dev Data
 *
 * Clears dev user records and re-runs seed
 * Use when: dev-bypass shows "Cannot coerce the result to a single JSON object"
 */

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

const env = {};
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
  console.error("❌ Missing Supabase credentials in .env.local");
  console.error("   Need: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const client = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const DEV_USER_ID = "110e7400-e29b-41d4-a706-426655440000";

async function reset() {
  console.log("🔄 Resetting dev data...\n");

  try {
    // 1. Delete dev user's memberships
    console.log("Removing dev user memberships...");
    await client
      .from("organization_memberships")
      .delete()
      .eq("user_id", DEV_USER_ID);

    await client
      .from("venue_memberships")
      .delete()
      .eq("user_id", DEV_USER_ID);

    // 2. Delete dev user's profile
    console.log("Removing dev user profile...");
    await client.from("profiles").delete().eq("id", DEV_USER_ID);

    // 3. Delete dev auth user
    console.log("Removing dev auth user...");
    await client.auth.admin.deleteUser(DEV_USER_ID);

    // 4. Check for duplicate W&W orgs
    console.log("\nChecking organizations...");
    const { data: orgs, error: orgsError } = await client
      .from("organizations")
      .select("id, slug, name");

    if (orgsError) {
      console.error("❌ Cannot read organizations:", orgsError.message);
      process.exit(1);
    }

    console.log(`Found ${orgs?.length || 0} organizations:`);
    (orgs || []).forEach((org) => {
      console.log(`  - ${org.slug}: ${org.name}`);
    });

    // If multiple W&W orgs, delete duplicates
    const wAndWOrgs = (orgs || []).filter((o) => o.slug === "w-and-w");
    if (wAndWOrgs.length > 1) {
      console.log(
        `\n⚠️  Found ${wAndWOrgs.length} "w-and-w" organizations!`
      );
      console.log("Deleting duplicates...");

      // Keep first, delete rest
      for (let i = 1; i < wAndWOrgs.length; i++) {
        console.log(`Deleting duplicate org: ${wAndWOrgs[i].id}`);
        await client.from("organizations").delete().eq("id", wAndWOrgs[i].id);
      }
    }

    // 5. Show seed data status
    console.log("\nChecking seed data status:");
    const { data: ownOrg } = await client
      .from("organizations")
      .select("id")
      .eq("slug", "w-and-w")
      .maybeSingle();

    if (ownOrg) {
      console.log("✓ W&W organization exists");

      const { data: venues } = await client
        .from("venues")
        .select("slug")
        .eq("organization_id", ownOrg.id);

      console.log(
        `✓ Venues: ${(venues || []).map((v) => v.slug).join(", ") || "NONE"}`
      );

      if (!venues || venues.length === 0) {
        console.log(
          "\n⚠️  No venues found. You need to run 'npm run seed' to create them."
        );
      }
    } else {
      console.log("❌ W&W organization not found. Run 'npm run seed'");
    }

    console.log("\n✓ Reset complete!");
    console.log("\nNext steps:");
    console.log("1. npm run seed");
    console.log("2. npm run dev");
    console.log("3. Try Dev Bypass again");
  } catch (err) {
    console.error("❌ Error:", err.message);
    process.exit(1);
  }
}

reset();
