-- 0047_create_fx_rates.sql
-- Author: m.wagner · 2025-06-14
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table fx.rates (
  id uuid primary key default gen_random_uuid(),
  base char(3) not null,
  quote char(3) not null,
  mid numeric(18,8) not null,
  source text not null check (source in ('ecb', 'provider_a', 'provider_b')),
  as_of timestamptz not null,
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index rates_idem_uq on fx.rates (idempotency_key) where idempotency_key is not null;
create index rates_created_idx on fx.rates (created_at desc, id desc) where deleted_at is null;
create trigger rates_touch before update on fx.rates for each row execute function util.touch_updated_at();
