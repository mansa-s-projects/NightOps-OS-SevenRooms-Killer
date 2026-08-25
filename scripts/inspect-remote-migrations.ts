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

async function checkTable(tableName: string) {
  try {
    const { data, error } = await supabase.from(tableName).select("*").limit(1);
    if (error) {
      return { exists: !error.message.includes("relation"), error: error.message };
    }
    return { exists: true, error: null, cols: data && data.length > 0 ? Object.keys(data[0]) : [] };
  } catch (err: any) {
    return { exists: false, error: err.message };
  }
}

async function main() {
  console.log("🔍 Inspecting remote database tables...\n");

  const tables = [
    "profiles",
    "organizations",
    "venues",
    "roles",
    "permissions",
    "role_permissions",
    "organization_memberships",
    "venue_memberships",
    "reservations",
    "floor_plan_versions",
    "guest_profiles",
    "attendance",
    "shifts",
    "tasks",
    "checklists",
    "payroll_inputs",
    "uniforms",
    "assets",
    "approvals",
    "approval_requests",
    "incidents",
    "promoters",
    "floor_tables",
    "availability_schedules",
    "availability_rules",
    "events",
    "calendar_bookings",
  ];

  for (const t of tables) {
    const res = await checkTable(t);
    if (res.exists) {
      console.log(`  ✓ Table "${t}" exists. Read status: ${res.error ? "ERR: " + res.error : "SUCCESS"}`);
      if (res.cols && res.cols.length > 0) {
        console.log(`    Columns: ${res.cols.join(", ")}`);
      }
    } else {
      console.log(`  ❌ Table "${t}" DOES NOT exist! Error: ${res.error}`);
    }
  }
}

main().catch(console.error);
