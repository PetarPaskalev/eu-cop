-- 0040_create_insurance_policies_endorsements.sql
-- Author: d.de-vries · 2025-05-21
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table insurance_policies.endorsements (
  id uuid primary key default gen_random_uuid(),
  policy_id uuid not null,
  effective_on date not null,
  change_type text not null check (change_type in ('address', 'coverage_add', 'coverage_remove', 'beneficiary')),
  status text not null check (status in ('draft', 'issued')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index endorsements_idem_uq on insurance_policies.endorsements (idempotency_key) where idempotency_key is not null;
create index endorsements_created_idx on insurance_policies.endorsements (created_at desc, id desc) where deleted_at is null;
create index endorsements_policy_id_idx on insurance_policies.endorsements (policy_id) where deleted_at is null;
create index endorsements_status_idx on insurance_policies.endorsements (status) where deleted_at is null;
create trigger endorsements_touch before update on insurance_policies.endorsements for each row execute function util.touch_updated_at();
