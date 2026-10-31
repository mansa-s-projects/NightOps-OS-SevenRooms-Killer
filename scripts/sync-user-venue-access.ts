#!/usr/bin/env node
/**
 * sync-user-venue-access.ts
 *
 * Provisions (or repairs) a user's W&W access:
 *  - ensures the auth user exists (verified email)
 *  - sets the password
 *  - syncs venue_memberships so ONLY the given venues are active
 *  - removes any group/org ownership memberships so access is venue-scoped
 *
 * Usage:
 *   npx tsx scripts/sync-user-venue-access.ts \
 *     --email dino@oraclubdubai.com \
 *     --password Dino@ora2026 \
 *     --venues ora,black-tape
 *
 * Defaults (when args omitted): Dino, ora + black-tape.
 */
import { createClient } from "@supabase/supabase-js";
import fs from "fs";

// ── env ─────────────────────────────────────────────────────────────────────
const env = Object.fromEntries(
  fs.readFileSync(".env.local", "utf8").split("\n").filter((l) => l && !l.startsWith("#")).map((l) => {
    const i = l.indexOf("=");
    return [l.slice(0, i), l.slice(i + 1).replace(/^['"]|['"]$/g, "")];
  })
);

const args = process.argv.slice(2);
const getArg = (key: string, fallback?: string) => {
  const idx = args.indexOf(`--${key}`);
  return idx >= 0 && args[idx + 1] ? args[idx + 1] : fallback;
};

const EMAIL = getArg("email", "dino@oraclubdubai.com")!;
const PASSWORD = getArg("password", "Dino@ora2026")!;
const VENUE_SLUGS = (getArg("venues", "ora,black-tape") || "").split(",").map((s) => s.trim()).filter(Boolean);

const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function main() {
  // Resolve org (w-and-w owns the venues) + venue ids
  const { data: org, error: orgErr } = await supabase.from("organizations").select("id").eq("slug", "w-and-w").single();
  if (orgErr || !org) throw new Error("w-and-w org not found: " + orgErr?.message);
  const { data: venues, error: vErr } = await supabase.from("venues").select("id, slug").eq("organization_id", org.id);
  if (vErr) throw new Error("venues query failed: " + vErr.message);
  const venueById = new Map((venues || []).map((v: any) => [v.slug, v.id]));

  for (const slug of VENUE_SLUGS) {
    if (!venueById.has(slug)) console.warn(`⚠️  Unknown venue slug: ${slug} (not under w-and-w)`);
  }

  const { data: gmRole } = await supabase.from("roles").select("id").eq("key", "general_manager").single();
  if (!gmRole) throw new Error("general_manager role not found");

  // Find or create the auth user (email-confirmed)
  let userId: string;
  const { data: existing } = await supabase.auth.admin.listUsers();
  const found = existing?.users?.find((u: any) => u.email?.toLowerCase() === EMAIL.toLowerCase());
  if (found) {
    userId = found.id;
    console.log("✓ user found:", userId);
  } else {
    const { data: created, error } = await supabase.auth.admin.createUser({
      email: EMAIL,
      password: PASSWORD,
      email_confirm: true,
    });
    if (error) throw new Error("createUser failed: " + error.message);
    userId = created.user!.id;
    console.log("✓ user created:", userId);
  }

  // Set password
  const up = await supabase.auth.admin.updateUserById(userId, { password: PASSWORD });
  console.log("password:", up.error ? "✗ " + up.error.message : "✓ set");

  // Activate the requested venues, revoke every other venue in this org
  const activeVenueIds = new Set(VENUE_SLUGS.map((s) => venueById.get(s)).filter(Boolean));
  for (const v of venues || []) {
    const row = await supabase
      .from("venue_memberships")
      .select("id, status")
      .eq("user_id", userId)
      .eq("venue_id", v.id)
      .maybeSingle();
    const status = activeVenueIds.has(v.id) ? "active" : "revoked";
    const res = await supabase.from("venue_memberships").upsert(
      {
        user_id: userId,
        venue_id: v.id,
        organization_id: org.id,
        role_id: gmRole.id,
        status,
        invited_by: userId,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,venue_id" }
    );
    console.log(`venue ${v.slug} → ${status}`, res.error ? "✗ " + res.error.message : "✓");
  }

  // Remove org/group memberships so access stays venue-scoped
  const { data: oms } = await supabase.from("organization_memberships").select("id, organization_id").eq("user_id", userId);
  for (const om of oms || []) {
    if (om.organization_id === org.id) continue; // never touch w-and-w if odd data
    const del = await supabase.from("organization_memberships").delete().eq("id", om.id);
    console.log(`removed org membership ${om.organization_id}`, del.error ? "✗ " + del.error.message : "✓");
  }

  // Verify login
  const anon = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  const { data: auth, error: loginErr } = await anon.auth.signInWithPassword({ email: EMAIL, password: PASSWORD });
  console.log("login test:", loginErr ? "✗ " + loginErr.message : "✓ as " + auth.user?.email);

  const { data: finalVm } = await supabase.from("venue_memberships").select("venue_id, status, venue:venue_id (slug)").eq("user_id", userId);
  console.log("final venue memberships:", JSON.stringify(finalVm));
}

main().catch((e) => {
  console.error("FATAL:", e.message);
  process.exit(1);
});
