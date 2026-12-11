alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.inventory_items enable row level security;

revoke all on public.categories, public.products, public.inventory_items, public.product_stock from anon;
revoke all on public.categories, public.products, public.inventory_items, public.product_stock from public;

grant usage on schema public to authenticated;
grant select, insert, update on public.categories to authenticated;
grant select, insert, update on public.products to authenticated;
grant select on public.inventory_items to authenticated;
grant select on public.product_stock to authenticated;

revoke delete on public.categories, public.products from authenticated;
revoke insert, update, delete on public.inventory_items from authenticated;

create policy categories_select_authenticated
  on public.categories for select to authenticated
  using (true);

create policy categories_insert_authenticated
  on public.categories for insert to authenticated
  with check (deleted_at is null);

create policy categories_update_authenticated
  on public.categories for update to authenticated
  using (true)
  with check (true);

create policy products_select_authenticated
  on public.products for select to authenticated
  using (true);

create policy products_insert_authenticated
  on public.products for insert to authenticated
  with check (deleted_at is null);

create policy products_update_authenticated
  on public.products for update to authenticated
  using (true)
  with check (true);

create policy inventory_items_select_authenticated
  on public.inventory_items for select to authenticated
  using (true);
