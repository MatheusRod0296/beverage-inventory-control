create or replace function public.get_public_menu()
returns table (
  product_id uuid,
  name text,
  description text,
  price numeric(12, 2),
  category_id uuid,
  category_name text
)
language sql
stable
security definer
set search_path = public
as $$
  select
    p.id as product_id,
    p.name,
    p.description,
    p.price,
    c.id as category_id,
    c.name as category_name
  from public.products p
  join public.categories c on c.id = p.category_id
  where p.deleted_at is null
    and c.deleted_at is null
  order by c.name asc, p.name asc;
$$;

revoke all on function public.get_public_menu() from public;
revoke all on function public.get_public_menu() from anon;
grant execute on function public.get_public_menu() to anon, authenticated;
