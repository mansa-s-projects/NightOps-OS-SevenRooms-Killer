/**
 * Grant w_elsoud@yahoo.com owner access across ORA / Avenue / Black Tape.
 *
 * SAFETY:
 *  - Default mode is DRY-RUN (reports only, mutates nothing).
 *  - Pass `--apply` to execute the membership changes — this is the
 *    "apply approved changes" step and must only be run after the
 *    account owner explicitly approves the privilege grant.
 *
 * Membership model used (existing role system):
 *  - organization_memberships: user → organization with a keyed role
 *  - venue_memberships:        user → venue with a keyed role
 *
 * Findings (live DB, 2026-10-12):
 *  - w_elsoud@yahoo.com id = b6bddec9-448c-487c-bca3-1b6abd5d3aa2
 *  - Current org membership: W&W Group (110e7400-…) organization_owner
 *  - The venues ORA / Avenue / Black Tape belong to a DIFFERENT org:
 *    W&W Lounge Facilities Management LLC (242dfa8f-a440-4562-a0e5-32af67869130)
 *  - w_elsoud has NO venue memberships and NO membership in the venue-owning org,
 *    which is why the account cannot currently access the venues.
 *
 * Required changes (tenant-owner approved):
 *  1. organization_memberships → w-and-w org, role organization_owner
 *  2. venue_memberships → ora / avenue / black-tape, role general_manager
 */
import { createClient } from "@supabase/supabase-js";
import fs from "fs";

// Load .env.local
if (fs.existsSync(".env.local")) {
  for (const line of fs.readFileSync(".env.local", "utf8").split("\n")) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const p = t.split("=");
    if (p.length >= 2) process.env[p[0].trim()] = p.slice(1).join("=").trim();
  }
}

const APPLY = process.argv.includes("--apply");

const sb = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false } }
);

const TARGET_EMAIL = "w_elsoud@yahoo.com";
const ORG_SLUG = "w-and-w"; // venue-owning organization
const VENUE_SLUGS = ["ora", "avenue", "black-tape"];
const ORG_ROLE_KEY = "organization_owner";
const VENUE_ROLE_KEY = "general_manager";

async function main() {
  console.log(`\n=== Owner access grant for ${TARGET_EMAIL} ${APPLY ? "(APPLY MODE)" : "(DRY-RUN)"} ===\n`);

  // 1. Locate the auth user
  const { data: { users }, error: authErr } = await sb.auth.admin.listUsers();
  if (authErr) throw authErr;
  const target = users?.find((u: any) => u.email === TARGET_EMAIL);
  if (!target) {
    console.log(`❌ Auth user ${TARGET_EMAIL} not found.`);
    process.exit(1);
  }
  console.log(`✓ Auth user: ${target.id} (${target.email})`);

  // 2. Resolve org
  const { data: org } = await sb.from("organizations").select("id, name").eq("slug", ORG_SLUG).single();
  if (!org) throw new Error(`Org ${ORG_SLUG} not found`);
  console.log(`✓ Org: ${org.id} (${org.name})`);

  // 3. Resolve roles
  const { data: orgRole } = await sb.from("roles").select("id, key, label").eq("key", ORG_ROLE_KEY).single();
  const { data: venueRole } = await sb.from("roles").select("id, key, label").eq("key", VENUE_ROLE_KEY).single();
  if (!orgRole || !venueRole) throw new Error("Required roles not found in roles table");
  console.log(`✓ Roles: ${orgRole.key} → ${orgRole.id}, ${venueRole.key} → ${venueRole.id}`);

  // 4. Existing memberships (audit)
  const { data: existingOrg } = await sb.from("organization_memberships").select("*").eq("user_id", target.id).eq("organization_id", org.id);
  const { data: existingVenue } = await sb.from("venue_memberships").select("venue_id, status").eq("user_id", target.id);

  console.log(`\n── BEFORE ─────────────────────────────────────────`);
  console.log(`org memberships for venue-owning org: ${existingOrg?.length || 0}`);
  console.log(`venue memberships: ${JSON.stringify(existingVenue || [])}`);

  if (!APPLY) {
    console.log(`\n──────────────────────────────────────────────────`);
    console.log(`DRY-RUN complete — no changes written.`);
    console.log(`Re-run with --apply to execute the approved grant.`);
    return;
  }

  // 5. Apply
  const { error: orgInsErr } = await sb.from("organization_memberships").upsert(
    { organization_id: org.id, user_id: target.id, role_id: orgRole.id, status: "active", invited_by: target.id, updated_at: new Date().toISOString() },
    { onConflict: "user_id,organization_id", ignoreDuplicates: false }
  );
  if (orgInsErr) throw new Error(`Failed to grant org membership: ${orgInsErr.message}`);
  console.log(`✓ organization_owner granted on ${org.name}`);

  for (const slug of VENUE_SLUGS) {
    const { data: venue } = await sb.from("venues").select("id, name").eq("slug", slug).single();
    if (!venue) {
      console.log(`⚠ venue ${slug} not found, skipping`);
      continue;
    }
    const { error: vErr } = await sb.from("venue_memberships").upsert(
      {
        organization_id: org.id,
        venue_id: venue.id,
        user_id: target.id,
        role_id: venueRole.id,
        status: "active",
        invited_by: target.id,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,venue_id", ignoreDuplicates: false }
    );
    if (vErr) throw new Error(`Failed to grant ${slug}: ${vErr.message}`);
    console.log(`✓ ${venueRole.key} granted on ${slug} (${venue.name})`);
  }

  console.log(`\n✓ Owner access grant complete. Verify in the UI: sidebar venue switcher + role label.`);
}

main().catch((e) => {
  console.error("[grant-owner-access] failed:", e);
  process.exit(1);
});