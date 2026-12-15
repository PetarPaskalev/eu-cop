-- 0020_create_statements_statement_exports.sql
-- Author: r.visser · 2025-09-25
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table statements.statement_exports (
  id uuid primary key default gen_random_uuid(),
  statement_id uuid not null,
  format text not null check (format in ('pdf', 'csv', 'camt053', 'mt940')),
  requested_at timestamptz not null,
  status text not null check (status in ('queued', 'ready', 'expired', 'failed')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index statement_exports_idem_uq on statements.statement_exports (idempotency_key) where idempotency_key is not null;
create index statement_exports_created_idx on statements.statement_exports (created_at desc, id desc) where deleted_at is null;
create index statement_exports_statement_id_idx on statements.statement_exports (statement_id) where deleted_at is null;
create index statement_exports_status_idx on statements.statement_exports (status) where deleted_at is null;
create trigger statement_exports_touch before update on statements.statement_exports for each row execute function util.touch_updated_at();
