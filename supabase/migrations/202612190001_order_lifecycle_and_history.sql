-- Order Lifecycle, Shipment Tracking & Append-Only Status History Audit Trail
-- Preserves all existing orders, order_items, and payment records.

alter table public.orders
  drop constraint if exists orders_order_status_check;

alter table public.orders
  add constraint orders_order_status_check
  check (
    order_status in (
      'pending',
      'order_placed',
      'confirmed',
      'artwork_review',
      'processing',
      'in_production',
      'ready_for_dispatch',
      'shipped',
      'dispatched',
      'delivered',
      'cancelled'
    )
  );

alter table public.orders
  add column if not exists courier_name text,
  add column if not exists tracking_number text,
  add column if not exists tracking_url text,
  add column if not exists dispatched_at timestamptz,
  add column if not exists delivered_at timestamptz,
  add column if not exists cancelled_at timestamptz,
  add column if not exists cancellation_reason text;

create table if not exists public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete restrict,
  previous_status text,
  new_status text not null,
  changed_by uuid references auth.users(id) on delete set null,
  changed_by_email text,
  internal_note text,
  customer_message text,
  cancellation_reason text,
  idempotency_key text,
  created_at timestamptz not null default now()
);

create index if not exists idx_order_status_history_order_created
  on public.order_status_history (order_id, created_at desc);

create unique index if not exists idx_order_status_history_idempotency
  on public.order_status_history (order_id, idempotency_key)
  where idempotency_key is not null;

alter table public.order_status_history enable row level security;

grant select, insert on public.order_status_history to authenticated;
revoke all on public.order_status_history from anon;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'order_status_history'
      and policyname = 'Admins can read all order status history'
  ) then
    create policy "Admins can read all order status history"
      on public.order_status_history
      for select
      to authenticated
      using (public.is_admin());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'order_status_history'
      and policyname = 'Admins can insert order status history'
  ) then
    create policy "Admins can insert order status history"
      on public.order_status_history
      for insert
      to authenticated
      with check (public.is_admin());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'order_status_history'
      and policyname = 'Customers can read own order status history'
  ) then
    create policy "Customers can read own order status history"
      on public.order_status_history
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
