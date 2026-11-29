begin;

create table if not exists public.navigation_menu_content (
  menu_key text primary key check (
    menu_key in ('brands', 'espresso-machines', 'grinders', 'coffee', 'flavours')
  ),
  content jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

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
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

grant select on table public.navigation_menu_content
to anon, authenticated, service_role;
grant insert, update, delete on table public.navigation_menu_content
to authenticated, service_role;

commit;
