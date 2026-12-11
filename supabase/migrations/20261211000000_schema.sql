create extension if not exists pgcrypto;

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  constraint categories_name_length check (char_length(btrim(name)) between 1 and 120),
  constraint categories_description_length check (description is null or char_length(description) <= 500)
);

create unique index categories_active_name_unique
  on public.categories (lower(btrim(name)))
  where deleted_at is null;

create table public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories (id),
  name text not null,
  description text,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  constraint products_name_length check (char_length(btrim(name)) between 1 and 120),
  constraint products_description_length check (description is null or char_length(description) <= 500)
);

create unique index products_active_name_unique
  on public.products (category_id, lower(btrim(name)))
  where deleted_at is null;

create index products_category_id_idx on public.products (category_id);

create table public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id),
  entry_date timestamptz not null default now(),
  active boolean not null default true,
  exit_date timestamptz,
  constraint inventory_items_exit_state check (
    (active and exit_date is null) or (not active and exit_date is not null)
  )
);

create index inventory_items_fifo_idx
  on public.inventory_items (product_id, active, entry_date, id);

create view public.product_stock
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
  count(i.id) filter (where i.active) as quantity_total
from public.products p
join public.categories c on c.id = p.category_id
left join public.inventory_items i on i.product_id = p.id
where p.deleted_at is null
  and c.deleted_at is null
group by p.id, c.name;
