create table if not exists public.marcafe_hero_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  eyebrow text not null default 'PROKRATE COLLECTION',
  title text not null default 'Roasted Coffee Product',
  description text not null default 'Italian roasted beans and pods for espresso bars, offices, and home — packed for flavour, consistency, and a counter that looks the part.',
  background_start text not null default '#f6e8df'
    check (background_start ~ '^#[0-9A-Fa-f]{6}$'),
  background_end text not null default '#fff1f3'
    check (background_end ~ '^#[0-9A-Fa-f]{6}$'),
  text_color text not null default '#2b2118'
    check (text_color ~ '^#[0-9A-Fa-f]{6}$'),
  eyebrow_color text not null default '#d0122d'
    check (eyebrow_color ~ '^#[0-9A-Fa-f]{6}$'),
  left_image_src text not null default '',
  left_image_alt text not null default '',
  left_x numeric(5, 2) not null default 72,
  left_y numeric(5, 2) not null default 42,
  left_width numeric(5, 2) not null default 12,
  left_height numeric(5, 2) not null default 58,
  right_image_src text not null default '',
  right_image_alt text not null default '',
  right_x numeric(5, 2) not null default 84,
  right_y numeric(5, 2) not null default 2,
  right_width numeric(5, 2) not null default 14,
  right_height numeric(5, 2) not null default 96,
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (left_x >= 0 and left_x + left_width <= 100),
  check (left_y >= 0 and left_y + left_height <= 100),
  check (left_width >= 4 and left_height >= 4),
  check (right_x >= 0 and right_x + right_width <= 100),
  check (right_y >= 0 and right_y + right_height <= 100),
  check (right_width >= 4 and right_height >= 4)
);

create unique index if not exists marcafe_hero_templates_one_active_idx
  on public.marcafe_hero_templates (is_active)
  where is_active = true;

insert into public.marcafe_hero_templates (
  name,
  eyebrow,
  title,
  description,
  background_start,
  background_end,
  text_color,
  eyebrow_color,
  left_image_src,
  left_image_alt,
  left_x,
  left_y,
  left_width,
  left_height,
  right_image_src,
  right_image_alt,
  right_x,
  right_y,
  right_width,
  right_height,
  is_active
)
select
  'Default Coffee Hero',
  'PROKRATE COLLECTION',
  'Roasted Coffee Product',
  'Italian roasted beans and pods for espresso bars, offices, and home — packed for flavour, consistency, and a counter that looks the part.',
  '#f6e8df',
  '#fff1f3',
  '#2b2118',
  '#d0122d',
  '/images/hero-coffee-idillio.png',
  'Marcafé Idillio roasted coffee beans',
  72,
  42,
  12,
  58,
  '/images/hero-coffee-classico.png',
  'Caffè Bellini Espresso Grande',
  84,
  2,
  14,
  96,
  true
where not exists (
  select 1 from public.marcafe_hero_templates
);

alter table public.marcafe_hero_templates enable row level security;

drop policy if exists "Public read active Marcafe hero templates"
  on public.marcafe_hero_templates;
create policy "Public read active Marcafe hero templates"
  on public.marcafe_hero_templates
  for select using (is_active = true);

drop policy if exists "Admins manage Marcafe hero templates"
  on public.marcafe_hero_templates;
create policy "Admins manage Marcafe hero templates"
  on public.marcafe_hero_templates
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

grant select on public.marcafe_hero_templates to anon, authenticated;
grant insert, update, delete on public.marcafe_hero_templates to authenticated;
