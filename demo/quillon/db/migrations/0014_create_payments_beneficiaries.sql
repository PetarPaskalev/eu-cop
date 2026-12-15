-- 0014_create_payments_beneficiaries.sql
-- Author: r.visser · 2025-03-15
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table payments.beneficiaries (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null,
  name varchar(140) not null,
  iban varchar(34) not null,
  bic varchar(11),
  nickname varchar(60),
  name_check text not null check (name_check in ('match', 'close_match', 'no_match', 'unavailable')),
  status text not null check (status in ('active', 'blocked', 'deleted')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index beneficiaries_idem_uq on payments.beneficiaries (idempotency_key) where idempotency_key is not null;
create index beneficiaries_created_idx on payments.beneficiaries (created_at desc, id desc) where deleted_at is null;
create index beneficiaries_profile_id_idx on payments.beneficiaries (profile_id) where deleted_at is null;
create index beneficiaries_status_idx on payments.beneficiaries (status) where deleted_at is null;
create trigger beneficiaries_touch before update on payments.beneficiaries for each row execute function util.touch_updated_at();
