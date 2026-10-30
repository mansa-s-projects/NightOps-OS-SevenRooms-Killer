#!/usr/bin/env node

/**
 * Idempotent development seed script for NightOps OS
 * Provisions realistic test data for ORA Club Dubai and W&W organization
 *
 * Usage: npx tsx scripts/seed-development-data.ts
 */

import { createClient } from '@supabase/supabase-js';

import * as fs from 'fs';
import * as path from 'path';

let SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
let SUPABASE_SERVICE_ROLE = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

// Native fallback to .env.local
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
    // Ignore error, fallback to process.env check next
  }
}

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE) {
  console.error('❌ Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE, {
  auth: { persistSession: false },
});

function toUuid(prefix: string, key: string): string {
  let hash = 0;
  const str = prefix + "-" + key;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  const part1 = Math.abs(hash).toString(16).padStart(8, '0').slice(0, 8);
  const part2 = Math.abs(hash * 31).toString(16).padStart(4, '0').slice(0, 4);
  const part3 = Math.abs(hash * 97).toString(16).padStart(4, '0').slice(0, 4);
  const part4 = Math.abs(hash * 137).toString(16).padStart(4, '0').slice(0, 4);
  const part5 = Math.abs(hash * 199).toString(16).padStart(12, '0').slice(0, 12);
  return `${part1}-${part2}-${part3}-${part4}-${part5}`;
}

const ORG_ID = '110e7400-e29b-41d4-a706-426655440000';
const VENUE_ID = '550e8400-e29b-41d4-a716-446655440000';

async function seedOrganization() {
  console.log('🏢 Seeding organization...');

  // Check if organization already exists
  const { data: existing } = await supabase
    .from('organizations')
    .select('id')
    .eq('id', ORG_ID)
    .maybeSingle();

  if (existing) {
    console.log('✅ Organization already exists');
    return true;
  }

  const { error } = await supabase.from('organizations').insert({
    id: ORG_ID,
    name: 'W&W Group',
    slug: 'ww-group',
    settings: { timezone: 'Asia/Dubai', currency: 'AED' },
  });

  if (error) {
    console.error('❌ Organization seed failed:', error);
    return false;
  }
  console.log('✅ Organization ready');
  return true;
}

async function seedVenue() {
  console.log('🏨 Seeding venue...');

  // Check if venue already exists
  const { data: existing } = await supabase
    .from('venues')
    .select('id')
    .eq('id', VENUE_ID)
    .maybeSingle();

  if (existing) {
    console.log('✅ Venue ready');
    return true;
  }

  const { error } = await supabase.from('venues').insert({
    id: VENUE_ID,
    organization_id: ORG_ID,
    name: 'ORA Club Dubai',
    slug: 'ora',
    timezone: 'Asia/Dubai',
    currency: 'AED',
    branding: { accent_color: '#FFD700', logo_url: '' },
    settings: { operatingHours: '10 PM - 4 AM' },
  });

  if (error) {
    console.error('❌ Venue seed failed:', error);
    return false;
  }
  console.log('✅ Venue ready');
  return true;
}

async function seedStaffProfiles() {
  console.log('👥 Seeding staff profiles...');

  const staff = [
    { code: 'VM-001', title: 'Venue Manager', name: 'Hassan Al Mansouri' },
    { code: 'FM-001', title: 'Floor Manager', name: 'Layla Khalifa' },
    { code: 'SM-001', title: 'Show Manager', name: 'Ahmed Al Falahi' },
    { code: 'DJ-001', title: 'DJ', name: 'Marco Valentino' },
    { code: 'RM-001', title: 'Reservations Manager', name: 'Fatima Al Ketbi' },
    { code: 'HT-001', title: 'Host', name: 'Omar Al Mazrouei' },
    { code: 'HT-002', title: 'Host', name: 'Noura Al Neyadi' },
    { code: 'PM-001', title: 'Promoter', name: 'Rashed Al Mansoori' },
    { code: 'PM-002', title: 'Promoter', name: 'Salim Al Qasimi' },
    { code: 'WT-001', title: 'Waiter', name: 'Muhammad Al Dhameri' },
    { code: 'WT-002', title: 'Waiter', name: 'Abdullah Al Zaabi' },
    { code: 'WT-003', title: 'Waiter', name: 'Khalid Al Shehhi' },
    { code: 'BT-001', title: 'Bartender', name: 'Viktor Petrov' },
    { code: 'BT-002', title: 'Bartender', name: 'Ana Silva' },
    { code: 'CT-001', title: 'Champagne Team', name: 'Isabella Rossi' },
    { code: 'CT-002', title: 'Champagne Team', name: 'Elena Moretti' },
    { code: 'SC-001', title: 'Security', name: 'Mahmoud Hassan' },
    { code: 'SC-002', title: 'Security', name: 'Tariq Al Mazrouei' },
    { code: 'ST-001', title: 'Service Team', name: 'Amira Al Mansoori' },
    { code: 'ST-002', title: 'Service Team', name: 'Hana Al Neyadi' },
  ];

  for (const s of staff) {
    const staffId = toUuid('staff', s.code);
    const { data: existing } = await supabase
      .from('staff_profiles')
      .select('id')
      .eq('id', staffId)
      .maybeSingle();

    if (existing) continue;

    const { error } = await supabase.from('staff_profiles').insert({
      id: staffId,
      organization_id: ORG_ID,
      employee_code: s.code,
      job_title: s.title,
      department: s.title.split(' ')[0].toLowerCase(),
      employment_status: 'active',
      performance_score: 4.5,
    });

    if (error) {
      console.error(`⚠️  Failed to seed ${s.code}:`, error.message);
    }
  }

  console.log('✅ Staff profiles seeded');
  return true;
}

