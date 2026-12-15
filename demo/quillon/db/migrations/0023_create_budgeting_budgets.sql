-- 0023_create_budgeting_budgets.sql
-- Author: j.krause · 2025-06-02
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table budgeting.budgets (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null,
  month varchar(7) not null,
  total_cents bigint not null,
  currency char(3) not null,
  rollover boolean not null default false,
  status text not null check (status in ('draft', 'active', 'closed')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index budgets_idem_uq on budgeting.budgets (idempotency_key) where idempotency_key is not null;
create index budgets_created_idx on budgeting.budgets (created_at desc, id desc) where deleted_at is null;
create index budgets_profile_id_idx on budgeting.budgets (profile_id) where deleted_at is null;
create index budgets_status_idx on budgeting.budgets (status) where deleted_at is null;
create trigger budgets_touch before update on budgeting.budgets for each row execute function util.touch_updated_at();
