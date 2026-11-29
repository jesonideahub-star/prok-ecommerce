alter table public.package_inclusions enable row level security;

drop policy if exists "Admins write package inclusions" on public.package_inclusions;
create policy "Admins write package inclusions" on public.package_inclusions
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

grant select on table public.package_inclusions to anon;
grant select, insert, update, delete on table public.package_inclusions to authenticated, service_role;
