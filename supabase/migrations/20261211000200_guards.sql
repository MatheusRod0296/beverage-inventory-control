create or replace function public.guard_category_soft_delete()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.deleted_at is not null and old.deleted_at is null then
    if exists (
      select 1
      from public.products
      where category_id = old.id
        and deleted_at is null
    ) then
      raise exception 'CATEGORY_HAS_PRODUCTS' using errcode = 'CT001';
    end if;
  end if;

  return new;
end;
$$;

create trigger categories_guard_soft_delete
  before update on public.categories
  for each row
  execute function public.guard_category_soft_delete();

create or replace function public.guard_product_category_active()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  category_deleted_at timestamptz;
begin
  select deleted_at
    into category_deleted_at
  from public.categories
  where id = new.category_id;

  if not found then
    raise exception 'CATEGORY_NOT_FOUND' using errcode = 'CT002';
  end if;

  if category_deleted_at is not null then
    raise exception 'CATEGORY_INACTIVE' using errcode = 'CT003';
  end if;

  return new;
end;
$$;

create trigger products_guard_category_active
  before insert or update of category_id on public.products
  for each row
  execute function public.guard_product_category_active();
