alter table public.home_screens
  add column if not exists background_color text not null default '#D7192D',
  add column if not exists text_color text not null default '#FFFFFF',
  add column if not exists overlay_color text not null default '#000000',
  add column if not exists overlay_opacity integer not null default 30,
  add column if not exists button_color text not null default '#A20D21';
