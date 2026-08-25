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
  console.log("Testing attendance query...");
  const { data, error } = await supabase
    .from("attendance")
    .select(`
      id,
      shift_id,
      checked_in_at,
      checked_out_at,
      method,
      late_minutes,
      evidence,
      shift:shift_id (
        id,
        staff_id,
        starts_at,
        ends_at,
        section,
        status,
        staff_profiles:staff_id (
          id,
          employee_code,
          profile:profile_id (full_name, phone)
        )
      )
    `)
    .order("checked_in_at", { ascending: false });

  if (error) {
    console.error("❌ Attendance query failed:", error);
  } else {
    console.log("✓ Attendance query succeeded! Row count:", data.length);
  }
}

main().catch(console.error);
