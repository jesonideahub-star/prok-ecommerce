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
values
  (
    'training-card',
    'Barista Training',
    'Learn. Practice. Master.',
    'Enroll Now',
    '/training',
    '/images/training-hero.png',
    true,
    20
  ),
  (
    'coffee-card',
    'Marcafé',
    'Premium Italian roasted coffee for every cup.',
    'Explore Coffee',
    '/coffee',
    '/images/marcafe-roasted-beans.png',
    true,
    21
  ),
  (
    'news',
    'News & Events',
    'Latest news on the homepage',
    '',
    '/news-events',
    null,
    true,
    8
  )
on conflict (slug) do nothing;
