alter table public.brands enable row level security;

drop policy if exists "Public read brands" on public.brands;
create policy "Public read brands"
on public.brands
for select
using (true);

drop policy if exists "Admins write brands" on public.brands;
create policy "Admins write brands"
on public.brands
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

grant select on table public.brands to anon;
grant select, insert, update, delete on table public.brands to authenticated;
