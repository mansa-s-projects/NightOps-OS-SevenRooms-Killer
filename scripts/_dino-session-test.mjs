// TEMP: verify Dino's rendered venue selection (ORA/Tape active, Avenue locked)
import { createClient } from "@supabase/supabase-js";
import fs from "fs";

const env = Object.fromEntries(
  fs.readFileSync(".env.local", "utf8").split("\n").filter((l) => l && !l.startsWith("#")).map((l) => {
    const i = l.indexOf("=");
    return [l.slice(0, i), l.slice(i + 1).replace(/^['"]|['"]$/g, "")];
  })
);

const projectRef = env.NEXT_PUBLIC_SUPABASE_URL.split(".")[0].split("//")[1];

function toBase64Url(obj) {
  return Buffer.from(JSON.stringify(obj)).toString("base64url");
}

async function main() {
  const anon = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    auth: { persistSession: false },
  });
  const { data, error } = await anon.auth.signInWithPassword({
    email: "dino@oraclubdubai.com",
    password: "Dino@ora2026",
  });
  if (error) {
    console.log("SIGN IN FAIL:", error.message);
    return;
  }
  console.log("Sign-in OK as", data.user.email);

  const s = data.session;
  const cookieValue = [
    s.access_token,
    s.refresh_token,
    toBase64Url({
      access_token: s.access_token,
      refresh_token: s.refresh_token,
      token_type: "bearer",
      expires_in: s.expires_in,
      expires_at: s.expires_at,
      user: data.user,
    }),
  ].join(".");

  const cookieHeader = `sb-${projectRef}-auth-token=${cookieValue}`;

  for (const path of ["/select-venue", "/owner", "/v/ora/command"]) {
    const res = await fetch("http://localhost:3003" + path, {
      redirect: "manual",
      headers: { Cookie: cookieHeader, "User-Agent": "dino-test" },
    });
    console.log(`\n=== ${path} → ${res.status} ===`);

    if (path === "/select-venue" && res.status === 200) {
      const html = await res.text();
      console.log("  contains ORA:", html.includes("ORA") || html.includes("Oracle") ? "yes" : "no");
      console.log("  contains Avenue:", html.includes("Avenue") ? "yes" : "no");
      console.log("  contains Black Tape:", html.includes("Black Tape") ? "yes" : "no");
      console.log("  contains 'No access':", html.includes("No access") ? "yes" : "no");
      console.log("  contains 'RESTRICTED':", html.toUpperCase().includes("RESTRICTED") ? "yes" : "no");
      const m = html.match(/href="\/v\/(ora|avenue|black-tape)"/g) || [];
      console.log("  venue links found:", m.join(", ") || "(none)");
    }
  }
}
main().catch((e) => console.error("FAIL:", e));
