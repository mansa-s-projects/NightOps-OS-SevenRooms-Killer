#!/usr/bin/env node

/**
 * Dev Bypass Setup Checker
 *
 * Run this to diagnose why Dev Bypass isn't working:
 * node scripts/check-dev-bypass-setup.mjs
 */

import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "fs";
import { resolve } from "path";

// Load .env.local manually
const envPath = resolve(".env.local");
let envContent = "";
try {
  envContent = readFileSync(envPath, "utf-8");
} catch (e) {
  console.error("Error reading .env.local:", e.message);
}

const env = {};
envContent.split("\n").forEach((line) => {
  const [key, value] = line.split("=");
  if (key && value) {
    env[key.trim()] = value.trim();
  }
});

// Merge with process.env
Object.assign(process.env, env);

const CHECKS = [];

// Check 1: Environment variables
console.log("\n📋 Checking Environment Setup...\n");

const nodeEnv = process.env.NODE_ENV;
const disableAuthGate = process.env.DISABLE_AUTH_GATE;
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

console.log(`✓ NODE_ENV: ${nodeEnv || "NOT SET"}`);
CHECKS.push({
  name: "NODE_ENV=development",
  pass: nodeEnv === "development",
  fix: 'Set NODE_ENV=development in .env.local',
});

console.log(`✓ DISABLE_AUTH_GATE: ${disableAuthGate || "NOT SET"}`);
CHECKS.push({
  name: "DISABLE_AUTH_GATE or NODE_ENV dev",
  pass: nodeEnv === "development" || disableAuthGate === "true",
  fix: 'Set NODE_ENV=development in .env.local',
});

console.log(`✓ NEXT_PUBLIC_SUPABASE_URL: ${supabaseUrl ? "SET" : "NOT SET"}`);
CHECKS.push({
  name: "NEXT_PUBLIC_SUPABASE_URL",
  pass: !!supabaseUrl,
  fix: "Add NEXT_PUBLIC_SUPABASE_URL to .env.local",
});

console.log(`✓ NEXT_PUBLIC_SUPABASE_ANON_KEY: ${anonKey ? "SET" : "NOT SET"}`);
CHECKS.push({
  name: "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  pass: !!anonKey,
  fix: "Add NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local",
});

console.log(`✓ SUPABASE_SERVICE_ROLE_KEY: ${serviceRoleKey ? "SET" : "NOT SET"}`);
CHECKS.push({
  name: "SUPABASE_SERVICE_ROLE_KEY",
  pass: !!serviceRoleKey,
  fix: "Add SUPABASE_SERVICE_ROLE_KEY to .env.local (from Supabase project settings)",
});

// Check 2: Supabase connection
if (supabaseUrl && serviceRoleKey) {
  console.log("\n🔌 Checking Supabase Connection...\n");

  const client = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  try {
    console.log("📡 Testing connection to Supabase...");
    const { count, error } = await client
      .from("organizations")
      .select("*", { count: "exact", head: true });

    if (error) {
      console.error("❌ Connection failed:", error.message);
      CHECKS.push({
        name: "Supabase connection",
        pass: false,
        fix: error.message,
      });
    } else {
      console.log("✓ Connection successful");
      CHECKS.push({
        name: "Supabase connection",
        pass: true,
      });
    }
  } catch (err) {
    console.error("❌ Connection error:", err.message);
    CHECKS.push({
      name: "Supabase connection",
      pass: false,
      fix: err.message,
    });
  }

  // Check 3: Seed data
  console.log("\n🌱 Checking Seed Data...\n");

  try {
    const { data: org, error: orgError } = await client
      .from("organizations")
      .select("id")
      .eq("slug", "w-and-w")
      .single();

    if (orgError || !org) {
      console.error("❌ W&W organization not found");
      CHECKS.push({
        name: "W&W organization exists",
        pass: false,
        fix: 'Run "npm run seed" to create seed data',
      });
    } else {
      console.log(`✓ W&W organization found (ID: ${org.id})`);
      CHECKS.push({
        name: "W&W organization exists",
        pass: true,
      });

      // Check venues
      const { data: venues, error: venuesError } = await client
        .from("venues")
        .select("id, slug")
        .eq("organization_id", org.id);

      if (venuesError || !venues || venues.length === 0) {
        console.error("❌ No venues found");
        CHECKS.push({
          name: "W&W venues exist (3)",
          pass: false,
          fix: 'Run "npm run seed" to create seed data',
        });
      } else {
        console.log(`✓ Found ${venues.length} venues: ${venues.map(v => v.slug).join(", ")}`);
        CHECKS.push({
          name: "W&W venues exist (3)",
          pass: venues.length >= 3,
          fix: venues.length < 3 ? 'Run "npm run seed"' : undefined,
        });
      }

      // Check roles
      const { data: roles, error: rolesError } = await client
        .from("roles")
        .select("id, key")
        .in("key", ["organization_owner", "general_manager"]);

      if (rolesError || !roles || roles.length < 2) {
        console.error("❌ Required roles not found");
        CHECKS.push({
          name: "Required roles exist",
          pass: false,
          fix: 'Run "npm run seed" to create roles',
        });
      } else {
        console.log(`✓ Found required roles: ${roles.map(r => r.key).join(", ")}`);
        CHECKS.push({
          name: "Required roles exist",
          pass: true,
        });
      }
    }
  } catch (err) {
    console.error("❌ Seed data check failed:", err.message);
    CHECKS.push({
      name: "Seed data",
      pass: false,
      fix: err.message,
    });
  }
}

// Summary
console.log("\n" + "=".repeat(60));
console.log("📊 SUMMARY\n");

const passed = CHECKS.filter(c => c.pass).length;
const total = CHECKS.length;
const allPass = passed === total;

CHECKS.forEach(check => {
  const icon = check.pass ? "✅" : "❌";
  console.log(`${icon} ${check.name}`);
  if (!check.pass && check.fix) {
    console.log(`   → ${check.fix}`);
  }
});

console.log(`\nPassed: ${passed}/${total}`);

if (!allPass) {
  console.log("\n🔧 FIXES NEEDED:\n");
  CHECKS.filter(c => !c.pass).forEach(check => {
    if (check.fix) {
      console.log(`• ${check.fix}`);
    }
  });
  console.log("\nAfter making changes, run this script again to verify.");
  process.exit(1);
} else {
  console.log("\n✨ All checks passed! Dev Bypass should work.");
  console.log("\nTo test:");
  console.log("1. npm run dev");
  console.log("2. Go to http://localhost:3000/auth/login");
  console.log("3. Click 'Dev Bypass (Owner)' button");
  console.log("4. You should be logged in as owner");
  process.exit(0);
}
