insert into public.organizations(name,slug,settings) values ('Dubai Nightlife Group','dubai-nightlife-group','{"currency":"AED","timezone":"Asia/Dubai"}');
insert into public.venues(organization_id,name,slug,branding) select id,'ORA Club Dubai','ora','{"accent":"#d9ad61","theme":"champagne"}' from public.organizations where slug='dubai-nightlife-group';
insert into public.venues(organization_id,name,slug,branding) select id,'Avenue Club','avenue','{"accent":"#d64949","theme":"crimson"}' from public.organizations where slug='dubai-nightlife-group';
insert into public.venues(organization_id,name,slug,branding) select id,'Black Tape','black-tape','{"accent":"#c9cbd0","theme":"silver"}' from public.organizations where slug='dubai-nightlife-group';
