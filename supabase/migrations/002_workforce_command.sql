-- WORKFORCE COMMAND SCHEMA
-- Non-destructive migration adding complete staff management system

-- ============ ENUMS ============

create type public.department_type as enum (
  'leadership', 'hostess', 'table_service', 'bar', 'vip_presentation',
  'security', 'housekeeping', 'kitchen', 'reservations', 'promotions',
  'finance', 'technical'
);

create type public.employment_type as enum (
  'full_time', 'part_time', 'temporary', 'agency', 'contractor', 'freelancer', 'performer', 'promoter'
);

create type public.staff_status as enum (
  'scheduled', 'confirmed', 'checked_in', 'on_floor', 'on_break',
  'late', 'absent', 'reassigned', 'shift_complete', 'suspended', 'off_duty'
);

create type public.shift_status as enum ('scheduled', 'published', 'acknowledged', 'active', 'completed', 'cancelled');

create type public.task_status as enum ('pending', 'in_progress', 'completed', 'verified', 'escalated');

create type public.task_priority as enum ('low', 'normal', 'high', 'critical');

create type public.time_off_status as enum ('pending', 'approved', 'rejected', 'cancelled');

create type public.training_status as enum ('not_started', 'in_progress', 'completed', 'expired', 'renewed');

create type public.asset_status as enum ('available', 'assigned', 'damaged', 'lost', 'retired');

-- ============ CORE TABLES ============

create table public.departments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations on delete cascade,
  type department_type not null,
  name text not null,
  description text,
  manager_id uuid references public.staff_profiles,
  display_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles,
  updated_by uuid references public.profiles,
  unique(organization_id, type)
);

create table public.staff_roles (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations on delete cascade,
  department_id uuid not null references public.departments on delete cascade,
  code text not null,
  name text not null,
  description text,
  level int default 0,
  permissions jsonb default '{}',
  created_at timestamptz not null default now(),
  unique(organization_id, code)
);

create table public.staff_role_assignments (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references public.staff_profiles on delete cascade,
  role_id uuid not null references public.staff_roles on delete cascade,
  is_primary boolean default false,
  assigned_at timestamptz not null default now(),
  assigned_by uuid references public.profiles,
  unique(staff_id, role_id)
);

create table public.staff_venue_assignments (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references public.staff_profiles on delete cascade,
  venue_id uuid not null references public.venues on delete cascade,
  assigned_at timestamptz not null default now(),
  assigned_by uuid references public.profiles,
  unique(staff_id, venue_id)
);

create table public.staff_skills (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references public.staff_profiles on delete cascade,
  skill_name text not null,
  proficiency text default 'intermediate',
  acquired_at date,
  notes text
);

create table public.staff_certifications (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references public.staff_profiles on delete cascade,
  certification_name text not null,
  issued_by text,
  issued_at date not null,
  expires_at date,
  reference_number text,
  document_url text
);

create table public.staff_documents (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references public.staff_profiles on delete cascade,
  document_type text not null,
  reference_number text,
  issued_date date,
  expiry_date date,
  storage_path text,
  access_restricted boolean default false,
  created_at timestamptz not null default now(),
  uploaded_by uuid references public.profiles
);

create table public.staff_availability (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references public.staff_profiles on delete cascade,
  day_of_week int not null,
  available boolean default true,
  earliest_time time,
  latest_time time,
  notes text
);

create table public.staff_time_off (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations on delete cascade,
  staff_id uuid not null references public.staff_profiles on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  reason text,
  status time_off_status default 'pending',
  requested_at timestamptz not null default now(),
  requested_by uuid references public.profiles,
  approved_by uuid references public.profiles,
  approved_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.shift_templates (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations on delete cascade,
  venue_id uuid references public.venues on delete cascade,
  department_id uuid references public.departments on delete cascade,
  name text not null,
  description text,
  event_type text,
  shifts jsonb not null default '[]',
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles
);

create table public.shifts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations on delete cascade,
  venue_id uuid not null references public.venues on delete cascade,
  night_session_id uuid references public.night_sessions on delete cascade,
  staff_id uuid not null references public.staff_profiles on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  department_id uuid references public.departments,
  section text,
  status shift_status default 'scheduled',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles
);

create table public.shift_acknowledgements (
  id uuid primary key default gen_random_uuid(),
  shift_id uuid not null references public.shifts on delete cascade,
  staff_id uuid not null references public.staff_profiles on delete cascade,
  acknowledged_at timestamptz,
  acknowledged boolean default false,
  device_type text
);