async function seedTrainingCourses() {
  console.log('📚 Seeding training courses...');

  const courses = [
    {
      id: 'course-001',
      name: 'New Hire Onboarding',
      description: 'Comprehensive introduction to ORA Club Dubai operations',
      duration_days: 7,
    },
    {
      id: 'course-002',
      name: 'Customer Service Excellence',
      description: 'Luxury hospitality standards and guest interaction',
      duration_days: 3,
    },
    {
      id: 'course-003',
      name: 'Mixology Fundamentals',
      description: 'Essential bartending skills and cocktail preparation',
      duration_days: 14,
    },
    {
      id: 'course-004',
      name: 'Safety & Emergency Protocols',
      description: 'Venue safety, crowd management, and emergency procedures',
      duration_days: 2,
    },
    {
      id: 'course-005',
      name: 'VIP Service Training',
      description: 'High-net-worth guest management and premium service',
      duration_days: 5,
    },
  ];

  for (const course of courses) {
    const courseId = toUuid('course', course.id);
    const { data: existing } = await supabase
      .from('training_courses')
      .select('id')
      .eq('id', courseId)
      .maybeSingle();

    if (existing) continue;

    const { error } = await supabase.from('training_courses').insert({
      id: courseId,
      organization_id: ORG_ID,
      name: course.name,
      description: course.description,
      duration_days: course.duration_days,
    });

    if (error) {
      console.error(`⚠️  Failed to seed course ${course.id}:`, error.message);
    }
  }

  console.log('✅ Training courses seeded');
  return true;
}

async function seedFloorTables() {
  console.log('🪑 Seeding floor tables...');

  const tables = [
    { code: 'MAIN-01', section: 'Main Floor', capacity: 4 },
    { code: 'MAIN-02', section: 'Main Floor', capacity: 4 },
    { code: 'MAIN-03', section: 'Main Floor', capacity: 6 },
    { code: 'MAIN-04', section: 'Main Floor', capacity: 6 },
    { code: 'VIP-01', section: 'VIP Area', capacity: 8 },
    { code: 'VIP-02', section: 'VIP Area', capacity: 10 },
    { code: 'BAR-01', section: 'Bar', capacity: 2 },
    { code: 'BAR-02', section: 'Bar', capacity: 2 },
    { code: 'LOUNGE-01', section: 'Lounge', capacity: 5 },
    { code: 'BOOTH-01', section: 'Premium Booth', capacity: 12 },
  ];

  for (const table of tables) {
    const tableId = toUuid('table', table.code);
    const { data: existing } = await supabase
      .from('floor_tables')
      .select('id')
      .eq('id', tableId)
      .maybeSingle();

    if (existing) continue;

    const { error } = await supabase.from('floor_tables').insert({
      id: tableId,
      organization_id: ORG_ID,
      venue_id: VENUE_ID,
      code: table.code,
      section: table.section,
      capacity: table.capacity,
      minimum_spend: 500 + table.capacity * 50,
      position: { x: Math.random() * 800, y: Math.random() * 600 },
      active: true,
    });

    if (error) {
      console.error(`⚠️  Failed to seed table ${table.code}:`, error.message);
    }
  }

  console.log('✅ Floor tables seeded');
  return true;
}

async function seedDepartments() {
  console.log('🏷️  Seeding departments...');

  const departments = [
    { type: 'leadership', name: 'Leadership', displayName: 'Leadership' },
    { type: 'table_service', name: 'Table Service', displayName: 'Service Team' },
    { type: 'bar', name: 'Bar', displayName: 'Bar Team' },
    { type: 'vip_presentation', name: 'VIP', displayName: 'VIP Team' },
    { type: 'security', name: 'Security', displayName: 'Security' },
    { type: 'promotions', name: 'Promotions', displayName: 'Promoters' },
  ];

  for (const dept of departments) {
    const deptId = toUuid('dept', dept.type);
    const { data: existing } = await supabase
      .from('departments')
      .select('id')
      .eq('id', deptId)
      .maybeSingle();

    if (existing) continue;

    const { error } = await supabase.from('departments').insert({
      id: deptId,
      organization_id: ORG_ID,
      type: dept.type as any,
      name: dept.name,
      display_name: dept.displayName,
      description: `${dept.name} department at ORA Club Dubai`,
    });

    if (error) {
      console.error(`⚠️  Failed to seed department ${dept.type}:`, error.message);
    }
  }

  console.log('✅ Departments seeded');
  return true;
}

async function main() {
  console.log('\n🚀 NightOps OS Development Seed Script\n');
  console.log('Organization ID:', ORG_ID);
  console.log('Venue ID:', VENUE_ID);
  console.log('');

  try {
    await seedOrganization();
    await seedVenue();
    await seedDepartments();
    await seedStaffProfiles();
    await seedFloorTables();
    await seedTrainingCourses();

    console.log('\n✨ Development data seeding complete!\n');
    console.log('📝 Next steps:');
    console.log('  1. Run: npm run dev');
    console.log('  2. Navigate to: http://localhost:3000/v/ora/staff');
    console.log('  3. Login with your test credentials\n');
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  }
}

main();
