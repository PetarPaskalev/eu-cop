-- 0038_create_insurance_policies_policies.sql
-- Author: m.wagner · 2025-03-27
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table insurance_policies.policies (
  id uuid primary key default gen_random_uuid(),
  holder_profile_id uuid not null,
  product text not null check (product in ('travel', 'device', 'health_topup', 'liability')),
  policy_number varchar(24) not null,
  starts_on date not null,
  ends_on date,
  premium_cents bigint not null,
  currency char(3) not null,
  status text not null check (status in ('quoted', 'active', 'lapsed', 'ended')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index policies_idem_uq on insurance_policies.policies (idempotency_key) where idempotency_key is not null;
create index policies_created_idx on insurance_policies.policies (created_at desc, id desc) where deleted_at is null;
create index policies_holder_profile_id_idx on insurance_policies.policies (holder_profile_id) where deleted_at is null;
create index policies_status_idx on insurance_policies.policies (status) where deleted_at is null;
create trigger policies_touch before update on insurance_policies.policies for each row execute function util.touch_updated_at();
