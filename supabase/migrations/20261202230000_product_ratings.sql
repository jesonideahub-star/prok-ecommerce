alter table public.products
  add column if not exists review_rating numeric(2, 1) not null default 0
    check (review_rating between 0 and 5);

alter table public.products
  add column if not exists review_count integer not null default 0
    check (review_count >= 0);
