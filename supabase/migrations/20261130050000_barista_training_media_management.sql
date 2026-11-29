begin;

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

commit;
