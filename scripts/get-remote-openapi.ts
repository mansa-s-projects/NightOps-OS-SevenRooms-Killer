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

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL + "/rest/v1/";
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;

  console.log("Fetching PostgREST OpenAPI schema from:", url);

  const res = await fetch(url, {
    headers: {
      "apikey": key,
      "Authorization": `Bearer ${key}`
    }
  });

  if (!res.ok) {
    console.error("HTTP error:", res.status, await res.text());
    return;
  }

  const schema = await res.json();
  const targets = ["shifts", "attendance"];
  
  console.log("\n--- TARGET TABLES SCHEMA DETAILS ---");
  for (const t of targets) {
    const def = schema.definitions && schema.definitions[t];
    if (def) {
      console.log(`\n📋 Table "${t}":`);
      const props = Object.keys(def.properties || {});
      props.sort().forEach((p) => {
        const propInfo = def.properties[p];
        console.log(`  - ${p}: ${propInfo.type} (${propInfo.format || "no format"})`);
      });
    } else {
      console.log(`\n❌ Table "${t}" is NOT defined in PostgREST schema!`);
    }
  }
}

main().catch(console.error);
