-- 0029_create_savings_interest_accruals.sql
-- Author: r.visser · 2025-12-12
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table savings.interest_accruals (
  id uuid primary key default gen_random_uuid(),
  vault_id uuid not null,
  accrual_date date not null,
  rate_bps integer not null,
  amount_cents bigint not null,
  currency char(3) not null,
  posted boolean not null default false,
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index interest_accruals_idem_uq on savings.interest_accruals (idempotency_key) where idempotency_key is not null;
create index interest_accruals_created_idx on savings.interest_accruals (created_at desc, id desc) where deleted_at is null;
create index interest_accruals_vault_id_idx on savings.interest_accruals (vault_id) where deleted_at is null;
create trigger interest_accruals_touch before update on savings.interest_accruals for each row execute function util.touch_updated_at();
