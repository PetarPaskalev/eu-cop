-- 0037_create_billing_payment_methods.sql
-- Author: s.bakker · 2025-08-16
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table billing.payment_methods (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null,
  kind text not null check (kind in ('sepa_debit', 'card', 'wallet')),
  iban_last4 varchar(4) not null,
  holder_name varchar(120) not null,
  mandate_reference varchar(35),
  is_default boolean not null default false,
  status text not null check (status in ('active', 'expired', 'removed')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index payment_methods_idem_uq on billing.payment_methods (idempotency_key) where idempotency_key is not null;
create index payment_methods_created_idx on billing.payment_methods (created_at desc, id desc) where deleted_at is null;
create index payment_methods_profile_id_idx on billing.payment_methods (profile_id) where deleted_at is null;
create index payment_methods_status_idx on billing.payment_methods (status) where deleted_at is null;
create trigger payment_methods_touch before update on billing.payment_methods for each row execute function util.touch_updated_at();
