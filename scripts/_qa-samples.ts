import { createClient } from "@supabase/supabase-js";
import fs from "fs";

if (fs.existsSync(".env.local")) {
  for (const line of fs.readFileSync(".env.local", "utf8").split("\n")) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const p = t.split("=");
    if (p.length >= 2) process.env[p[0].trim()] = p.slice(1).join("=").trim();
  }
}
const sb = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false } }
);

const [{ data: depts }, { data: roles }, { data: sp }, { data: pro }] = await Promise.all([
  sb.from("departments").select("*"),
  sb.from("roles").select("*"),
  sb.from("staff_profiles").select("*"),
  sb.from("profiles").select("*"),
]);
console.log("DEPTS:", JSON.stringify(depts, null, 1));
console.log("ROLES:", JSON.stringify(roles, null, 1));
console.log("STAFF_PROFILES:", JSON.stringify(sp, null, 1));
console.log("PROFILES:", JSON.stringify(pro, null, 1));