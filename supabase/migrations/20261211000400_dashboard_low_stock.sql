create or replace view public.low_stock_movements
  with (security_invoker = true)
as
select
  ps.id,
  ps.name,
  ps.category_id,
  ps.category_name,
  ps.quantity_total,
  max(i.exit_date) as last_exit_date
from public.product_stock ps
join public.inventory_items i
  on i.product_id = ps.id
 and i.exit_date >= now() - interval '24 hours'
group by ps.id, ps.name, ps.category_id, ps.category_name, ps.quantity_total;

create index inventory_items_recent_exit_idx
  on public.inventory_items (exit_date)
  where exit_date is not null;

revoke all on public.low_stock_movements from anon;
revoke all on public.low_stock_movements from public;
grant select on public.low_stock_movements to authenticated;
