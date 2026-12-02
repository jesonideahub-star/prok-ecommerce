-- Admin CMS: paste this entire file into
-- https://supabase.com/dashboard/project/xmehubjlmawiuaaaqqcm/sql/new
-- then click Run.
-- Admin CMS: media library, extended catalog, services, events, orders
create extension if not exists "pgcrypto";

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_users where user_id = auth.uid()
  );
$$;

create or replace function public.claim_first_admin()
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    return false;
  end if;
  if exists (select 1 from public.admin_users) then
    return exists (select 1 from public.admin_users where user_id = auth.uid());
  end if;
  insert into public.admin_users (user_id, email)
  select id, coalesce(email, '') from auth.users where id = auth.uid();
  return true;
end;
$$;

grant execute on function public.is_admin() to anon, authenticated, service_role;
grant execute on function public.claim_first_admin() to authenticated, service_role;

create table if not exists public.media (
  id uuid primary key default gen_random_uuid(),
  file_name text not null,
  storage_path text not null unique,
  alt text,
  assigned_to text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  kind text not null default 'product',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.brands add column if not exists description text;
alter table public.brands add column if not exists status text not null default 'published';
alter table public.brands add column if not exists featured boolean not null default false;
alter table public.brands add column if not exists media_id uuid references public.media (id) on delete set null;

insert into public.brands (name, slug, logo_src, sort_order)
values
  ('Catcher Gourmet', 'catcher-gourmet', '/images/brand-catcher-official.png', 1),
  ('Casadio', 'casadio', '/images/brand-casadio-official.png', 2),
  ('Eureka 1920', 'eureka-1920', '/images/brand-eureka-official.png', 3),
  ('Slayer', 'slayer', '/images/brand-slayer-official.png', 4),
  ('La Nuova Era', 'la-nuova-era', '/images/brand-lanuovaera-official.png', 5),
  ('Marcafé', 'marcafe', '/images/marcafe-logo.png', 6),
  ('puly CAFF', 'puly-caff', '/images/brand-pulycaff-official.png', 7),
  ('didiesse', 'didiesse', '/images/brand-didiesse-official.png', 8),
  ('BEOBE', 'beobe', '/images/brand-beobe.png', 9),
  ('WEGA', 'wega', '/images/brand-wega.png', 10),
  ('ORSA Drinks', 'orsa-drinks', '/images/brand-orsa-drinks.png', 11),
  ('TORQ Blender', 'torq-blender', '/images/brand-torq.png', 12)
on conflict (slug) do update
set
  logo_src = coalesce(nullif(btrim(public.brands.logo_src), ''), excluded.logo_src),
  sort_order = case
    when nullif(btrim(public.brands.logo_src), '') is null then excluded.sort_order
    else public.brands.sort_order
  end;

alter table public.products drop constraint if exists products_category_check;
alter table public.products alter column image_src drop not null;
alter table public.products add column if not exists description text;
alter table public.products add column if not exists technical_specifications jsonb not null default '[]'::jsonb;
alter table public.products add column if not exists sku text;
alter table public.products add column if not exists sale_price numeric(12, 2);
alter table public.products add column if not exists stock integer not null default 0;
alter table public.products add column if not exists status text not null default 'published';
alter table public.products add column if not exists media_id uuid references public.media (id) on delete set null;
alter table public.products add column if not exists review_rating numeric(2, 1) not null default 0
  check (review_rating between 0 and 5);
alter table public.products add column if not exists review_count integer not null default 0
  check (review_count >= 0);

alter table public.package_deals
  add column if not exists product_id uuid references public.products (id) on delete set null;

create index if not exists package_deals_product_id_idx
  on public.package_deals (product_id);

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  media_id uuid references public.media (id) on delete set null,
  image_src text not null,
  alt text,
  is_primary boolean not null default false,
  sort_order integer not null default 0
);

create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  name text not null,
  sku text,
  size text,
  color text,
  option_label text,
  price numeric(12, 2),
  stock integer not null default 0,
  image_src text,
  sort_order integer not null default 0
);

