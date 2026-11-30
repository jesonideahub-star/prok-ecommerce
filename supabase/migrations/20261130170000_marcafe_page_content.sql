create table if not exists public.marcafe_page_settings (
  id text primary key default 'coffee' check (id = 'coffee'),
  shop_heading text not null default 'Shop Roasted Coffee Beans',
  shop_caption text not null default 'Choose beans or pods',
  updated_at timestamptz not null default now()
);

insert into public.marcafe_page_settings (id, shop_heading, shop_caption)
values ('coffee', 'Shop Roasted Coffee Beans', 'Choose beans or pods')
on conflict (id) do nothing;

create table if not exists public.marcafe_page_cards (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug in ('beans', 'pods')),
  title text not null,
  caption text not null default '',
  image_src text not null default '',
  image_alt text not null default '',
  overlay text not null default 'white' check (overlay in ('accent', 'white')),
  sort_order integer not null default 0,
  enabled boolean not null default true,
  created_at timestamptz not null default now()
);

insert into public.marcafe_page_cards (
  slug, title, caption, image_src, image_alt, overlay, sort_order
)
values
  (
    'beans',
    'Roasted Coffee Beans',
    'Evaluate coffee from Restaurant dinning experience >',
    '/images/marcafe-roasted-beans.png',
    'Marcafé roasted coffee beans beside a grinder',
    'accent',
    0
  ),
  (
    'pods',
    'Pods',
    'Fuel productivity delight on your office >',
    '/images/marcafe-pods.png',
    'Marcafé coffee pods with a cup of coffee',
    'white',
    1
  )
on conflict (slug) do nothing;

alter table public.marcafe_page_settings enable row level security;
alter table public.marcafe_page_cards enable row level security;

drop policy if exists "Public read Marcafe page settings"
  on public.marcafe_page_settings;
create policy "Public read Marcafe page settings"
  on public.marcafe_page_settings
  for select using (true);

drop policy if exists "Admins manage Marcafe page settings"
  on public.marcafe_page_settings;
create policy "Admins manage Marcafe page settings"
  on public.marcafe_page_settings
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Public read enabled Marcafe page cards"
  on public.marcafe_page_cards;
create policy "Public read enabled Marcafe page cards"
  on public.marcafe_page_cards
  for select using (enabled = true);

drop policy if exists "Admins manage Marcafe page cards"
  on public.marcafe_page_cards;
create policy "Admins manage Marcafe page cards"
  on public.marcafe_page_cards
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

grant select on public.marcafe_page_settings to anon, authenticated;
grant insert, update, delete on public.marcafe_page_settings to authenticated;
grant select on public.marcafe_page_cards to anon, authenticated;
grant insert, update, delete on public.marcafe_page_cards to authenticated;
