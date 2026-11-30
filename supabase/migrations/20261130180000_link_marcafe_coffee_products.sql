update public.products as product
set brand_id = brand.id
from public.brands as brand
where brand.slug = 'marcafe'
  and product.brand_id is null
  and product.category = 'coffee'
  and (
    product.slug like 'marcafe-%'
    or product.slug in (
      'idillio',
      'miscela-speciale',
      'crema-bar-super',
      'diamante',
      'caffe-decaffeinato',
      'perla-nera-special',
      'cuor-di-caffe'
    )
    or product.image_src ilike '%marcafe%'
  );
