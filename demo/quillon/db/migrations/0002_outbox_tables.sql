-- 0002_outbox_tables.sql
-- Author: s.bakker · 2025-03-23
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table accounts.outbox (
  id bigserial primary key,
  topic text not null,
  key text,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  relayed_at timestamptz
);
create index accounts_outbox_pending_idx on accounts.outbox (id) where relayed_at is null;

create table identity.outbox (
  id bigserial primary key,
  topic text not null,
  key text,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  relayed_at timestamptz
);
create index identity_outbox_pending_idx on identity.outbox (id) where relayed_at is null;

create table lending_core.outbox (
  id bigserial primary key,
  topic text not null,
  key text,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  relayed_at timestamptz
);
create index lending_core_outbox_pending_idx on lending_core.outbox (id) where relayed_at is null;

create table claims.outbox (
  id bigserial primary key,
  topic text not null,
  key text,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  relayed_at timestamptz
);
create index claims_outbox_pending_idx on claims.outbox (id) where relayed_at is null;

create table billing.outbox (
  id bigserial primary key,
  topic text not null,
  key text,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  relayed_at timestamptz
);
create index billing_outbox_pending_idx on billing.outbox (id) where relayed_at is null;

create table engage.outbox (
  id bigserial primary key,
  topic text not null,
  key text,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  relayed_at timestamptz
);
create index engage_outbox_pending_idx on engage.outbox (id) where relayed_at is null;

create table memory.outbox (
  id bigserial primary key,
  topic text not null,
  key text,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  relayed_at timestamptz
);
create index memory_outbox_pending_idx on memory.outbox (id) where relayed_at is null;

create table telephony.outbox (
  id bigserial primary key,
  topic text not null,
  key text,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  relayed_at timestamptz
);
create index telephony_outbox_pending_idx on telephony.outbox (id) where relayed_at is null;

create table workforce.outbox (
  id bigserial primary key,
  topic text not null,
  key text,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  relayed_at timestamptz
);
create index workforce_outbox_pending_idx on workforce.outbox (id) where relayed_at is null;

create table support_desk.outbox (
  id bigserial primary key,
  topic text not null,
  key text,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  relayed_at timestamptz
);
create index support_desk_outbox_pending_idx on support_desk.outbox (id) where relayed_at is null;

create table fraud.outbox (
  id bigserial primary key,
  topic text not null,
  key text,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  relayed_at timestamptz
);
create index fraud_outbox_pending_idx on fraud.outbox (id) where relayed_at is null;

create table partner_gateway.outbox (
  id bigserial primary key,
  topic text not null,
  key text,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  relayed_at timestamptz
);
create index partner_gateway_outbox_pending_idx on partner_gateway.outbox (id) where relayed_at is null;
