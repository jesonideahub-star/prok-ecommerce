insert into public.homepage_sections (
  slug,
  title,
  description,
  button_label,
  button_href,
  image_src,
  enabled,
  sort_order
)
values (
  'partner-cta',
  'Partner with Prokrate',
  'Experience the difference of working with the leading brands in the coffee industry.',
  'Contact Us',
  '/contact',
  '/images/about-latte.png',
  true,
  22
)
on conflict (slug) do nothing;
