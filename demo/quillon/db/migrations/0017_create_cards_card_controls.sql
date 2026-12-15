-- 0017_create_cards_card_controls.sql
-- Author: d.de-vries · 2025-12-20
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table cards.card_controls (
  id uuid primary key default gen_random_uuid(),
  card_id uuid not null,
  online_payments boolean not null default false,
  contactless boolean not null default false,
  atm_withdrawals boolean not null default false,
  abroad boolean not null default false,
  daily_spend_cents bigint not null,
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index card_controls_idem_uq on cards.card_controls (idempotency_key) where idempotency_key is not null;
create index card_controls_created_idx on cards.card_controls (created_at desc, id desc) where deleted_at is null;
create index card_controls_card_id_idx on cards.card_controls (card_id) where deleted_at is null;
create trigger card_controls_touch before update on cards.card_controls for each row execute function util.touch_updated_at();
