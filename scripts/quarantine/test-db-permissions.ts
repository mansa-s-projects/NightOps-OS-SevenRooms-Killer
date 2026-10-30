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
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !anonKey || !serviceRoleKey) {
  console.error("Missing credentials");
  process.exit(1);
}

async function main() {
  console.log("Supabase URL:", supabaseUrl);

  // 1. Test as Service Role
  console.log("\n--- Testing SELECT as Service Role ---");
  const serviceClient = createClient(supabaseUrl!, serviceRoleKey!, {
    auth: { autoRefreshToken: false, persistSession: false }
  });
  const { data: sData, error: sErr } = await serviceClient.from("reservations").select("*").limit(1);
  if (sErr) console.error("Service role failed:", sErr);
  else console.log("Service role success, row count:", sData.length);

  // 2. Test as Anonymous
  console.log("\n--- Testing SELECT as Anon ---");
  const anonClient = createClient(supabaseUrl!, anonKey!, {
    auth: { autoRefreshToken: false, persistSession: false }
  });
  const { data: aData, error: aErr } = await anonClient.from("reservations").select("*").limit(1);
  if (aErr) console.error("Anon failed:", aErr);
  else console.log("Anon success, row count:", aData.length);

  // 3. Test as Authenticated (dev user)
  console.log("\n--- Testing SELECT as Authenticated (dev user) ---");
  const authClient = createClient(supabaseUrl!, anonKey!, {
    auth: { autoRefreshToken: false, persistSession: false }
  });
  
  // Sign in as dev user
  const { data: authData, error: signInErr } = await authClient.auth.signInWithPassword({
    email: "dev@nightops.local",
    password: "dev-bypass-local-development"
  });

  if (signInErr) {
    console.error("Sign in failed:", signInErr.message);
  } else {
    console.log("Logged in successfully as:", authData.user?.email, "ID:", authData.user?.id);
    const { data: uData, error: uErr } = await authClient.from("reservations").select("*").limit(1);
    if (uErr) {
      console.error("Authenticated failed:", uErr);
    } else {
      console.log("Authenticated success, row count:", uData.length);
    }
  }
}

main().catch(console.error);
