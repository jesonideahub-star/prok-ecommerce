update public.about_page_templates
set content = jsonb_set(
  jsonb_set(
    content,
    '{footer,logoImage}',
    to_jsonb('/images/PITCORP.png'::text),
    true
  ),
  '{footer,logoImageAlt}',
  to_jsonb('PITCORP'::text),
  true
)
where content #>> '{footer,logoImage}' = '/images/prokrate-international-logo.png';
