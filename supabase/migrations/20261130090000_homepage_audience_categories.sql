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
  ('audience-hotel', 'Hotel', 'Coffee solutions for every guest.', 'Explore', '/espresso-machines?use=hotel', '/images/for-hotel.png', true, 11),
  ('audience-home', 'Home', 'Bring café-quality coffee home.', 'Explore', '/espresso-machines?use=home', '/images/for-home.png', true, 13),
  ('audience-office', 'Office', 'Coffee for your team''s workday.', 'Explore', '/espresso-machines?use=office', '/images/for-office.png', true, 14)
on conflict (slug) do nothing;
