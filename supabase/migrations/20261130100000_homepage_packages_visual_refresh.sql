update public.homepage_sections
set title = 'More Value, More Savings',
    description = 'Find the best deals on our premium coffee bundles.',
    button_label = case
      when coalesce(button_label, '') = '' then 'Shop Bundles'
      else button_label
    end,
    button_href = case
      when coalesce(button_href, '') in ('', '/#packages') then '/espresso-machines'
      else button_href
    end
where slug = 'packages'
  and title = 'Package Deals'
  and description = 'Machine, grinder, training, and freebies';
