#!/usr/bin/env node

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

const ORG_ID = '110e7400-e29b-41d4-a706-426655440000';

const VENUES = [
  {
    id: '550e8400-e29b-41d4-a716-446655440000',
    name: 'ORA Club Dubai',
    slug: 'ora',
  },
  {
    id: '660e8400-e29b-41d4-a716-446655440000',
    name: 'Avenue Club',
    slug: 'avenue',
  },
  {
    id: '770e8400-e29b-41d4-a716-446655440000',
    name: 'Black Tape',
    slug: 'black-tape',
  },
];

async function createVenues() {
  console.log('🏨 Creating venues...\n');

  for (const venue of VENUES) {
    console.log(`➕ ${venue.name}...`);

    const { error } = await supabase.from('venues').insert({
      id: venue.id,
      organization_id: ORG_ID,
      name: venue.name,
      slug: venue.slug,
      status: 'active',
    });

    if (error) {
      if (error.message?.includes('duplicate') || error.message?.includes('already')) {
        console.log(`   ✅ Already exists`);
      } else {
        console.error(`   ❌ ${error.message}`);
      }
    } else {
      console.log(`   ✅ Created`);
    }
  }

  console.log('\n👥 Adding users to venues...\n');

  const USERS = [
    'w_elsoud@yahoo.com',
    'dino@oraclubdubai.com',
    'mehdi.alaouiismaili9@gmail.com',
  ];

  const { data: gmRole } = await supabase
    .from('roles')
    .select('id')
    .eq('key', 'general_manager')
    .single();

  if (!gmRole) {
    console.error('❌ general_manager role not found');
    process.exit(1);
  }

  const { data: authUsers } = await supabase.auth.admin.listUsers();

  for (const email of USERS) {
    const authUser = authUsers?.users?.find(u => u.email === email);
    if (!authUser) continue;

    console.log(`📧 ${email}`);

    for (const venue of VENUES) {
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

      if (!error) {
        console.log(`   ✅ ${venue.slug}`);
      }
    }
  }

  console.log('\n✅ All set! Try logging in now.\n');
}

createVenues().catch(err => {
  console.error('Fatal:', err);
  process.exit(1);
});
