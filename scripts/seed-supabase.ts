#!/usr/bin/env node

/**
 * Run supabase/seed.sql directly
 * This loads all roles, permissions, and sets up proper schema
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

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error("❌ Missing Supabase credentials");
  process.exit(1);
}

async function main() {
  console.log("🌱 Seeding Supabase from supabase/seed.sql\n");

  const supabase = createClient(supabaseUrl!, serviceRoleKey!, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // Read seed.sql
  const seedPath = resolve("supabase/seed.sql");
  const seedContent = readFileSync(seedPath, "utf-8");

  // Split by statements (very basic - real implementation would be more robust)
  const statements = seedContent
    .split(";")
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && !s.startsWith("--"));

  console.log(`📄 Found ${statements.length} SQL statements\n`);

  let executed = 0;
  for (const statement of statements) {
    try {
      // Use the RPC method to execute raw SQL
      const { error } = await (supabase as any).rpc("exec_sql", {
        sql: statement,
      });

      if (error) {
        // If exec_sql doesn't exist, try a different approach
        console.log(`⏭️  Skipping (no exec_sql RPC)`);
        break;
      }

      executed++;
      if (executed % 10 === 0) {
        console.log(`  ✓ Executed ${executed} statements...`);
      }
    } catch (err) {
      // Expected - Supabase doesn't have a general SQL executor via client
      break;
    }
  }

  console.log("\n⚠️  Cannot execute raw SQL via Supabase client.");
  console.log("\n📌 To run seed.sql, use one of these methods:\n");

  console.log("Option 1: Use Supabase CLI (recommended)");
  console.log("  npm install -g supabase");
  console.log("  supabase db push");
  console.log("  supabase db reset\n");

  console.log("Option 2: Paste into Supabase Dashboard");
  console.log("  1. Go to Supabase Dashboard");
  console.log("  2. SQL Editor");
  console.log("  3. Paste contents of supabase/seed.sql");
  console.log("  4. Click Run\n");

  console.log("Option 3: Use psql directly");
  console.log("  psql -U postgres -h localhost -d postgres < supabase/seed.sql\n");

  console.log("This will create:");
  console.log("  ✓ All roles (organization_owner, group_executive, general_manager, etc.)");
  console.log("  ✓ All permissions");
  console.log("  ✓ Role-permission mappings");
  console.log("  ✓ Profile records for test users");
}

main().catch(console.error);
