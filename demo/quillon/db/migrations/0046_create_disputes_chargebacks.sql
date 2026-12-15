-- 0046_create_disputes_chargebacks.sql
-- Author: d.de-vries · 2025-11-03
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table disputes.chargebacks (
  id uuid primary key default gen_random_uuid(),
  dispute_id uuid not null,
  network_ref varchar(40) not null,
  stage text not null check (stage in ('first_chargeback', 'representment', 'pre_arbitration', 'arbitration')),
  due_by date not null,
  status text not null check (status in ('pending', 'accepted', 'rejected')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index chargebacks_idem_uq on disputes.chargebacks (idempotency_key) where idempotency_key is not null;
create index chargebacks_created_idx on disputes.chargebacks (created_at desc, id desc) where deleted_at is null;
create index chargebacks_dispute_id_idx on disputes.chargebacks (dispute_id) where deleted_at is null;
create index chargebacks_status_idx on disputes.chargebacks (status) where deleted_at is null;
create trigger chargebacks_touch before update on disputes.chargebacks for each row execute function util.touch_updated_at();
