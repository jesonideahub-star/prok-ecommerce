alter table public.marcafe_hero_templates
  add column if not exists canvas_elements jsonb not null default '[]'::jsonb;

update public.marcafe_hero_templates
set canvas_elements = jsonb_build_array(
  jsonb_build_object(
    'id', 'eyebrow',
    'type', 'text',
    'role', 'eyebrow',
    'content', eyebrow,
    'x', 5,
    'y', 12,
    'width', 58,
    'height', 12,
    'fontSize', 13,
    'color', eyebrow_color,
    'fontFamily', 'sans',
    'fontWeight', 'bold',
    'align', 'left',
    'rotation', 0,
    'opacity', 100,
    'visible', true
  ),
  jsonb_build_object(
    'id', 'title',
    'type', 'text',
    'role', 'title',
    'content', title,
    'x', 5,
    'y', 27,
    'width', 60,
    'height', 26,
    'fontSize', 52,
    'color', text_color,
    'fontFamily', 'serif',
    'fontWeight', 'bold',
    'align', 'left',
    'rotation', 0,
    'opacity', 100,
    'visible', true
  ),
  jsonb_build_object(
    'id', 'description',
    'type', 'text',
    'role', 'description',
    'content', description,
    'x', 5,
    'y', 56,
    'width', 58,
    'height', 28,
    'fontSize', 17,
    'color', text_color,
    'fontFamily', 'sans',
    'fontWeight', 'normal',
    'align', 'left',
    'rotation', 0,
    'opacity', 100,
    'visible', true
  ),
  jsonb_build_object(
    'id', 'left-image',
    'type', 'image',
    'src', left_image_src,
    'alt', left_image_alt,
    'x', left_x,
    'y', left_y,
    'width', left_width,
    'height', left_height,
    'fit', 'contain',
    'rotation', 0,
    'opacity', 100,
    'visible', true
  ),
  jsonb_build_object(
    'id', 'right-image',
    'type', 'image',
    'src', right_image_src,
    'alt', right_image_alt,
    'x', right_x,
    'y', right_y,
    'width', right_width,
    'height', right_height,
    'fit', 'contain',
    'rotation', 0,
    'opacity', 100,
    'visible', true
  )
)
where canvas_elements = '[]'::jsonb;
