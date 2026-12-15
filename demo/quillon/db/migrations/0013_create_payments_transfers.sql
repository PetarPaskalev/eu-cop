-- 0013_create_payments_transfers.sql
-- Author: k.neumann · 2025-08-04
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table payments.transfers (
  id uuid primary key default gen_random_uuid(),
  source_account_id uuid not null,
  beneficiary_id uuid not null,
  amount_cents bigint not null,
  currency char(3) not null,
  reference varchar(140) not null,
  scheme text not null check (scheme in ('sepa_ct', 'sepa_inst', 'internal')),
  executed_at timestamptz,
  status text not null check (status in ('created', 'screening', 'submitted', 'executed', 'returned', 'failed')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index transfers_idem_uq on payments.transfers (idempotency_key) where idempotency_key is not null;
create index transfers_created_idx on payments.transfers (created_at desc, id desc) where deleted_at is null;
create index transfers_source_account_id_idx on payments.transfers (source_account_id) where deleted_at is null;
create index transfers_beneficiary_id_idx on payments.transfers (beneficiary_id) where deleted_at is null;
create index transfers_status_idx on payments.transfers (status) where deleted_at is null;
create trigger transfers_touch before update on payments.transfers for each row execute function util.touch_updated_at();
