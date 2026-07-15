import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';

const envFile = fs.readFileSync('.env.local', 'utf-8');
const extractEnv = (key: string) => {
  const match = envFile.match(new RegExp(`${key}=(.*)`));
  return match ? match[1].trim() : undefined;
};

const supabaseUrl = extractEnv('NEXT_PUBLIC_SUPABASE_URL');
const supabaseKey = extractEnv('SUPABASE_SERVICE_ROLE_KEY');

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing Supabase credentials in .env.local");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function inspectData() {
  // 1. Get Auth Users
  const { data: { users }, error: authError } = await supabase.auth.admin.listUsers();
  if (authError) {
    console.error("Error fetching users:", authError);
  } else {
    console.log("--- USERS ---");
    users.forEach(u => {
      console.log(`${u.email} -> ${u.id}`);
    });
  }

  // 2. Get Organizations
  const { data: orgs, error: orgError } = await supabase.from('organizations').select('id, name');
  if (orgError) {
    console.error("Error fetching orgs:", orgError);
  } else {
    console.log("\n--- ORGANIZATIONS ---");
    orgs.forEach(o => console.log(`${o.name} -> ${o.id}`));
  }

  // 3. Get Venues
  const { data: venues, error: venueError } = await supabase.from('venues').select('id, name, organization_id');
  if (venueError) {
    console.error("Error fetching venues:", venueError);
  } else {
    console.log("\n--- VENUES ---");
    venues.forEach(v => console.log(`${v.name} -> ${v.id} (Org: ${v.organization_id})`));
  }
}

inspectData();
