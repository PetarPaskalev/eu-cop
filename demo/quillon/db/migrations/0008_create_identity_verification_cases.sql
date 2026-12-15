-- 0008_create_identity_verification_cases.sql
-- Author: r.visser · 2025-09-05
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table identity.verification_cases (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null,
  level text not null check (level in ('basic', 'enhanced')),
  opened_at timestamptz not null,
  closed_at timestamptz,
  reviewer_id uuid,
  status text not null check (status in ('open', 'awaiting_customer', 'in_review', 'passed', 'failed', 'expired')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index verification_cases_idem_uq on identity.verification_cases (idempotency_key) where idempotency_key is not null;
create index verification_cases_created_idx on identity.verification_cases (created_at desc, id desc) where deleted_at is null;
create index verification_cases_profile_id_idx on identity.verification_cases (profile_id) where deleted_at is null;
create index verification_cases_reviewer_id_idx on identity.verification_cases (reviewer_id) where deleted_at is null;
create index verification_cases_status_idx on identity.verification_cases (status) where deleted_at is null;
create trigger verification_cases_touch before update on identity.verification_cases for each row execute function util.touch_updated_at();
