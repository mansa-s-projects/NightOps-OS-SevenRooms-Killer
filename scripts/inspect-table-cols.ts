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
  const tables = ["promoters", "attendance", "tasks", "staff_tasks", "payroll_inputs", "approval_requests"];
  for (const t of tables) {
    const { data, error } = await supabase.from(t).select("*").limit(1);
    console.log(`\n📋 Table "${t}":`);
    if (error) {
      console.log(`  Error: ${error.message}`);
    } else {
      console.log(`  Columns:`, data && data.length > 0 ? Object.keys(data[0]) : "(empty table or no rows)");
    }
  }
}

main().catch(console.error);