create table public.attendance (
  id uuid primary key default gen_random_uuid(),
  shift_id uuid not null references public.shifts on delete cascade,
  checked_in_at timestamptz,
  checked_out_at timestamptz,
  method text,
  evidence jsonb,
  late_minutes int default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.attendance_corrections (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations on delete cascade,
  attendance_id uuid not null references public.attendance on delete cascade,
  corrected_at timestamptz not null,
  before_data jsonb not null,
  after_data jsonb not null,
  reason text not null,
  approved_by uuid references public.profiles,
  approved_at timestamptz,
  created_by uuid references public.profiles,
  created_at timestamptz not null default now()
);

create table public.break_records (
  id uuid primary key default gen_random_uuid(),
  shift_id uuid not null references public.shifts on delete cascade,
  started_at timestamptz not null,
  ended_at timestamptz,
  reason text
);

create table public.venue_zones (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations on delete cascade,
  venue_id uuid not null references public.venues on delete cascade,
  name text not null,
  zone_type text,
  position jsonb default '{}',
  capacity int,
  required_staff int default 1
);

create table public.staff_deployments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations on delete cascade,
  venue_id uuid not null references public.venues on delete cascade,
  shift_id uuid references public.shifts,
  staff_id uuid not null references public.staff_profiles on delete cascade,
  zone_id uuid references public.venue_zones,
  assigned_at timestamptz not null default now(),
  assigned_by uuid references public.profiles,
  status staff_status default 'scheduled'
);

create table public.task_templates (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations on delete cascade,
  name text not null,
  description text,
  template_type text,
  tasks jsonb not null default '[]',
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles
);