alter table public.product_variants
  add column if not exists catalog_files jsonb not null default '[]'::jsonb;

alter table public.hero_slides add column if not exists subtitle text;
alter table public.hero_slides add column if not exists eyebrow text;
alter table public.hero_slides add column if not exists button_label text default 'Shop Now';
alter table public.hero_slides add column if not exists button_href text default '/espresso-machines';
alter table public.hero_slides add column if not exists enabled boolean not null default true;
alter table public.hero_slides add column if not exists media_id uuid references public.media (id) on delete set null;

update public.hero_slides
set eyebrow = 'Premium Quality',
    subtitle = 'Elevate your coffee experience with the finest brands and professional equipment.',
    button_label = 'Shop the Collection',
    button_href = '/coffee'
where title = 'Premium Coffee Collection';

create table if not exists public.home_screens (
  id bigint generated by default as identity primary key,
  number integer,
  link text,
  text text,
  eyebrow text,
  title text not null default '',
  subtitle text,
  image_src text not null default '',
  alt text not null default '',
  fit text not null default 'cover' check (fit in ('cover', 'contain')),
  button_label text,
  button_href text,
  enabled boolean not null default true,
  sort_order integer not null default 0,
  background_color text not null default '#D7192D',
  text_color text not null default '#FFFFFF',
  overlay_color text not null default '#000000',
  overlay_opacity integer not null default 30,
  button_color text not null default '#A20D21',
  canvas_elements jsonb not null default '[]'::jsonb,
  media_id uuid references public.media (id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.home_screens add column if not exists number integer;
alter table public.home_screens add column if not exists link text;
alter table public.home_screens add column if not exists text text;
alter table public.home_screens add column if not exists eyebrow text;
alter table public.home_screens add column if not exists title text not null default '';
alter table public.home_screens add column if not exists subtitle text;
alter table public.home_screens add column if not exists image_src text not null default '';
alter table public.home_screens add column if not exists alt text not null default '';
alter table public.home_screens add column if not exists fit text not null default 'cover';
alter table public.home_screens add column if not exists button_label text;
alter table public.home_screens add column if not exists button_href text;
alter table public.home_screens add column if not exists enabled boolean not null default true;
alter table public.home_screens add column if not exists sort_order integer not null default 0;
alter table public.home_screens add column if not exists background_color text not null default '#D7192D';
alter table public.home_screens add column if not exists text_color text not null default '#FFFFFF';
alter table public.home_screens add column if not exists overlay_color text not null default '#000000';
alter table public.home_screens add column if not exists overlay_opacity integer not null default 30;
alter table public.home_screens add column if not exists button_color text not null default '#A20D21';
alter table public.home_screens add column if not exists canvas_elements jsonb not null default '[]'::jsonb;
alter table public.home_screens add column if not exists media_id uuid references public.media (id) on delete set null;
alter table public.home_screens add column if not exists created_at timestamptz not null default now();

create index if not exists home_screens_sort_order_idx
  on public.home_screens (sort_order);

insert into public.home_screens (
  number,
  link,
  eyebrow,
  title,
  subtitle,
  image_src,
  alt,
  fit,
  button_label,
  button_href,
  enabled,
  sort_order,
  media_id,
  created_at
)
select
  slides.sort_order,
  slides.button_href,
  slides.eyebrow,
  slides.title,
  slides.subtitle,
  slides.image_src,
  slides.alt,
  slides.fit,
  slides.button_label,
  slides.button_href,
  slides.enabled,
  slides.sort_order,
  slides.media_id,
  slides.created_at
from public.hero_slides as slides
where not exists (
  select 1
  from public.home_screens
  where home_screens.title = slides.title
    and home_screens.image_src = slides.image_src
);

create table if not exists public.homepage_sections (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text,
  eyebrow text,
  description text,
  button_label text,
  button_href text,
  tagline text,
  image_src text,
  media_id uuid references public.media (id) on delete set null,
  enabled boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.homepage_sections add column if not exists eyebrow text;
alter table public.homepage_sections add column if not exists tagline text;

create table if not exists public.navigation_menu_content (
  menu_key text primary key check (
    menu_key in ('brands', 'espresso-machines', 'grinders', 'coffee', 'flavours')
  ),
  content jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  price numeric(12, 2),
  image_src text,
  media_id uuid references public.media (id) on delete set null,
  category text,
  status text not null default 'published',
  featured boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.training_courses add column if not exists category text;
alter table public.training_courses add column if not exists price numeric(12, 2);
alter table public.training_courses add column if not exists duration text;
alter table public.training_courses add column if not exists schedule text;
alter table public.training_courses add column if not exists instructor text;
alter table public.training_courses add column if not exists location text;
alter table public.training_courses add column if not exists status text not null default 'published';
alter table public.training_courses add column if not exists featured boolean not null default false;
alter table public.training_courses add column if not exists overview text;
alter table public.training_courses add column if not exists requirements text;
alter table public.training_courses add column if not exists learning_outcomes text;
alter table public.training_courses add column if not exists enrollment_href text;
alter table public.training_courses add column if not exists contact_info text;
alter table public.training_courses add column if not exists media_id uuid references public.media (id) on delete set null;

alter table public.news add column if not exists content text;
alter table public.news add column if not exists category text;
alter table public.news add column if not exists author text;
alter table public.news add column if not exists published_at date;
alter table public.news add column if not exists status text not null default 'published';
alter table public.news add column if not exists media_id uuid references public.media (id) on delete set null;

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  image_src text,
  media_id uuid references public.media (id) on delete set null,
  event_date date,
  start_time text,
  end_time text,
  location text,
  category text,
  registration_href text,
  status text not null default 'published',
  featured boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.contact_details (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  value text not null,
  kind text not null default 'other'
    check (kind in ('address', 'phone', 'email', 'office_hours', 'website', 'other')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  name text,
  email text,
  phone text,
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references public.customers (id) on delete set null,
  status text not null default 'pending',
  total numeric(12, 2) not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  name text not null,
  quantity integer not null default 1,
  price numeric(12, 2) not null default 0
);

insert into public.categories (name, slug, kind, sort_order)
values
  ('Espresso Machines', 'espresso_machine', 'product', 1),
  ('Grinders', 'grinder', 'product', 2),
  ('Coffee', 'coffee', 'product', 3),
  ('Flavours', 'flavour', 'product', 4)
on conflict (slug) do nothing;

insert into public.homepage_sections (slug, title, description, button_label, button_href, image_src, enabled, sort_order)
values
  ('featured', 'Featured', 'Audience tiles and featured machines', '', '', null, true, 1),
  ('gallery', 'Product Gallery', 'Featured products on the homepage', '', '', null, true, 2),
  ('new-arrival', 'New Arrival Products', 'Explore our latest coffee products and equipment.', '', '', null, true, 3),
  ('value-props', 'Value Props', 'Why customers choose Prokrate', '', '', '/images/training-hero.png', true, 4),
  ('packages', 'More Value, More Savings', 'Find the best deals on our premium coffee bundles.', 'Shop Bundles', '/espresso-machines', null, true, 5),
  ('top-seller', 'Top Seller', 'Best-selling products', '', '', null, true, 6),
  ('services', 'Machine Services', 'Internationally trained specialists for espresso machines and grinders', 'View services', '/services', '/images/machine-services-hero.png', true, 7),
  ('news', 'News & Events', 'Latest news on the homepage', '', '/news-events', null, true, 8),
  ('brands', 'Brands', 'Brand logos on the homepage', '', '/brands', null, true, 9),
  ('hero', 'Homepage Hero', 'Homepage hero carousel', '', '', null, true, 10),
  ('audience-hotel', 'Hotel', 'Coffee solutions for every guest.', 'Explore', '/espresso-machines?use=hotel', '/images/for-hotel.png', true, 11),
  ('audience-restaurant', 'Restaurant', 'Complete dining solutions.', 'Explore', '/espresso-machines?use=restaurant', '/images/journeyman-cafe-supplied-3.jpg', true, 12),
  ('audience-home', 'Home', 'Bring café-quality coffee home.', 'Explore', '/espresso-machines?use=home', '/images/for-home.png', true, 13),
  ('audience-office', 'Office', 'Coffee for your team''s workday.', 'Explore', '/espresso-machines?use=office', '/images/for-office.png', true, 14),
  ('audience-cafe', 'Café', 'Premium coffee blends.', 'Explore', '/coffee', '/images/cafe-interior.png', true, 15),
  ('trust-premium', 'Premium Brands', 'Trusted worldwide', '', '', null, true, 15),
  ('trust-delivery', 'Fast Delivery', 'Across the Philippines', '', '', null, true, 16),
  ('trust-support', 'Expert Support', 'Always here to help', '', '', null, true, 17),
  ('trust-secure', 'Secure Shopping', 'Shop with confidence', '', '', null, true, 18),
  ('promo', 'Get 20% OFF', 'On selected coffee products', 'Shop the Deal', '/coffee', '/images/marcafe-roasted-beans.png', true, 19),
  ('training-card', 'Barista Training', 'Learn. Practice. Master.', 'Enroll Now', '/training', '/images/training-hero.png', true, 20),
  ('coffee-card', 'Marcafé', 'Premium Italian roasted coffee for every cup.', 'Explore Coffee', '/coffee', '/images/marcafe-roasted-beans.png', true, 21),
  ('partner-cta', 'Partner with Prokrate', 'Experience the difference of working with the leading brands in the coffee industry.', 'Contact Us', '/contact', '/images/about-latte.png', true, 22)
on conflict (slug) do nothing;

update public.homepage_sections
set eyebrow = coalesce(eyebrow, 'Limited Time Offer'),
    tagline = coalesce(tagline, E'Better Coffee,\nGreater Moments')
where slug = 'promo';

insert into public.services (name, slug, description, image_src, category, status, featured, sort_order)
values
  ('Diagnostics & Troubleshooting', 'diagnostics', 'Comprehensive diagnostics and systematic troubleshooting for reported machine issues.', '/images/service-diagnostics.png', 'workshop', 'published', true, 1),
  ('Preventive Maintenance', 'preventive-maintenance', 'Scheduled servicing and genuine parts to keep espresso machines and grinders running with less downtime.', '/images/service-maintenance.png', 'workshop', 'published', true, 2)
on conflict (slug) do nothing;

insert into public.events (title, description, image_src, event_date, location, category, status, featured, sort_order)
select 'WOFEX Mindanao 2025',
  'Prokrate International met café owners, chefs, and hotel buyers on the WOFEX floor.',
  '/images/news-wofex-mindanao.png',
  '2025-01-01',
  'Mindanao',
  'Trade Show',
  'published',
  true,
  1
where not exists (select 1 from public.events where title = 'WOFEX Mindanao 2025');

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

alter table public.admin_users enable row level security;
alter table public.media enable row level security;
alter table public.categories enable row level security;
alter table public.product_images enable row level security;
alter table public.product_variants enable row level security;
alter table public.home_screens enable row level security;
alter table public.homepage_sections enable row level security;
alter table public.services enable row level security;
alter table public.events enable row level security;
alter table public.contact_details enable row level security;
alter table public.customers enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

drop policy if exists "Admins read admin users" on public.admin_users;
create policy "Admins read admin users" on public.admin_users
for select to authenticated using (public.is_admin() or user_id = auth.uid());

drop policy if exists "Admins write admin users" on public.admin_users;
create policy "Admins write admin users" on public.admin_users
for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read media" on public.media;
create policy "Public read media" on public.media for select using (true);
drop policy if exists "Admins write media" on public.media;
create policy "Admins write media" on public.media
for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read categories" on public.categories;
create policy "Public read categories" on public.categories for select using (true);
drop policy if exists "Admins write categories" on public.categories;
create policy "Admins write categories" on public.categories
for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read product images" on public.product_images;
create policy "Public read product images" on public.product_images for select using (true);
drop policy if exists "Admins write product images" on public.product_images;
create policy "Admins write product images" on public.product_images
for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read product variants" on public.product_variants;
create policy "Public read product variants" on public.product_variants for select using (true);
drop policy if exists "Admins write product variants" on public.product_variants;
create policy "Admins write product variants" on public.product_variants
for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read homepage sections" on public.homepage_sections;
create policy "Public read homepage sections" on public.homepage_sections for select using (true);
drop policy if exists "Admins write homepage sections" on public.homepage_sections;
create policy "Admins write homepage sections" on public.homepage_sections
for all to authenticated using (public.is_admin()) with check (public.is_admin());

alter table public.navigation_menu_content enable row level security;
drop policy if exists "Public read navigation menu content"
  on public.navigation_menu_content;
create policy "Public read navigation menu content"
on public.navigation_menu_content
for select using (true);
drop policy if exists "Admins write navigation menu content"
  on public.navigation_menu_content;
create policy "Admins write navigation menu content"
on public.navigation_menu_content
for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read home screens" on public.home_screens;
create policy "Public read home screens" on public.home_screens for select using (true);
drop policy if exists "Admins write home screens" on public.home_screens;
create policy "Admins write home screens" on public.home_screens
for all to authenticated using (public.is_admin()) with check (public.is_admin());

do $$
begin
  if exists (
    select 1
    from pg_publication
    where pubname = 'supabase_realtime'
  ) and not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'home_screens'
  ) then
    execute 'alter publication supabase_realtime add table public.home_screens';
  end if;
end
$$;

drop policy if exists "Public read services" on public.services;
create policy "Public read services" on public.services for select using (true);
drop policy if exists "Admins write services" on public.services;
create policy "Admins write services" on public.services
for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read events" on public.events;
create policy "Public read events" on public.events for select using (true);
drop policy if exists "Admins write events" on public.events;
create policy "Admins write events" on public.events
for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read contact details" on public.contact_details;
create policy "Public read contact details" on public.contact_details
for select using (true);
drop policy if exists "Admins manage contact details" on public.contact_details;
create policy "Admins manage contact details" on public.contact_details
for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins read customers" on public.customers;
create policy "Admins read customers" on public.customers
for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins read orders" on public.orders;
create policy "Admins read orders" on public.orders
for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins read order items" on public.order_items;
create policy "Admins read order items" on public.order_items
for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins write brands" on public.brands;
create policy "Admins write brands" on public.brands
for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select on table public.brands to anon;
grant select, insert, update, delete on table public.brands to authenticated;

drop policy if exists "Admins write products" on public.products;
create policy "Admins write products" on public.products
for all to authenticated using (public.is_admin()) with check (public.is_admin());

alter table public.package_deals enable row level security;
drop policy if exists "Admins write package deals" on public.package_deals;
create policy "Admins write package deals" on public.package_deals
for all to authenticated using (public.is_admin()) with check (public.is_admin());

alter table public.package_inclusions enable row level security;
drop policy if exists "Admins write package inclusions" on public.package_inclusions;
create policy "Admins write package inclusions" on public.package_inclusions
for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins write hero slides" on public.hero_slides;
create policy "Admins write hero slides" on public.hero_slides
for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins write news" on public.news;
create policy "Admins write news" on public.news
for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins write training" on public.training_courses;
create policy "Admins write training" on public.training_courses
for all to authenticated using (public.is_admin()) with check (public.is_admin());

alter table public.inquiries enable row level security;

drop policy if exists "Admins read training enrollment inquiries" on public.inquiries;
create policy "Admins read training enrollment inquiries" on public.inquiries
for select to authenticated
using (
  public.is_admin()
  and message like 'Barista training enrollment request%'
);

grant select on table public.inquiries to authenticated;

grant select, insert, update, delete on table
  public.admin_users,
  public.media,
  public.categories,
  public.package_deals,
  public.package_inclusions,
  public.product_images,
  public.product_variants,
  public.home_screens,
  public.homepage_sections,
  public.navigation_menu_content,
  public.services,
  public.events,
  public.contact_details,
  public.customers,
  public.orders,
  public.order_items
to authenticated, service_role;

grant select on table
  public.media,
  public.categories,
  public.package_deals,
  public.package_inclusions,
  public.product_images,
  public.product_variants,
  public.home_screens,
  public.homepage_sections,
  public.navigation_menu_content,
  public.services,
  public.events,
  public.contact_details
to anon;

grant insert, update, delete on table
  public.brands,
  public.products,
  public.package_deals,
  public.navigation_menu_content,
  public.hero_slides,
  public.news,
  public.training_courses
to authenticated, service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'images',
  'images',
  true,
  15728640,
  array['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/svg+xml', 'image/avif']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Admins upload images" on storage.objects;
create policy "Admins upload images"
on storage.objects
for insert to authenticated
with check (bucket_id = 'images' and public.is_admin());

drop policy if exists "Admins update images" on storage.objects;
create policy "Admins update images"
on storage.objects
for update to authenticated
using (bucket_id = 'images' and public.is_admin())
with check (bucket_id = 'images' and public.is_admin());

drop policy if exists "Admins delete images" on storage.objects;
create policy "Admins delete images"
on storage.objects
for delete to authenticated
using (bucket_id = 'images' and public.is_admin());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'homepage-media',
  'homepage-media',
  true,
  52428800,
  array['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/svg+xml', 'image/avif']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public read homepage media" on storage.objects;
create policy "Public read homepage media"
on storage.objects
for select
using (bucket_id = 'homepage-media');

drop policy if exists "Admins upload homepage media" on storage.objects;
create policy "Admins upload homepage media"
on storage.objects
for insert to authenticated
with check (bucket_id = 'homepage-media' and public.is_admin());

drop policy if exists "Admins update homepage media" on storage.objects;
create policy "Admins update homepage media"
on storage.objects
for update to authenticated
using (bucket_id = 'homepage-media' and public.is_admin())
with check (bucket_id = 'homepage-media' and public.is_admin());

drop policy if exists "Admins delete homepage media" on storage.objects;
create policy "Admins delete homepage media"
on storage.objects
for delete to authenticated
using (bucket_id = 'homepage-media' and public.is_admin());

drop policy if exists "Admins upload barista training images" on storage.objects;
create policy "Admins upload barista training images"
on storage.objects
for insert to authenticated
with check (bucket_id = 'Barista_Training' and public.is_admin());

drop policy if exists "Admins list barista training media" on storage.objects;
create policy "Admins list barista training media"
on storage.objects
for select to authenticated
using (bucket_id = 'Barista_Training' and public.is_admin());

drop policy if exists "Admins update barista training media" on storage.objects;
create policy "Admins update barista training media"
on storage.objects
for update to authenticated
using (bucket_id = 'Barista_Training' and public.is_admin())
with check (bucket_id = 'Barista_Training' and public.is_admin());

drop policy if exists "Admins delete barista training media" on storage.objects;
create policy "Admins delete barista training media"
on storage.objects
for delete to authenticated
using (bucket_id = 'Barista_Training' and public.is_admin());

update storage.buckets
set allowed_mime_types = case
  when allowed_mime_types is null then null
  else array(
    select distinct allowed_type
    from unnest(
      allowed_mime_types || array[
        'video/mp4',
        'video/webm',
        'video/quicktime',
        'video/ogg',
        'video/x-matroska',
        'video/x-msvideo'
      ]::text[]
    ) as allowed_types(allowed_type)
    order by allowed_type
  )
end
where id = 'Barista_Training';

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-catalogs',
  'product-catalogs',
  true,
  52428800,
  array['application/pdf']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public read product catalogs" on storage.objects;
create policy "Public read product catalogs"
on storage.objects
for select
using (bucket_id = 'product-catalogs');

drop policy if exists "Admins upload product catalogs" on storage.objects;
create policy "Admins upload product catalogs"
on storage.objects
for insert to authenticated
with check (bucket_id = 'product-catalogs' and public.is_admin());

drop policy if exists "Admins delete product catalogs" on storage.objects;
create policy "Admins delete product catalogs"
on storage.objects
for delete to authenticated
using (bucket_id = 'product-catalogs' and public.is_admin());
