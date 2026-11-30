create table if not exists public.page_hero_templates (
  id uuid primary key default gen_random_uuid(),
  page_slug text not null check (
    page_slug in (
      'about-us',
      'espresso-machines',
      'grinders',
      'flavours',
      'cleaning-solution',
      'training',
      'services',
      'news-events'
    )
  ),
  name text not null,
  content jsonb not null default '{}'::jsonb,
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists page_hero_templates_one_active_per_page_idx
  on public.page_hero_templates (page_slug)
  where is_active = true;

with page_defaults (
  page_slug,
  name,
  eyebrow,
  title,
  description,
  image_src,
  button_label,
  button_href
) as (
  values
    (
      'about-us',
      'Default About Us Hero',
      'ABOUT US',
      'Brewing Better Together',
      'Discover the people, purpose, and passion behind exceptional coffee experiences across the Philippines.',
      '/images/hero-beans.png',
      'Our Story',
      '#our-story'
    ),
    (
      'espresso-machines',
      'Default Espresso Machines Hero',
      'ESPRESSO MACHINES',
      'Precision. Performance. Exceptional Coffee.',
      'Discover our premium range of espresso machines from world-renowned brands, designed for cafes, restaurants, and coffee businesses.',
      '/images/espresso-machines-hero-modern.png',
      'Explore Our Machines',
      '#machine-products'
    ),
    (
      'grinders',
      'Default Grinders Hero',
      'COFFEE GRINDERS',
      'Perfect Coffee. Everywhere.',
      'Explore professional grinders built for consistent results at cafes, restaurants, offices, and home.',
      '/images/hero-grinder.png',
      'Shop Grinders',
      '#'
    ),
    (
      'flavours',
      'Default Flavours Hero',
      'CATCHER GOURMET',
      'Add a Touch of Delight.',
      'Enhance your coffee creations with our premium range of syrups, sauces, and powdered mixes.',
      '/images/syrup-caramel-2l-cutout.png',
      'Explore Our Flavours',
      '#our-flavours'
    ),
    (
      'cleaning-solution',
      'Default Cleaning Solution Hero',
      'CARE & MAINTENANCE',
      'Puly Caff Cleaning Solutions',
      'Professional espresso and grinder cleaning products to keep every machine tasting clean and running smoothly.',
      '/images/machine-services-hero.jpg',
      'Explore Cleaning Solutions',
      '#cleaning-products'
    ),
    (
      'training',
      'Default Barista Training Hero',
      'BARISTA TRAINING',
      'Learn the Craft. Brew with Confidence.',
      'Enhance your skills, master the craft, and serve the perfect cup with hands-on barista training.',
      '/images/training-hero.png',
      'Explore Training Courses',
      '#courses'
    ),
    (
      'services',
      'Default Services Hero',
      'SERVICE CENTER',
      'Your Partner in Every Brew.',
      'Comprehensive diagnostics, maintenance, repairs, and after-sales support for your coffee equipment.',
      '/images/services-banner.png',
      'Explore Our Services',
      '#services'
    ),
    (
      'news-events',
      'Default News & Events Hero',
      'PROKRATE INTERNATIONAL',
      'News & Events',
      'The latest stories, events, and updates from our coffee community.',
      '/images/news-events-hero.png',
      'Discover What’s New',
      '#news'
    )
),
seeded as (
  select
    page_slug,
    name,
    jsonb_build_object(
      'backgroundColor', '#fff1f3',
      'backgroundImage', image_src,
      'backgroundImageAlt', name,
      'overlayColor', '#fff5f2',
      'overlayOpacity', 55,
      'textColor', '#30231e',
      'accentColor', '#d0122d',
      'canvasElements', jsonb_build_array(
        jsonb_build_object(
          'id', 'eyebrow',
          'type', 'text',
          'content', eyebrow,
          'x', 5,
          'y', 12,
          'width', 58,
          'height', 10,
          'fontSize', 13,
          'color', '#b20f26',
          'fontFamily', 'sans',
          'fontWeight', 'bold',
          'align', 'left',
          'italic', false,
          'rotation', 0,
          'opacity', 100,
          'visible', true
        ),
        jsonb_build_object(
          'id', 'title',
          'type', 'text',
          'content', title,
          'x', 5,
          'y', 25,
          'width', 54,
          'height', 28,
          'fontSize', 48,
          'color', '#30231e',
          'fontFamily', 'serif',
          'fontWeight', 'bold',
          'align', 'left',
          'italic', false,
          'rotation', 0,
          'opacity', 100,
          'visible', true
        ),
        jsonb_build_object(
          'id', 'description',
          'type', 'text',
          'content', description,
          'x', 5,
          'y', 56,
          'width', 47,
          'height', 23,
          'fontSize', 16,
          'color', '#392d28',
          'fontFamily', 'sans',
          'fontWeight', 'normal',
          'align', 'left',
          'italic', false,
          'rotation', 0,
          'opacity', 100,
          'visible', true
        ),
        jsonb_build_object(
          'id', 'button',
          'type', 'button',
          'content', button_label,
          'href', button_href,
          'x', 5,
          'y', 83,
          'width', 28,
          'height', 13,
          'color', '#ffffff',
          'backgroundColor', '#d0122d',
          'rotation', 0,
          'opacity', 100,
          'visible', true
        )
      )
    ) as content
  from page_defaults
)
insert into public.page_hero_templates (page_slug, name, content, is_active)
select seeded.page_slug, seeded.name, seeded.content, true
from seeded
where not exists (
  select 1
  from public.page_hero_templates existing
  where existing.page_slug = seeded.page_slug
);

alter table public.page_hero_templates enable row level security;

drop policy if exists "Public read active page hero templates"
  on public.page_hero_templates;
create policy "Public read active page hero templates"
  on public.page_hero_templates
  for select using (is_active = true);

drop policy if exists "Admins manage page hero templates"
  on public.page_hero_templates;
create policy "Admins manage page hero templates"
  on public.page_hero_templates
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

grant select on public.page_hero_templates to anon, authenticated;
grant insert, update, delete on public.page_hero_templates to authenticated;
