create table if not exists public.site_page_sections (
  id uuid primary key default gen_random_uuid(),
  page_slug text not null,
  title text not null default '',
  description text not null default '',
  image_src text,
  image_alt text not null default '',
  button_label text not null default '',
  button_href text not null default '',
  placement text not null default 'after'
    check (placement in ('before', 'after')),
  sort_order integer not null default 0,
  enabled boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists site_page_sections_page_order_idx
  on public.site_page_sections (page_slug, sort_order);

alter table public.site_page_sections enable row level security;

drop policy if exists "Public read enabled page sections"
  on public.site_page_sections;
create policy "Public read enabled page sections"
  on public.site_page_sections
  for select using (enabled = true);

drop policy if exists "Admins manage page sections"
  on public.site_page_sections;
create policy "Admins manage page sections"
  on public.site_page_sections
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

grant select on public.site_page_sections to anon, authenticated;
grant insert, update, delete on public.site_page_sections to authenticated;
