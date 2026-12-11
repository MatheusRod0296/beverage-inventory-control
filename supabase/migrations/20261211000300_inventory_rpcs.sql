create or replace function public.increase_stock(p_product_id uuid, p_quantity integer)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_product record;
  v_created integer;
begin
  if p_quantity is null or p_quantity <= 0 then
    raise exception 'QUANTITY_INVALID' using errcode = 'QT001';
  end if;

  select p.id,
         p.deleted_at as product_deleted_at,
         c.deleted_at as category_deleted_at
    into v_product
  from public.products p
  join public.categories c on c.id = p.category_id
  where p.id = p_product_id
  for update of p;

  if not found then
    raise exception 'PRODUCT_NOT_FOUND' using errcode = 'QT004';
  end if;

  if v_product.product_deleted_at is not null or v_product.category_deleted_at is not null then
    raise exception 'PRODUCT_INACTIVE' using errcode = 'QT002';
  end if;

  insert into public.inventory_items (product_id, entry_date, active)
  select p_product_id, now(), true
  from generate_series(1, p_quantity);

  get diagnostics v_created = row_count;
  return v_created;
end;
$$;

create or replace function public.decrease_stock(p_product_id uuid, p_quantity integer)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_product record;
  v_available integer;
  v_updated integer;
begin
  if p_quantity is null or p_quantity <= 0 then
    raise exception 'QUANTITY_INVALID' using errcode = 'QT001';
  end if;

  select p.id,
         p.deleted_at as product_deleted_at,
         c.deleted_at as category_deleted_at
    into v_product
  from public.products p
  join public.categories c on c.id = p.category_id
  where p.id = p_product_id
  for update of p;

  if not found then
    raise exception 'PRODUCT_NOT_FOUND' using errcode = 'QT004';
  end if;

  if v_product.product_deleted_at is not null or v_product.category_deleted_at is not null then
    raise exception 'PRODUCT_INACTIVE' using errcode = 'QT002';
  end if;

  select count(*)
    into v_available
  from public.inventory_items
  where product_id = p_product_id
    and active = true;

  if v_available < p_quantity then
    raise exception 'INSUFFICIENT_STOCK'
      using errcode = 'QT003',
            detail = v_available::text;
  end if;

  with fifo as (
    select id
    from public.inventory_items
    where product_id = p_product_id
      and active = true
    order by entry_date asc, id asc
    limit p_quantity
  )
  update public.inventory_items i
  set active = false,
      exit_date = now()
  from fifo
  where i.id = fifo.id;

  get diagnostics v_updated = row_count;

  if v_updated <> p_quantity then
    raise exception 'INVENTORY_STATE_CHANGED';
  end if;

  return v_updated;
end;
$$;

revoke all on function public.increase_stock(uuid, integer) from public;
revoke all on function public.decrease_stock(uuid, integer) from public;
revoke all on function public.increase_stock(uuid, integer) from anon;
revoke all on function public.decrease_stock(uuid, integer) from anon;

grant execute on function public.increase_stock(uuid, integer) to authenticated;
grant execute on function public.decrease_stock(uuid, integer) to authenticated;
