-- Warranty Registrations for CALVIN AATAMAKER
-- Admin/Staff can manage all registrations; owning customers can read their own.

create table if not exists public.warranty_registrations (
  id uuid primary key default gen_random_uuid(),
  registration_number text not null unique,
  order_id uuid not null references public.orders(id) on delete restrict,
  order_number text not null,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  serial_number text,
  customer_name text not null,
  email text,
  phone text not null,
  purchase_date date,
  status text not null default 'registered' check (status in ('registered', 'verified', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_warranty_unique_order_product
  on public.warranty_registrations (order_id, product_name);

create index if not exists idx_warranty_order_number
  on public.warranty_registrations (order_number);

alter table public.warranty_registrations enable row level security;

grant select on public.warranty_registrations to authenticated;
grant insert, update, delete on public.warranty_registrations to authenticated;
revoke all on public.warranty_registrations from anon;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'warranty_registrations'
      and policyname = 'Admins can manage all warranty registrations'
  ) then
    create policy "Admins can manage all warranty registrations"
      on public.warranty_registrations
      for all
      to authenticated
      using (public.is_admin())
      with check (public.is_admin());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'warranty_registrations'
      and policyname = 'Customers can read own warranty registrations'
  ) then
    create policy "Customers can read own warranty registrations"
      on public.warranty_registrations
      for select
      to authenticated
      using (
        exists (
          select 1 from public.orders o
          where o.id = order_id
            and o.customer_id = auth.uid()
        )
      );
  end if;
end $$;
