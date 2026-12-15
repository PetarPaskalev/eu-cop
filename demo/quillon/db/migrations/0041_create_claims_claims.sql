-- 0041_create_claims_claims.sql
-- Author: l.hoffmann · 2025-12-04
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table claims.claims (
  id uuid primary key default gen_random_uuid(),
  policy_id uuid not null,
  claimant_profile_id uuid not null,
  amount_cents bigint not null,
  currency char(3) not null,
  incident_on date not null,
  submitted_at timestamptz not null,
  channel text not null check (channel in ('app', 'email', 'post')),
  status text not null check (status in ('submitted', 'in_review', 'info_requested', 'settled', 'closed')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index claims_idem_uq on claims.claims (idempotency_key) where idempotency_key is not null;
create index claims_created_idx on claims.claims (created_at desc, id desc) where deleted_at is null;
create index claims_policy_id_idx on claims.claims (policy_id) where deleted_at is null;
create index claims_claimant_profile_id_idx on claims.claims (claimant_profile_id) where deleted_at is null;
create index claims_status_idx on claims.claims (status) where deleted_at is null;
create trigger claims_touch before update on claims.claims for each row execute function util.touch_updated_at();
