create table if not exists public.about_page_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  content jsonb not null default '{}'::jsonb,
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists about_page_templates_one_active_idx
  on public.about_page_templates (is_active)
  where is_active = true;

insert into public.about_page_templates (name, content, is_active)
select
  'Default About Us',
  $content${
    "theme": {
      "pageBackground": "#fff7ef",
      "textColor": "#30231e",
      "accentColor": "#d0122d",
      "cardBackground": "#ffffff",
      "lineColor": "#e6a1a0"
    },
    "hero": {
      "backgroundImage": "/images/hero-beans.png",
      "backgroundImageAlt": "Freshly brewed coffee and roasted coffee beans",
      "overlayColor": "#fff5f2",
      "overlayOpacity": 84,
      "canvasElements": [
        {
          "id": "eyebrow",
          "type": "text",
          "content": "ABOUT US",
          "x": 5,
          "y": 13,
          "width": 52,
          "height": 10,
          "fontSize": 13,
          "color": "#b20f26",
          "fontFamily": "sans",
          "fontWeight": "bold",
          "align": "left",
          "italic": false,
          "rotation": 0,
          "opacity": 100,
          "visible": true
        },
        {
          "id": "title",
          "type": "text",
          "content": "Brewing Better",
          "x": 5,
          "y": 22,
          "width": 60,
          "height": 25,
          "fontSize": 46,
          "color": "#30231e",
          "fontFamily": "serif",
          "fontWeight": "bold",
          "align": "left",
          "italic": false,
          "rotation": 0,
          "opacity": 100,
          "visible": true
        },
        {
          "id": "title-emphasis",
          "type": "text",
          "content": "Together",
          "x": 5,
          "y": 43,
          "width": 60,
          "height": 25,
          "fontSize": 52,
          "color": "#d0122d",
          "fontFamily": "serif",
          "fontWeight": "bold",
          "align": "left",
          "italic": true,
          "rotation": 0,
          "opacity": 100,
          "visible": true
        },
        {
          "id": "description",
          "type": "text",
          "content": "At Prokrate Trading Corporation, we’re passionate about coffee and committed to bringing the world’s finest brands and solutions to cafés, restaurants, and coffee lovers across the Philippines.",
          "x": 5,
          "y": 68,
          "width": 56,
          "height": 18,
          "fontSize": 13,
          "color": "#392d28",
          "fontFamily": "sans",
          "fontWeight": "normal",
          "align": "left",
          "italic": false,
          "rotation": 0,
          "opacity": 100,
          "visible": true
        },
        {
          "id": "story-button",
          "type": "button",
          "content": "Our Story",
          "href": "#our-story",
          "x": 5,
          "y": 86,
          "width": 22,
          "height": 14,
          "color": "#ffffff",
          "backgroundColor": "#d0122d",
          "rotation": 0,
          "opacity": 100,
          "visible": true
        }
      ]
    },
    "company": {
      "label": "About Our Company",
      "title": "Prokrate International Trading Corporation",
      "body": "Prokrate International Trading Corporation is committed to providing exceptional coffee experiences by offering comprehensive solutions for coffee aficionados and businesses. With an unparalleled selection of high-quality coffee machines, grinders, specialty beans, flavorful gourmet sauces, and state-of-the-art barista tools, We cater to the diverse needs of our clientele.",
      "image": "/images/hero-slayer-barista.png",
      "imageAlt": "Barista preparing coffee at a cafe"
    },
    "essentials": {
      "label": "Your Coffee Essentials in One Stop",
      "description": "Prokrate International Trading Corporation is committed to providing exceptional coffee experiences by offering comprehensive solutions for coffee aficionados and businesses. With an unparalleled selection of high-quality coffee machines, grinders, specialty beans, flavorful gourmet sauces, and state-of-the-art barista tools, We cater to the diverse needs of our clientele.",
      "items": [
        { "label": "Coffee Machines", "icon": "coffee", "href": "/espresso-machines" },
        { "label": "Grinders", "icon": "wrench", "href": "/grinders" },
        { "label": "Specialty Beans", "icon": "package", "href": "/coffee" },
        { "label": "Gourmet Sauces", "icon": "utensils", "href": "/flavours" },
        { "label": "Barista Tools", "icon": "shopping-bag", "href": "/training" }
      ]
    },
    "mission": {
      "label": "Our Mission",
      "items": [
        "Intends to become a recognized distributor of specialty beverages and beverage-related supplies and services to coffee houses and espresso stands throughout Mindanao and will cover the whole Philippines in the next two years.",
        "Prokrate plans to develop strong relationships with key customers so we will be viewed as indispensable partners, rather than just another supplier. We will work closely with each customer to recommend product assortment unique for their retail base, appropriate stocking levels, pricing as well as promotional ideas and material to increase sales.",
        "Prokrate will seek out and work with the manufacturers we represent to deliver the most innovative and exciting products possible to the customers we serve. We are not only selling product, we are selling service."
      ]
    },
    "objectives": {
      "label": "Our Objectives",
      "items": [
        "Implement a rewards and referral program to retain at least 80% of existing customers and increase repeat purchases by 25% within the next 12 months.",
        "Introduce new beverage/machine products and expand brand presence through partnerships with at least 50 new cafés, restaurants, and resellers nationwide.",
        "Launch a franchise or dealership model, targeting the opening of 10 new partner branches in key cities across the Philippines within the next two years."
      ]
    },
    "featureImage": {
      "src": "/images/about-latte.png",
      "alt": "Latte art in a freshly poured coffee"
    },
    "footer": {
      "logoImage": "/images/prokrate-international-logo.png",
      "logoImageAlt": "Prokrate International Trading Corporation",
      "statement": "Exceptional Coffee Experiences. Anytime. Anywhere.",
      "tagline": "Good coffee. Greater possibilities."
    }
  }$content$::jsonb,
  true
where not exists (
  select 1 from public.about_page_templates
);

alter table public.about_page_templates enable row level security;

drop policy if exists "Public read active About Us templates"
  on public.about_page_templates;
create policy "Public read active About Us templates"
  on public.about_page_templates
  for select using (is_active = true);

drop policy if exists "Admins manage About Us templates"
  on public.about_page_templates;
create policy "Admins manage About Us templates"
  on public.about_page_templates
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

grant select on public.about_page_templates to anon, authenticated;
grant insert, update, delete on public.about_page_templates to authenticated;
