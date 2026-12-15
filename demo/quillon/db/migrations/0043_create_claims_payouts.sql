-- 0043_create_claims_payouts.sql
-- Author: l.hoffmann · 2025-02-26
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table claims.payouts (
  id uuid primary key default gen_random_uuid(),
  claim_id uuid not null,
  amount_cents bigint not null,
  iban varchar(34) not null,
  scheduled_on date not null,
  paid_at timestamptz,
  status text not null check (status in ('scheduled', 'sent', 'returned', 'failed')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index payouts_idem_uq on claims.payouts (idempotency_key) where idempotency_key is not null;
create index payouts_created_idx on claims.payouts (created_at desc, id desc) where deleted_at is null;
create index payouts_claim_id_idx on claims.payouts (claim_id) where deleted_at is null;
create index payouts_status_idx on claims.payouts (status) where deleted_at is null;
create trigger payouts_touch before update on claims.payouts for each row execute function util.touch_updated_at();
