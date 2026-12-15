-- 0034_create_lending_core_plans.sql
-- Author: d.de-vries · 2025-11-11
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table lending_core.plans (
  id uuid primary key default gen_random_uuid(),
  merchant_agreement_id uuid not null,
  profile_id uuid not null,
  principal_cents bigint not null,
  currency char(3) not null,
  instalment_count integer not null,
  frequency text not null check (frequency in ('biweekly', 'monthly')),
  first_due_on date not null,
  status text not null check (status in ('draft', 'active', 'completed', 'defaulted', 'closed')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index plans_idem_uq on lending_core.plans (idempotency_key) where idempotency_key is not null;
create index plans_created_idx on lending_core.plans (created_at desc, id desc) where deleted_at is null;
create index plans_merchant_agreement_id_idx on lending_core.plans (merchant_agreement_id) where deleted_at is null;
create index plans_profile_id_idx on lending_core.plans (profile_id) where deleted_at is null;
create index plans_status_idx on lending_core.plans (status) where deleted_at is null;
create trigger plans_touch before update on lending_core.plans for each row execute function util.touch_updated_at();
