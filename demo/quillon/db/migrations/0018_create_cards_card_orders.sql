-- 0018_create_cards_card_orders.sql
-- Author: d.de-vries · 2025-07-03
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table cards.card_orders (
  id uuid primary key default gen_random_uuid(),
  card_id uuid not null,
  address_id uuid not null,
  carrier text not null check (carrier in ('dhl', 'postnl', 'deutsche_post')),
  tracking_number varchar(40),
  status text not null check (status in ('requested', 'produced', 'shipped', 'delivered', 'returned')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index card_orders_idem_uq on cards.card_orders (idempotency_key) where idempotency_key is not null;
create index card_orders_created_idx on cards.card_orders (created_at desc, id desc) where deleted_at is null;
create index card_orders_card_id_idx on cards.card_orders (card_id) where deleted_at is null;
create index card_orders_address_id_idx on cards.card_orders (address_id) where deleted_at is null;
create index card_orders_status_idx on cards.card_orders (status) where deleted_at is null;
create trigger card_orders_touch before update on cards.card_orders for each row execute function util.touch_updated_at();
