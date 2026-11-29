alter table public.products
  add column if not exists technical_specifications jsonb not null default '[]'::jsonb;
