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

async function resetDinoPassword() {
  const dinoId = 'e1f970b2-4294-4c7d-a25e-da2923af98a5';
  const email = 'dino@oraclubdubai.com';
  const newPassword = 'Dino@ora2026';

  console.log(`Setting up user: ${email} (${dinoId})...`);

  // 1. Update Auth User password
  const { data: authUser, error: authError } = await supabase.auth.admin.updateUserById(
    dinoId,
    { password: newPassword }
  );

  if (authError) {
    console.error("Error updating Dino's password:", authError);
    return;
  }
  console.log("✅ Dino's password in auth.users updated successfully.");

  // 2. Update Public Profile email
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .update({ email: email })
    .eq('id', dinoId)
    .select();

  if (profileError) {
    console.error("Error updating Dino's profile email:", profileError);
  } else {
    console.log("✅ Dino's profile email in public.profiles updated successfully:", profile);
  }
}

resetDinoPassword();
