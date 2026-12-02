create table if not exists public.news_images (
  id uuid primary key default gen_random_uuid(),
  file_name text not null,
  content_type text not null check (
    content_type in ('image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif')
  ),
  image_data bytea not null,
  byte_size integer not null check (byte_size > 0 and byte_size <= 52428800),
  created_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null
);

alter table public.news_images enable row level security;
revoke all on table public.news_images from anon, authenticated;

create index if not exists news_images_created_at_idx
  on public.news_images (created_at);
create index if not exists news_image_src_idx
  on public.news (image_src);

create or replace function public.store_news_image(
  p_file_name text,
  p_content_type text,
  p_image_data_base64 text
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_image_data bytea;
  v_image_id uuid;
begin
  if not public.is_admin() then
    raise exception 'Administrator access is required to upload news images.'
      using errcode = '42501';
  end if;

  if p_content_type is null
    or p_content_type not in ('image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif') then
    raise exception 'Upload a JPEG, PNG, WebP, AVIF, or GIF image.';
  end if;

  if p_file_name is null or length(p_file_name) = 0 or length(p_file_name) > 255 then
    raise exception 'Image file name must be between 1 and 255 characters.';
  end if;

  if p_image_data_base64 is null or length(p_image_data_base64) > 69905068 then
    raise exception 'News images cannot exceed 50 MB.';
  end if;

  v_image_data := decode(p_image_data_base64, 'base64');
  if octet_length(v_image_data) = 0 or octet_length(v_image_data) > 52428800 then
    raise exception 'News images must be larger than 0 bytes and no larger than 50 MB.';
  end if;

  delete from public.news_images image
  where image.created_at < now() - interval '24 hours'
    and not exists (
      select 1
      from public.news article
      where article.image_src = '/api/news-images/' || image.id::text
    );

  insert into public.news_images (file_name, content_type, image_data, byte_size, created_by)
  values (
    p_file_name,
    p_content_type,
    v_image_data,
    octet_length(v_image_data),
    auth.uid()
  )
  returning id into v_image_id;

  return v_image_id;
end;
$$;

create or replace function public.get_news_image(p_image_id uuid)
returns table (content_type text, image_base64 text)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select image.content_type, encode(image.image_data, 'base64')
  from public.news_images image
  where image.id = p_image_id
    and exists (
      select 1
      from public.news article
      where article.image_src = '/api/news-images/' || image.id::text
    )
  limit 1
$$;

create or replace function public.delete_replaced_news_image()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_old_src text;
  v_old_id uuid;
begin
  if tg_op = 'DELETE' then
    v_old_src := old.image_src;
  elsif old.image_src is distinct from new.image_src then
    v_old_src := old.image_src;
  end if;

  if v_old_src ~ '^/api/news-images/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' then
    v_old_id := substring(v_old_src from '^/api/news-images/([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})$')::uuid;
    delete from public.news_images image
    where image.id = v_old_id
      and not exists (
        select 1
        from public.news article
        where article.image_src = v_old_src
      );
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

drop trigger if exists news_image_cleanup on public.news;
create trigger news_image_cleanup
after update of image_src or delete on public.news
for each row execute function public.delete_replaced_news_image();

grant execute on function public.store_news_image(text, text, text)
  to authenticated, service_role;
grant execute on function public.get_news_image(uuid)
  to anon, authenticated, service_role;
revoke all on function public.store_news_image(text, text, text) from public, anon;
revoke all on function public.get_news_image(uuid) from public;
