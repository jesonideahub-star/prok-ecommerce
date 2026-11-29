begin;

alter table public.package_deals
  add column if not exists product_id uuid references public.products (id) on delete set null;

create index if not exists package_deals_product_id_idx
  on public.package_deals (product_id);

alter table public.package_deals enable row level security;

drop policy if exists "Admins write package deals" on public.package_deals;
create policy "Admins write package deals" on public.package_deals
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

grant select on table public.package_deals to anon;
grant select, insert, update, delete on table public.package_deals
to authenticated, service_role;

commit;
