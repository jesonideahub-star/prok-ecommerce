create table if not exists public.contact_details (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  value text not null,
  kind text not null default 'other'
    check (kind in ('address', 'phone', 'email', 'office_hours', 'website', 'other')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

insert into public.contact_details (label, value, kind, sort_order)
select seed.label, seed.value, seed.kind, seed.sort_order
from (
  values
    (
      'Office address',
      'Unit 112 GF Goldwin Bldg., Quirino Avenue, Davao City, Philippines',
      'address',
      10
    ),
    ('Landline', '082-322 3478', 'phone', 20),
    ('Mobile', '0917 703 1653', 'phone', 30),
    ('Email', 'info@prokrate.com', 'email', 40),
    ('Office hours', 'Contact us for current office hours.', 'office_hours', 50)
) as seed(label, value, kind, sort_order)
where not exists (
  select 1
  from public.contact_details existing
  where existing.kind = seed.kind
    and existing.label = seed.label
);

alter table public.contact_details enable row level security;

drop policy if exists "Public read contact details" on public.contact_details;
create policy "Public read contact details"
  on public.contact_details
  for select using (true);

drop policy if exists "Admins manage contact details" on public.contact_details;
create policy "Admins manage contact details"
  on public.contact_details
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

grant select on public.contact_details to anon;
grant select, insert, update, delete on public.contact_details to authenticated, service_role;
