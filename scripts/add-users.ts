#!/usr/bin/env node

/**
 * Add specific users to NightOps OS with owner access
 * Usage: npx tsx scripts/add-users.ts
 */

import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';

let SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
let SUPABASE_SERVICE_ROLE = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

// Fallback to .env.local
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
  console.error('❌ Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE, {
  auth: { persistSession: false },
});

const USERS_TO_ADD = [
  { email: 'w_elsoud@yahoo.com', name: 'W. Elsoud' },
  { email: 'dino@oraclubdubai.com', name: 'Dino' },
  { email: 'mehdi.alaouiismaili9@gmail.com', name: 'Mehdi Alaouismaili' },
];

const ORG_ID = '110e7400-e29b-41d4-a706-426655440000'; // W&W organization

async function addUsers() {
  console.log('📧 Adding users to NightOps OS...\n');

  // Get organization_owner role
  const { data: ownerRole, error: roleError } = await supabase
    .from('roles')
    .select('id')
    .eq('key', 'organization_owner')
    .single();

  if (roleError || !ownerRole) {
    console.error('❌ Could not find organization_owner role. Run seed script first.');
    process.exit(1);
  }

  // Get all venues for this org
  const { data: venues } = await supabase
    .from('venues')
    .select('id, slug')
    .eq('organization_id', ORG_ID);

  // Get general_manager role for venues
  const { data: gmRole } = await supabase
    .from('roles')
    .select('id')
    .eq('key', 'general_manager')
    .single();

  for (const user of USERS_TO_ADD) {
    console.log(`\n➕ Setting up ${user.email}...`);

    try {
      // Find or get user ID
      let userId: string | null = null;

      // Try to get existing user
      try {
        const { data: listData } = await supabase.auth.admin.listUsers();
        const existingUser = listData?.users?.find(u => u.email === user.email);
        if (existingUser) {
          userId = existingUser.id;
          console.log(`   ✅ Found existing auth user`);
        }
      } catch (err) {
        console.error(`   ⚠️  Could not list users: ${err}`);
      }

      if (!userId) {
        console.log(`   ⚠️  User not found in auth`);
        continue;
      }

      // Create/update profile
      const { error: profileError } = await supabase.from('profiles').upsert(
        {
          id: userId,
          full_name: user.name,
          email: user.email,
          is_platform_owner: false,
        },
        { onConflict: 'id' }
      );

      if (profileError) {
        console.error(`   ❌ Profile error: ${profileError.message}`);
      } else {
        console.log(`   ✅ Profile created/updated`);
      }

      // Create organization membership
      const { error: memberError } = await supabase.from('organization_memberships').upsert(
        {
          user_id: userId,
          organization_id: ORG_ID,
          role_id: ownerRole.id,
          status: 'active',
          invited_by: userId,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,organization_id' }
      );

      if (memberError) {
        console.error(`   ❌ Org membership error: ${memberError.message}`);
      } else {
        console.log(`   ✅ Organization owner access granted`);
      }

      // Add venue memberships if venues exist
      if (venues && venues.length > 0 && gmRole) {
        for (const venue of venues) {
          const { error: venueError } = await supabase.from('venue_memberships').upsert(
            {
              user_id: userId,
              venue_id: venue.id,
              organization_id: ORG_ID,
              role_id: gmRole.id,
              status: 'active',
              invited_by: userId,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'user_id,venue_id' }
          );

          if (!venueError) {
            console.log(`   ✅ Access to ${venue.slug} (general_manager)`);
          }
        }
      }
    } catch (err) {
      console.error(`   ❌ Error: ${err instanceof Error ? err.message : err}`);
    }
  }

  console.log('\n✅ User setup complete!');
  console.log('\nThese users can now log in with email.');
  console.log('Password reset: Each user needs to set their password via "Forgot password?" link.\n');
}

addUsers().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
