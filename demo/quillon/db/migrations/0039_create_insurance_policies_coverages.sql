-- 0039_create_insurance_policies_coverages.sql
-- Author: l.hoffmann · 2025-10-10
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table insurance_policies.coverages (
  id uuid primary key default gen_random_uuid(),
  policy_id uuid not null,
  code varchar(32) not null,
  sum_insured_cents bigint not null,
  deductible_cents bigint not null,
  status text not null check (status in ('active', 'removed')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index coverages_idem_uq on insurance_policies.coverages (idempotency_key) where idempotency_key is not null;
create index coverages_created_idx on insurance_policies.coverages (created_at desc, id desc) where deleted_at is null;
create index coverages_policy_id_idx on insurance_policies.coverages (policy_id) where deleted_at is null;
create index coverages_status_idx on insurance_policies.coverages (status) where deleted_at is null;
create trigger coverages_touch before update on insurance_policies.coverages for each row execute function util.touch_updated_at();
