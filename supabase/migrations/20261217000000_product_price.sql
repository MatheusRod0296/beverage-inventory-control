alter table public.products
  add column price numeric(12, 2) not null default 0,
  add constraint products_price_non_negative check (price >= 0);

create or replace view public.product_stock
  with (security_invoker = true)
as
select
  p.id,
  p.category_id,
  p.name,
  p.description,
  p.deleted_at,
  p.created_at,
  c.name as category_name,
  count(i.id) filter (where i.active) as quantity_total,
  p.price
from public.products p
join public.categories c on c.id = p.category_id
left join public.inventory_items i on i.product_id = p.id
where p.deleted_at is null
  and c.deleted_at is null
group by p.id, c.name;
