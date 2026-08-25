import { createClient } from "@supabase/supabase-js";
import fs from "fs";

// Load env.local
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

const supabase = createClient(supabaseUrl!, serviceRoleKey!, {
  auth: { autoRefreshToken: false, persistSession: false }
});

async function main() {
  console.log("Listing database routines/functions...");
  const { data, error } = await supabase.rpc("inspect_routines");
  if (error) {
    console.log("inspect_routines RPC failed. Inspecting database using standard PostgREST queries...");
    // Let's try calling some known RPCs or check if we can query functions
    const { data: rpcList, error: rpcErr } = await supabase
      .from("pg_proc")
      .select("proname")
      .limit(20);
    if (rpcErr) {
      console.error("pg_proc query failed:", rpcErr);
    } else {
      console.log("pg_proc rows:", rpcList);
    }
  } else {
    console.log("Routines:", data);
  }
}

main().catch(console.error);
