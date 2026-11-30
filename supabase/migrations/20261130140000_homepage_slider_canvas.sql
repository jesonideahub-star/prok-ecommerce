alter table public.home_screens
  add column if not exists canvas_elements jsonb not null default '[]'::jsonb;
