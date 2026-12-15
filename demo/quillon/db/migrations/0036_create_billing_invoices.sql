-- 0036_create_billing_invoices.sql
-- Author: k.neumann · 2025-01-05
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table billing.invoices (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null,
  number varchar(32) not null,
  issued_on date not null,
  due_on date not null,
  net_cents bigint not null,
  vat_cents bigint not null,
  currency char(3) not null,
  status text not null check (status in ('draft', 'issued', 'paid', 'overdue', 'void')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index invoices_idem_uq on billing.invoices (idempotency_key) where idempotency_key is not null;
create index invoices_created_idx on billing.invoices (created_at desc, id desc) where deleted_at is null;
create index invoices_account_id_idx on billing.invoices (account_id) where deleted_at is null;
create index invoices_status_idx on billing.invoices (status) where deleted_at is null;
create trigger invoices_touch before update on billing.invoices for each row execute function util.touch_updated_at();
