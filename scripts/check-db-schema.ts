import { createClient } from "@supabase/supabase-js";
import fs from "fs";

// Load env.local manually without dotenv package
if (fs.existsSync(".env.local")) {
  const envLocal = fs.readFileSync(".env.local", "utf8");
  for (const line of envLocal.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const parts = trimmed.split("=");
    if (parts.length >= 2) {
      const key = parts[0].trim();
      const val = parts.slice(1).join("=").trim().replace(/^['"]|['"]$/g, "");
      process.env[key] = val;
    }
  }
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error("Missing credentials");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false }
});

async function main() {
  console.log("Checking reservations table structure...");
  const { data: rows, error: selectErr } = await supabase.from("reservations").select("*").limit(1);
  if (selectErr) {
    console.error("Select * failed:", selectErr);
  } else {
    console.log("Reservations row keys:", rows.length > 0 ? Object.keys(rows[0]) : "No rows in table");
    if (rows.length > 0) {
      console.log("First row:", rows[0]);
    }
  }

  console.log("\nChecking calendar table structure...");
  const { data: calRows, error: calErr } = await supabase.from("calendar_events").select("*").limit(1);
  if (calErr) {
    console.log("Select * from calendar_events failed, checking calendar instead...");
    const { data: calRows2, error: calErr2 } = await supabase.from("calendar").select("*").limit(1);
    if (calErr2) {
      console.error("Select * from calendar failed:", calErr2);
    } else {
      console.log("Calendar row keys:", calRows2.length > 0 ? Object.keys(calRows2[0]) : "No rows in calendar");
    }
  } else {
    console.log("Calendar_events row keys:", calRows.length > 0 ? Object.keys(calRows[0]) : "No rows in calendar_events");
  }

  console.log("\nChecking shifts/schedules table structure...");
  const { data: shiftRows, error: shiftErr } = await supabase.from("shifts").select("*").limit(1);
  if (shiftErr) {
    console.error("Select * from shifts failed:", shiftErr);
  } else {
    console.log("Shifts row keys:", shiftRows.length > 0 ? Object.keys(shiftRows[0]) : "No rows in shifts");
  }
}

main().catch(console.error);
