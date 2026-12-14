-- Hierarchical Categories (Main Category -> Subcategory -> Products)
-- Preserves all existing category IDs, slugs, and product assignments.

alter table public.categories
  add column if not exists parent_id uuid references public.categories(id) on delete restrict,
  add column if not exists seo_title text,
  add column if not exists seo_description text;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'categories_not_self_parent'
  ) then
    alter table public.categories
      add constraint categories_not_self_parent
      check (parent_id is null or parent_id <> id);
  end if;
end $$;

create index if not exists idx_categories_parent_sort
  on public.categories (parent_id, sort_order, name);
