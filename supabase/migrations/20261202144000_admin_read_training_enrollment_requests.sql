alter table public.inquiries enable row level security;

drop policy if exists "Admins read training enrollment inquiries" on public.inquiries;
create policy "Admins read training enrollment inquiries" on public.inquiries
for select to authenticated
using (
  public.is_admin()
  and message like 'Barista training enrollment request%'
);

grant select on table public.inquiries to authenticated;
