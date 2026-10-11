-- ============ ORGANIZATION ============
insert into public.organizations(name,slug,settings)
values ('W&W Lounge Facilities Management LLC','w-and-w','{"currency":"AED","timezone":"Asia/Dubai"}')
on conflict(slug) do nothing;

-- ============ VENUES ============
insert into public.venues(organization_id,name,slug,timezone,currency,branding)
select id,'ORA Club Dubai','ora','Asia/Dubai','AED','{"accent":"#d9ad61","theme":"champagne"}'
from public.organizations where slug='w-and-w'
on conflict(organization_id,slug) do nothing;

insert into public.venues(organization_id,name,slug,timezone,currency,branding)
select id,'Avenue Club','avenue','Asia/Dubai','AED','{"accent":"#d64949","theme":"crimson"}'
from public.organizations where slug='w-and-w'
on conflict(organization_id,slug) do nothing;

insert into public.venues(organization_id,name,slug,timezone,currency,branding)
select id,'Black Tape','black-tape','Asia/Dubai','AED','{"accent":"#c9cbd0","theme":"silver"}'
from public.organizations where slug='w-and-w'
on conflict(organization_id,slug) do nothing;

-- ============ BRANDING ============
insert into public.organization_branding(organization_id,display_name,short_name,primary_logo_path,mark_logo_path,accent,secondary_attribution)
select id,'W&W Lounge Facilities Management LLC','W&W','/logos/Main/ww-logo-transparent-3d.png','/logos/extracted-logos/03-gold-monogram.png','#d8aa55','Powered by NightOps OS'
from public.organizations where slug='w-and-w'
on conflict(organization_id) do nothing;

insert into public.venue_branding(venue_id,display_name,short_code,logo_path,accent,theme)
select id,'ORA Club Dubai','ORA','/logos/venues/ora.webp.png','#d9ad61','champagne' from public.venues where slug='ora'
on conflict(venue_id) do nothing;

insert into public.venue_branding(venue_id,display_name,short_code,logo_path,accent,theme)
select id,'Avenue Club','AVE','/logos/extracted-logos/02-avenue-club.png','#d64949','crimson' from public.venues where slug='avenue'
on conflict(venue_id) do nothing;

insert into public.venue_branding(venue_id,display_name,short_code,logo_path,accent,theme)
select id,'Black Tape','BT','/logos/extracted-logos/01-tape-dubai.png','#c9cbd0','silver' from public.venues where slug='black-tape'
on conflict(venue_id) do nothing;

-- ============ ROLES (19 total: 5 org-tier + 12 venue-tier + 2 shared) ============
insert into public.roles(key,scope,label,description,requires_mfa,is_system) values
-- Organization-tier roles
('platform_owner','organization','Platform Owner','Full system access across all properties, all organizations',true,true),
('organization_owner','organization','Organization Owner','Full W&W group management',true,true),
('group_executive','organization','Group Executive','Strategic planning and financial oversight',true,true),
('finance_controller','organization','Finance Controller','Financial records and reporting',true,true),
('auditor','organization','Auditor','Audit and compliance',false,true),
-- Venue-tier roles
('general_manager','venue','General Manager','Complete venue management and operations',true,true),
('duty_manager','venue','Duty Manager','Evening/night operations management',true,true),
('supervisor','venue','Supervisor','Section supervision and quality control',false,true),
('department_head','venue','Department Head','Department operations and staff management',false,true),
('finance','venue','Finance','Venue financial records and reconciliation',true,true),
('hr','venue','HR','Human resources and staff records',true,true),
('staff_member','venue','Staff Member','General staff access',false,true),
('promoter','venue','Promoter','Guest acquisition and promotion',false,true)
on conflict(key) do nothing;

-- ============ PERMISSIONS ============
insert into public.permissions(key,category,description) values
-- Organization permissions
('organization.manage','organization','Manage organization settings'),
('members.manage','organization','Manage organization members and roles'),
('invitations.manage','organization','Invite and manage user invitations'),
('branding.manage','organization','Manage organization branding'),
('audit.view','organization','View audit logs'),
('roles.manage','organization','Manage roles and permissions'),
-- Venue permissions
('venue.manage','venue','Manage venue settings'),
('venue.members.manage','venue','Manage venue staff'),
('reservations.read','venue','View reservations'),
('reservations.write','venue','Create and modify reservations'),
('floor.read','venue','View floor and tables'),
('floor.write','venue','Manage floor and tables'),
('staff.manage','venue','Manage staff'),
('incidents.manage','venue','Manage incidents'),
('incidents.view','venue','View incidents'),
('approval.view','venue','View approvals'),
('approval.decide','venue','Approve/reject requests'),
('reports.view','venue','View reports'),
('finance.view','venue','View financial data'),
('finance.approve','venue','Approve financial transactions'),
('guests.read','venue','View guest data'),
('guests.write','venue','Create and modify guests'),
('social.manage','venue','Manage social media'),
('integrations.manage','venue','Manage integrations'),
('settings.manage','venue','Manage venue settings')
on conflict(key) do nothing;

