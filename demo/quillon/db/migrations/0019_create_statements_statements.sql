-- 0019_create_statements_statements.sql
-- Author: j.krause · 2025-02-14
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table statements.statements (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null,
  period_start date not null,
  period_end date not null,
  opening_cents bigint not null,
  closing_cents bigint not null,
  currency char(3) not null,
  status text not null check (status in ('pending', 'generated', 'delivered', 'failed')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index statements_idem_uq on statements.statements (idempotency_key) where idempotency_key is not null;
create index statements_created_idx on statements.statements (created_at desc, id desc) where deleted_at is null;
create index statements_account_id_idx on statements.statements (account_id) where deleted_at is null;
create index statements_status_idx on statements.statements (status) where deleted_at is null;
create trigger statements_touch before update on statements.statements for each row execute function util.touch_updated_at();