create table public.staff_tasks (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations on delete cascade,
  venue_id uuid not null references public.venues on delete cascade,
  night_session_id uuid references public.night_sessions,
  title text not null,
  description text,
  assigned_to uuid not null references public.staff_profiles on delete cascade,
  assigned_by uuid references public.profiles,
  department_id uuid references public.departments,
  priority task_priority default 'normal',
  due_at timestamptz,
  status task_status default 'pending',
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.task_evidence (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.staff_tasks on delete cascade,
  evidence_type text,
  storage_path text not null,
  uploaded_at timestamptz not null default now(),
  uploaded_by uuid references public.profiles,
  verified_by uuid references public.profiles,
  verified_at timestamptz
);

create table public.performance_metrics (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations on delete cascade,
  role_id uuid not null references public.staff_roles on delete cascade,
  metric_name text not null,
  metric_key text not null,
  description text,
  unit text,
  calculation_type text
);

create table public.performance_records (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations on delete cascade,
  staff_id uuid not null references public.staff_profiles on delete cascade,
  metric_id uuid references public.performance_metrics,
  metric_key text,
  value numeric(10,2),
  recorded_at timestamptz not null default now(),
  recorded_by uuid references public.profiles
);

create table public.payroll_periods (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations on delete cascade,
  venue_id uuid references public.venues,
  period_start date not null,
  period_end date not null,
  status text default 'open',
  locked_at timestamptz,
  locked_by uuid references public.profiles,
  created_at timestamptz not null default now(),
  unique(organization_id, period_start, period_end)
);

create table public.payroll_inputs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations on delete cascade,
  payroll_period_id uuid not null references public.payroll_periods on delete cascade,
  staff_id uuid not null references public.staff_profiles on delete cascade,
  scheduled_hours numeric(8,2) default 0,
  actual_hours numeric(8,2) default 0,
  break_deduction numeric(8,2) default 0,
  overtime_hours numeric(8,2) default 0,
  late_deduction numeric(8,2) default 0,
  shift_bonus numeric(14,2) default 0,
  event_bonus numeric(14,2) default 0,
  tips numeric(14,2) default 0,
  service_charge numeric(14,2) default 0,
  promoter_commission numeric(14,2) default 0,
  adjustments jsonb default '{}',
  approval_status text default 'pending',
  approved_by uuid references public.profiles,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.staff_assets (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations on delete cascade,
  asset_type text not null,
  asset_code text,
  description text,
  size text,
  quantity int default 1,
  status asset_status default 'available',
  created_at timestamptz not null default now()
);

create table public.asset_assignments (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null references public.staff_assets on delete cascade,
  staff_id uuid not null references public.staff_profiles on delete cascade,
  issued_at timestamptz not null default now(),
  issued_by uuid references public.profiles,
  returned_at timestamptz,
  returned_by uuid references public.profiles,
  condition_on_return text,
  damage_notes text,
  deposit_amount numeric(14,2)
);

create table public.training_courses (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations on delete cascade,
  name text not null,
  description text,
  duration_days int,
  required_for_roles jsonb default '[]',
  created_at timestamptz not null default now()
);

create table public.training_assignments (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.training_courses on delete cascade,
  staff_id uuid not null references public.staff_profiles on delete cascade,
  enrolled_at timestamptz not null default now(),
  enrolled_by uuid references public.profiles,
  started_at timestamptz,
  completed_at timestamptz,
  expires_at timestamptz,
  status training_status default 'not_started',
  notes text
);

create table public.staff_notifications (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations on delete cascade,
  staff_id uuid not null references public.staff_profiles on delete cascade,
  title text not null,
  body text,
  action_type text,
  action_url text,
  acknowledged_at timestamptz,
  created_at timestamptz not null default now()
);

-- ============ RLS POLICIES ============

alter table public.departments enable row level security;
alter table public.staff_roles enable row level security;
alter table public.staff_role_assignments enable row level security;
alter table public.staff_venue_assignments enable row level security;
alter table public.staff_skills enable row level security;
alter table public.staff_certifications enable row level security;
alter table public.staff_documents enable row level security;
alter table public.staff_availability enable row level security;
alter table public.staff_time_off enable row level security;
alter table public.shift_templates enable row level security;
alter table public.shift_acknowledgements enable row level security;
alter table public.attendance_corrections enable row level security;
alter table public.break_records enable row level security;
alter table public.venue_zones enable row level security;
alter table public.staff_deployments enable row level security;
alter table public.task_templates enable row level security;
alter table public.staff_tasks enable row level security;
alter table public.task_evidence enable row level security;
alter table public.performance_metrics enable row level security;
alter table public.performance_records enable row level security;
alter table public.payroll_periods enable row level security;
alter table public.payroll_inputs enable row level security;
alter table public.staff_assets enable row level security;
alter table public.asset_assignments enable row level security;
alter table public.training_courses enable row level security;
alter table public.training_assignments enable row level security;
alter table public.staff_notifications enable row level security;

-- Organization member access (base policy for all new tables)
create policy org_member_departments on public.departments for select using(public.is_org_member(organization_id));
create policy org_member_staff_roles on public.staff_roles for select using(public.is_org_member(organization_id));
create policy org_member_role_assignments on public.staff_role_assignments for select using(exists(select 1 from public.staff_profiles sp where sp.id=staff_id and public.is_org_member(sp.organization_id)));
create policy org_member_venue_assignments on public.staff_venue_assignments for select using(exists(select 1 from public.staff_profiles sp where sp.id=staff_id and public.is_org_member(sp.organization_id)));
create policy org_member_staff_skills on public.staff_skills for select using(exists(select 1 from public.staff_profiles sp where sp.id=staff_id and public.is_org_member(sp.organization_id)));
create policy org_member_staff_certifications on public.staff_certifications for select using(exists(select 1 from public.staff_profiles sp where sp.id=staff_id and public.is_org_member(sp.organization_id)));
create policy org_member_staff_documents on public.staff_documents for select using(exists(select 1 from public.staff_profiles sp where sp.id=staff_id and public.is_org_member(sp.organization_id)));
create policy org_member_staff_availability on public.staff_availability for select using(exists(select 1 from public.staff_profiles sp where sp.id=staff_id and public.is_org_member(sp.organization_id)));
create policy org_member_staff_time_off on public.staff_time_off for select using(public.is_org_member(organization_id));
create policy org_member_shift_templates on public.shift_templates for select using(public.is_org_member(organization_id));
create policy org_member_shift_acknowledgements on public.shift_acknowledgements for select using(exists(select 1 from public.shifts s where s.id=shift_id and public.is_org_member(s.organization_id)));
create policy org_member_attendance_corrections on public.attendance_corrections for select using(public.is_org_member(organization_id));
create policy org_member_break_records on public.break_records for select using(exists(select 1 from public.shifts s where s.id=shift_id and public.is_org_member(s.organization_id)));
create policy org_member_venue_zones on public.venue_zones for select using(public.is_org_member(organization_id));
create policy org_member_staff_deployments on public.staff_deployments for select using(public.is_org_member(organization_id));
create policy org_member_task_templates on public.task_templates for select using(public.is_org_member(organization_id));
create policy org_member_staff_tasks on public.staff_tasks for select using(public.is_org_member(organization_id));
create policy org_member_task_evidence on public.task_evidence for select using(exists(select 1 from public.staff_tasks st where st.id=task_id and public.is_org_member(st.organization_id)));
create policy org_member_performance_metrics on public.performance_metrics for select using(public.is_org_member(organization_id));
create policy org_member_performance_records on public.performance_records for select using(public.is_org_member(organization_id));
create policy org_member_payroll_periods on public.payroll_periods for select using(public.is_org_member(organization_id));
create policy org_member_payroll_inputs on public.payroll_inputs for select using(public.is_org_member(organization_id));
create policy org_member_staff_assets on public.staff_assets for select using(public.is_org_member(organization_id));
create policy org_member_asset_assignments on public.asset_assignments for select using(exists(select 1 from public.staff_assets sa where sa.id=asset_id and public.is_org_member(sa.organization_id)));
create policy org_member_training_courses on public.training_courses for select using(public.is_org_member(organization_id));
create policy org_member_training_assignments on public.training_assignments for select using(exists(select 1 from public.training_courses tc where tc.id=course_id and public.is_org_member(tc.organization_id)));
create policy org_member_staff_notifications on public.staff_notifications for select using(public.is_org_member(organization_id));

-- ============ INDEXES ============

create index idx_departments_org on public.departments(organization_id);
create index idx_staff_roles_org_dept on public.staff_roles(organization_id, department_id);
create index idx_staff_role_assignments_staff on public.staff_role_assignments(staff_id);
create index idx_staff_role_assignments_role on public.staff_role_assignments(role_id);
create index idx_staff_venue_assignments_staff on public.staff_venue_assignments(staff_id);
create index idx_staff_venue_assignments_venue on public.staff_venue_assignments(venue_id);
create index idx_staff_skills_staff on public.staff_skills(staff_id);
create index idx_staff_certifications_staff on public.staff_certifications(staff_id);
create index idx_staff_documents_staff on public.staff_documents(staff_id);
create index idx_staff_availability_staff on public.staff_availability(staff_id);
create index idx_staff_time_off_staff on public.staff_time_off(staff_id);
create index idx_staff_time_off_org on public.staff_time_off(organization_id);
create index idx_shift_templates_org on public.shift_templates(organization_id);
create index idx_shifts_org_venue on public.shifts(organization_id, venue_id);
create index idx_shifts_staff on public.shifts(staff_id);
create index idx_shifts_date on public.shifts(starts_at);
create index idx_shift_acks_shift on public.shift_acknowledgements(shift_id);
create index idx_shift_acks_staff on public.shift_acknowledgements(staff_id);
create index idx_attendance_shift on public.attendance(shift_id);
create index idx_corrections_org on public.attendance_corrections(organization_id);
create index idx_corrections_attendance on public.attendance_corrections(attendance_id);
create index idx_break_records_shift on public.break_records(shift_id);
create index idx_venue_zones_org_venue on public.venue_zones(organization_id, venue_id);
create index idx_staff_deployments_org_venue on public.staff_deployments(organization_id, venue_id);
create index idx_staff_deployments_staff on public.staff_deployments(staff_id);
create index idx_staff_deployments_zone on public.staff_deployments(zone_id);
create index idx_task_templates_org on public.task_templates(organization_id);
create index idx_staff_tasks_org_venue on public.staff_tasks(organization_id, venue_id);
create index idx_staff_tasks_assigned on public.staff_tasks(assigned_to);
create index idx_staff_tasks_dept on public.staff_tasks(department_id);
create index idx_task_evidence_task on public.task_evidence(task_id);
create index idx_performance_metrics_role on public.performance_metrics(role_id);
create index idx_performance_records_staff on public.performance_records(staff_id);
create index idx_performance_records_metric on public.performance_records(metric_id);
create index idx_payroll_periods_org on public.payroll_periods(organization_id);
create index idx_payroll_inputs_period on public.payroll_inputs(payroll_period_id);
create index idx_payroll_inputs_staff on public.payroll_inputs(staff_id);
create index idx_staff_assets_org on public.staff_assets(organization_id);
create index idx_asset_assignments_asset on public.asset_assignments(asset_id);
create index idx_asset_assignments_staff on public.asset_assignments(staff_id);
create index idx_training_courses_org on public.training_courses(organization_id);
create index idx_training_assignments_course on public.training_assignments(course_id);
create index idx_training_assignments_staff on public.training_assignments(staff_id);
create index idx_staff_notifications_staff on public.staff_notifications(staff_id);
create index idx_staff_notifications_org on public.staff_notifications(organization_id);
