import { Client } from "pg";

async function tryConnect(password: string): Promise<boolean> {
  const connectionString = `postgresql://postgres.keypajwavusxjfadfpoo:${password}@aws-1-ap-southeast-1.pooler.supabase.com:5432/postgres`;
  const client = new Client({ connectionString });
  try {
    await client.connect();
    console.log(`  ✓ Success with password: "${password}"`);
    await client.end();
    return true;
  } catch (err: any) {
    console.log(`  ❌ Failed with password: "${password}" - Error: ${err.message}`);
    return false;
  }
}

async function main() {
  console.log("Testing database connection passwords...");
  const passwords = [
    "postgres",
    "supabase",
    "keypajwavusxjfadfpoo",
    "NightOps-OS-SevenRooms-Killer",
    "dev-bypass-local-development",
    "zipvvyrvjycrexxbhlqp",
    "W_W",
    "",
  ];

  for (const pw of passwords) {
    const ok = await tryConnect(pw);
    if (ok) {
      console.log(`\n🎉 Found working database password: "${pw}"`);
      break;
    }
  }
}

main().catch(console.error);