-- ============ ROLE-PERMISSION MAPPINGS ============
-- Platform Owner: all permissions
insert into public.role_permissions(role_id,permission_id)
select r.id,p.id from public.roles r,public.permissions p
where r.key='platform_owner' and p.key in (
  'organization.manage','members.manage','invitations.manage','branding.manage','audit.view','roles.manage',
  'venue.manage','venue.members.manage','reservations.read','reservations.write','floor.read','floor.write',
  'staff.manage','incidents.manage','incidents.view','approval.view','approval.decide','reports.view',
  'finance.view','finance.approve','guests.read','guests.write','social.manage','integrations.manage','settings.manage'
)
on conflict do nothing;

-- Organization Owner: all org + venue permissions (acts as implicit general manager for all venues)
insert into public.role_permissions(role_id,permission_id)
select r.id,p.id from public.roles r,public.permissions p
where r.key='organization_owner' and p.key in (
  'organization.manage','members.manage','invitations.manage','branding.manage','audit.view','roles.manage',
  'venue.manage','venue.members.manage','reservations.read','reservations.write','floor.read','floor.write',
  'staff.manage','incidents.manage','incidents.view','approval.view','approval.decide','reports.view',
  'finance.view','finance.approve','guests.read','guests.write','social.manage','integrations.manage','settings.manage'
)
on conflict do nothing;

-- Group Executive: org oversight + venue read/report
insert into public.role_permissions(role_id,permission_id)
select r.id,p.id from public.roles r,public.permissions p
where r.key='group_executive' and p.key in (
  'members.manage','invitations.manage','audit.view','reports.view',
  'reservations.read','floor.read','incidents.view','approval.view','finance.view','guests.read'
)
on conflict do nothing;

-- Finance Controller: financial permissions only
insert into public.role_permissions(role_id,permission_id)
select r.id,p.id from public.roles r,public.permissions p
where r.key='finance_controller' and p.key in (
  'finance.view','finance.approve','reports.view','audit.view'
)
on conflict do nothing;

-- Auditor: read-only audit access
insert into public.role_permissions(role_id,permission_id)
select r.id,p.id from public.roles r,public.permissions p
where r.key='auditor' and p.key in (
  'audit.view','reports.view'
)
on conflict do nothing;

-- General Manager: full venue management
insert into public.role_permissions(role_id,permission_id)
select r.id,p.id from public.roles r,public.permissions p
where r.key='general_manager' and p.key in (
  'venue.manage','venue.members.manage','reservations.read','reservations.write','floor.read','floor.write',
  'staff.manage','incidents.manage','incidents.view','approval.view','approval.decide','reports.view',
  'finance.view','finance.approve','guests.read','guests.write','social.manage','integrations.manage','settings.manage'
)
on conflict do nothing;

-- Duty Manager: operations management
insert into public.role_permissions(role_id,permission_id)
select r.id,p.id from public.roles r,public.permissions p
where r.key='duty_manager' and p.key in (
  'reservations.read','reservations.write','floor.read','floor.write','staff.manage',
  'incidents.manage','incidents.view','approval.view','guests.read','guests.write'
)
on conflict do nothing;

-- Supervisor: section supervision
insert into public.role_permissions(role_id,permission_id)
select r.id,p.id from public.roles r,public.permissions p
where r.key='supervisor' and p.key in (
  'reservations.read','floor.read','incidents.view','guests.read'
)
on conflict do nothing;

-- Department Head: department operations
insert into public.role_permissions(role_id,permission_id)
select r.id,p.id from public.roles r,public.permissions p
where r.key='department_head' and p.key in (
  'staff.manage','reservations.read','incidents.view','guests.read'
)
on conflict do nothing;

-- Finance: venue financial access
insert into public.role_permissions(role_id,permission_id)
select r.id,p.id from public.roles r,public.permissions p
where r.key='finance' and p.key in (
  'finance.view','finance.approve','reports.view'
)
on conflict do nothing;

-- HR: staff records
insert into public.role_permissions(role_id,permission_id)
select r.id,p.id from public.roles r,public.permissions p
where r.key='hr' and p.key in (
  'staff.manage','guests.read'
)
on conflict do nothing;

-- Staff Member: basic access
insert into public.role_permissions(role_id,permission_id)
select r.id,p.id from public.roles r,public.permissions p
where r.key='staff_member' and p.key in (
  'reservations.read','floor.read','incidents.view','guests.read'
)
on conflict do nothing;

-- Promoter: guest and social access
insert into public.role_permissions(role_id,permission_id)
select r.id,p.id from public.roles r,public.permissions p
where r.key='promoter' and p.key in (
  'guests.read','guests.write','social.manage','reports.view'
)
on conflict do nothing;
