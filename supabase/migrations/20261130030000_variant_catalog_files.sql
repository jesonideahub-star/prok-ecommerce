begin;

alter table public.product_variants
  add column if not exists catalog_files jsonb not null default '[]'::jsonb;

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

commit;
