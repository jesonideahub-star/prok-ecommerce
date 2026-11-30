create table if not exists public.service_page_cards (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  bullets jsonb not null default '[]'::jsonb
    check (jsonb_typeof(bullets) = 'array'),
  image_src text not null default '',
  image_alt text not null default '',
  icon_key text not null default 'wrench'
    check (icon_key in ('cog', 'wrench', 'sparkles', 'headset')),
  href text not null default '#contact',
  placement text not null default 'services'
    check (placement in ('services', 'more')),
  sort_order integer not null default 0,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.service_page_cards (
  title,
  description,
  bullets,
  image_src,
  image_alt,
  icon_key,
  href,
  placement,
  sort_order
)
select seed.title,
       seed.description,
       seed.bullets::jsonb,
       seed.image_src,
       seed.image_alt,
       seed.icon_key,
       seed.href,
       seed.placement,
       seed.sort_order
from (
  values
    (
      'Diagnostics & Troubleshooting',
      'Comprehensive diagnostics and systematic troubleshooting for reported machine issues.',
      '["Systematic fault diagnosis", "Machine troubleshooting", "Repair recommendations"]',
      '/images/service-diagnostics.png',
      'Espresso machine components inspected for troubleshooting',
      'cog',
      '#contact',
      'services',
      0
    ),
    (
      'Boiler Reconditioning',
      'Thorough cleaning and complete overhaul of boilers, including all related components and fittings.',
      '["Thorough boiler cleaning", "Complete component and fitting overhaul"]',
      '/images/service-maintenance.png',
      'Espresso machine components disassembled for boiler reconditioning',
      'wrench',
      '#contact',
      'services',
      1
    ),
    (
      'Clean Solution Support',
      'Complete cleaning solutions and guidance for a safe and hygienic coffee setup.',
      '["Cleaning chemicals & tools", "Equipment cleaning guide", "Hygiene best practices"]',
      '/images/puly-caff-new.png',
      'Puly Caff professional coffee equipment cleaner',
      'sparkles',
      '/cleaning-solution',
      'services',
      2
    ),
    (
      'Water Softener Regeneration',
      'Inspection and testing of water hardness, vessel cleaning, and application of regeneration agents to restore optimal water quality for espresso machines.',
      '["Water hardness inspection and testing", "Vessel cleaning", "Regeneration for optimal water quality"]',
      '/images/machine-services-hero.jpg',
      'Espresso machine service technician inspecting equipment',
      'wrench',
      '#contact',
      'services',
      3
    ),
    (
      'Total Overhauling',
      'Complete machine restoration including descaling of calcium buildup, rust removal, chassis repainting, and polishing of stainless-steel body panels.',
      '["Calcium descaling and rust removal", "Chassis repainting", "Stainless-steel panel polishing"]',
      '/images/machine-services-hero.png',
      'Espresso machine undergoing complete restoration',
      'wrench',
      '#contact',
      'services',
      4
    ),
    (
      'After-Sales Support',
      'We’re here after your purchase—ongoing support whenever you need it.',
      '["Technical support", "Service & repairs", "Customer care"]',
      '/images/about-services.png',
      'Coffee equipment supported by Prokrate service specialists',
      'headset',
      '#contact',
      'services',
      5
    ),
    (
      'Diagnostics & Troubleshooting',
      'Comprehensive diagnostics and systematic troubleshooting for reported machine issues.',
      '[]',
      '/images/service-diagnostics.png',
      'Espresso machine components inspected for troubleshooting',
      'cog',
      '#contact',
      'more',
      0
    ),
    (
      'Total Overhauling',
      'Descaling, component rebuild, and full machine refurbishment.',
      '[]',
      '/images/machine-services-hero.png',
      'Espresso machine undergoing complete restoration',
      'wrench',
      '#contact',
      'more',
      1
    )
) as seed (
  title,
  description,
  bullets,
  image_src,
  image_alt,
  icon_key,
  href,
  placement,
  sort_order
)
where not exists (
  select 1 from public.service_page_cards
);

create index if not exists service_page_cards_visibility_order_idx
  on public.service_page_cards (enabled, placement, sort_order);

alter table public.service_page_cards enable row level security;

drop policy if exists "Public read enabled Services page cards"
  on public.service_page_cards;
create policy "Public read enabled Services page cards"
  on public.service_page_cards
  for select using (enabled = true);

drop policy if exists "Admins manage Services page cards"
  on public.service_page_cards;
create policy "Admins manage Services page cards"
  on public.service_page_cards
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

grant select on public.service_page_cards to anon, authenticated;
grant insert, update, delete on public.service_page_cards to authenticated;
