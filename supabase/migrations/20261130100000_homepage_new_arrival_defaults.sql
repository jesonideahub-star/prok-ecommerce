update public.homepage_sections
set title = 'New Arrival Products',
    description = 'Explore our latest coffee products and equipment.'
where slug = 'new-arrival'
  and title = 'New Arrival'
  and description = 'Our most loved selections by coffee connoisseurs';
