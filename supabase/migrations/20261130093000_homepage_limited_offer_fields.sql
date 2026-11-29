alter table public.homepage_sections
  add column if not exists eyebrow text,
  add column if not exists tagline text;

update public.homepage_sections
set eyebrow = coalesce(eyebrow, 'Limited Time Offer'),
    tagline = coalesce(tagline, E'Better Coffee,\nGreater Moments')
where slug = 'promo';
