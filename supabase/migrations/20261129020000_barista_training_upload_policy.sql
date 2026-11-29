drop policy if exists "Admins upload barista training images" on storage.objects;
create policy "Admins upload barista training images"
on storage.objects
for insert to authenticated
with check (bucket_id = 'Barista_Training' and public.is_admin());
