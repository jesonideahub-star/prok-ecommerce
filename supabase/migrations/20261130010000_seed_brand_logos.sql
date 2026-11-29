insert into public.brands (name, slug, logo_src, sort_order)
values
  ('Catcher Gourmet', 'catcher-gourmet', '/images/brand-catcher-official.png', 1),
  ('Casadio', 'casadio', '/images/brand-casadio-official.png', 2),
  ('Eureka 1920', 'eureka-1920', '/images/brand-eureka-official.png', 3),
  ('Slayer', 'slayer', '/images/brand-slayer-official.png', 4),
  ('La Nuova Era', 'la-nuova-era', '/images/brand-lanuovaera-official.png', 5),
  ('Marcafé', 'marcafe', '/images/marcafe-logo.png', 6),
  ('puly CAFF', 'puly-caff', '/images/brand-pulycaff-official.png', 7),
  ('didiesse', 'didiesse', '/images/brand-didiesse-official.png', 8),
  ('BEOBE', 'beobe', '/images/brand-beobe.png', 9),
  ('WEGA', 'wega', '/images/brand-wega.png', 10),
  ('ORSA Drinks', 'orsa-drinks', '/images/brand-orsa-drinks.png', 11),
  ('TORQ Blender', 'torq-blender', '/images/brand-torq.png', 12)
on conflict (slug) do update
set
  logo_src = coalesce(nullif(btrim(public.brands.logo_src), ''), excluded.logo_src),
  sort_order = case
    when nullif(btrim(public.brands.logo_src), '') is null then excluded.sort_order
    else public.brands.sort_order
  end;
