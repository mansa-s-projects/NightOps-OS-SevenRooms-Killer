#!/usr/bin/env node

/**
 * Set passwords for specific users
 * Usage: npx tsx scripts/set-passwords.ts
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

const USERS_PASSWORDS = [
  { email: 'w_elsoud@yahoo.com', password: 'Dino@ora2026' },
  { email: 'dino@oraclubdubai.com', password: 'Dino@ora2026' },
  { email: 'mehdi.alaouiismaili9@gmail.com', password: 'Dino@ora2026' },
];

async function setPasswords() {
  console.log('🔐 Setting passwords...\n');

  for (const user of USERS_PASSWORDS) {
    console.log(`➕ Setting password for ${user.email}...`);

    try {
      const { error } = await supabase.auth.admin.updateUserById(
        // First get the user ID
        (await supabase.auth.admin.listUsers()).data?.users?.find(u => u.email === user.email)?.id || '',
        { password: user.password }
      );

      if (error) {
        console.error(`   ❌ Error: ${error.message}`);
      } else {
        console.log(`   ✅ Password set`);
      }
    } catch (err) {
      console.error(`   ❌ Error: ${err instanceof Error ? err.message : err}`);
    }
  }

  console.log('\n✅ All passwords set!');
  console.log('\nLogin credentials:');
  USERS_PASSWORDS.forEach(u => {
    console.log(`  📧 ${u.email} / 🔑 ${u.password}`);
  });
}

setPasswords().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
