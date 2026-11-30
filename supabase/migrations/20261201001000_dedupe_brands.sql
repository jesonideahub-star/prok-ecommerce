create temporary table brand_identity_keys on commit drop as
with normalized as (
  select
    brands.id,
    brands.slug,
    brands.logo_src,
    brands.status,
    brands.sort_order,
    brands.created_at,
    case
      when regexp_replace(lower(btrim(brands.slug)), '[^a-z0-9]', '', 'g')
        in ('dediese', 'didiesse')
        then 'didiesse'
      else regexp_replace(lower(btrim(brands.slug)), '[^a-z0-9]', '', 'g')
    end as identity_key
  from public.brands as brands
)
select
  normalized.*,
  case
    when regexp_replace(lower(btrim(brands.name)), '[^a-z0-9]', '', 'g')
      in ('dediese', 'didiesse')
      then 'didiesse'
    else regexp_replace(lower(btrim(brands.name)), '[^a-z0-9]', '', 'g')
  end as name_key,
  case normalized.identity_key
    when 'pulycaff' then 'puly-caff'
    when 'didiesse' then 'didiesse'
    when 'beobe' then 'beobe'
    when 'wega' then 'wega'
    when 'orsadrinks' then 'orsa-drinks'
    when 'torqblender' then 'torq-blender'
    else null
  end as canonical_slug
from normalized
join public.brands as brands on brands.id = normalized.id;

create temporary table brand_merge_map on commit drop as
with recursive directed_edges(from_id, to_id) as (
  select left_brand.id, right_brand.id
  from brand_identity_keys as left_brand
  join brand_identity_keys as right_brand
    on left_brand.id <> right_brand.id
    and (
      (
        left_brand.name_key <> ''
        and left_brand.name_key in (right_brand.name_key, right_brand.identity_key)
      )
      or (
        left_brand.identity_key <> ''
        and left_brand.identity_key in (right_brand.name_key, right_brand.identity_key)
      )
    )
),
component_paths(root_id, member_id) as (
  select brand_identity_keys.id, brand_identity_keys.id
  from brand_identity_keys

  union

  select component_paths.root_id, directed_edges.to_id
  from component_paths
  join directed_edges on directed_edges.from_id = component_paths.member_id
),
component_ids as (
  select member_id, min(root_id::text)::uuid as component_id
  from component_paths
  group by member_id
),
ranked as (
  select
    brand_identity_keys.id,
    first_value(brand_identity_keys.id) over (
      partition by component_ids.component_id
      order by
        (
          brand_identity_keys.canonical_slug is not null
          and brand_identity_keys.slug = brand_identity_keys.canonical_slug
        ) desc,
        (nullif(btrim(brand_identity_keys.logo_src), '') is not null) desc,
        (brand_identity_keys.status = 'published') desc,
        brand_identity_keys.sort_order,
        brand_identity_keys.created_at,
        brand_identity_keys.id
    ) as keep_id
  from brand_identity_keys
  join component_ids on component_ids.member_id = brand_identity_keys.id
)
select ranked.id as source_id, ranked.keep_id
from ranked;

with merged as (
  select
    brand_merge_map.keep_id,
    (
      array_agg(
        nullif(btrim(brands.logo_src), '')
        order by (brands.id = brand_merge_map.keep_id) desc, brands.created_at
      ) filter (where nullif(btrim(brands.logo_src), '') is not null)
    )[1] as logo_src,
    (
      array_agg(
        nullif(btrim(brands.description), '')
        order by (brands.id = brand_merge_map.keep_id) desc, brands.created_at
      ) filter (where nullif(btrim(brands.description), '') is not null)
    )[1] as description,
    (
      array_agg(
        brands.media_id
        order by (brands.id = brand_merge_map.keep_id) desc, brands.created_at
      ) filter (where brands.media_id is not null)
    )[1] as media_id,
    bool_or(brands.featured) as featured,
    bool_or(brands.status = 'published') as published,
    min(brands.sort_order) as sort_order
  from brand_merge_map
  join public.brands as brands on brands.id = brand_merge_map.source_id
  group by brand_merge_map.keep_id
)
update public.brands as survivor
set
  logo_src = coalesce(merged.logo_src, survivor.logo_src),
  description = coalesce(merged.description, survivor.description),
  media_id = coalesce(merged.media_id, survivor.media_id),
  featured = coalesce(merged.featured, survivor.featured),
  status = case when merged.published then 'published' else survivor.status end,
  sort_order = merged.sort_order
from merged
where survivor.id = merged.keep_id;

update public.products as products
set brand_id = brand_merge_map.keep_id
from brand_merge_map
where products.brand_id = brand_merge_map.source_id
  and brand_merge_map.source_id <> brand_merge_map.keep_id;

update public.package_deals as package_deals
set brand_id = brand_merge_map.keep_id
from brand_merge_map
where package_deals.brand_id = brand_merge_map.source_id
  and brand_merge_map.source_id <> brand_merge_map.keep_id;

delete from public.brands as brands
using brand_merge_map
where brands.id = brand_merge_map.source_id
  and brand_merge_map.source_id <> brand_merge_map.keep_id;

create unique index if not exists brands_normalized_name_uidx
  on public.brands (
    (
      nullif(
        case
          when regexp_replace(lower(btrim(name)), '[^a-z0-9]', '', 'g')
            in ('dediese', 'didiesse')
            then 'didiesse'
          else regexp_replace(lower(btrim(name)), '[^a-z0-9]', '', 'g')
        end,
        ''
      )
    )
  );

create unique index if not exists brands_normalized_slug_uidx
  on public.brands (
    (
      nullif(
        case
          when regexp_replace(lower(btrim(slug)), '[^a-z0-9]', '', 'g')
            in ('dediese', 'didiesse')
            then 'didiesse'
          else regexp_replace(lower(btrim(slug)), '[^a-z0-9]', '', 'g')
        end,
        ''
      )
    )
  );
