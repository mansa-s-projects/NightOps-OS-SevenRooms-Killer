#!/usr/bin/env node

/**
 * Fix venue access for users
 */

import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';

let SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
let SUPABASE_SERVICE_ROLE = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE) {
  try {
    const envPath = path.join(process.cwd(), '.env.local');
    if (fs.existsSync(envPath)) {
      const envContent = fs.readFileSync(envPath, 'utf-8');
      envContent.split('\n').forEach((line) => {
        const parts = line.split('=');
        if (parts[0] === 'NEXT_PUBLIC_SUPABASE_URL') {
          SUPABASE_URL = parts[1].trim().replace(/"/g, '').replace(/'/g, '');
        }
        if (parts[0] === 'SUPABASE_SERVICE_ROLE_KEY') {
          SUPABASE_SERVICE_ROLE = parts[1].trim().replace(/"/g, '').replace(/'/g, '');
        }
      });
    }
  } catch (err) {
    // Ignore
  }
}

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE) {
  console.error('❌ Missing env vars');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE, {
  auth: { persistSession: false },
});

const USERS = [
  'w_elsoud@yahoo.com',
  'dino@oraclubdubai.com',
  'mehdi.alaouiismaili9@gmail.com',
];

const ORG_ID = '110e7400-e29b-41d4-a706-426655440000';

async function fixAccess() {
  console.log('🔧 Fixing access...\n');

  // Get venues
  const { data: venues } = await supabase
    .from('venues')
    .select('id, slug, organization_id')
    .eq('organization_id', ORG_ID);

  console.log(`Found ${venues?.length || 0} venues:`);
  venues?.forEach(v => console.log(`  - ${v.slug} (${v.id})`));

  if (!venues || venues.length === 0) {
    console.error('❌ No venues found!');
    process.exit(1);
  }

  // Get general_manager role
  const { data: gmRole } = await supabase
    .from('roles')
    .select('id')
    .eq('key', 'general_manager')
    .single();

  if (!gmRole) {
    console.error('❌ No general_manager role found!');
    process.exit(1);
  }

  // Get all users
  const { data: authUsers } = await supabase.auth.admin.listUsers();

  for (const email of USERS) {
    const authUser = authUsers?.users?.find(u => u.email === email);
    if (!authUser) {
      console.log(`⚠️  ${email} not found in auth`);
      continue;
    }

    console.log(`\n📧 ${email}`);

    // Add to all venues
    for (const venue of venues) {
      const { error } = await supabase.from('venue_memberships').upsert(
        {
          user_id: authUser.id,
          venue_id: venue.id,
          organization_id: ORG_ID,
          role_id: gmRole.id,
          status: 'active',
          invited_by: authUser.id,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,venue_id' }
      );

      if (error) {
        console.log(`   ❌ ${venue.slug}: ${error.message}`);
      } else {
        console.log(`   ✅ ${venue.slug}`);
      }
    }
  }

  console.log('\n✅ Access fixed! Try logging in again.\n');
}

fixAccess().catch(err => {
  console.error('Fatal:', err);
  process.exit(1);
});
