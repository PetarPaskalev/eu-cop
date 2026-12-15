-- 0078_outbox_tables_part_2.sql
-- Author: r.visser · 2026-06-07
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table payments.outbox (
  id bigserial primary key,
  topic text not null,
  key text,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  relayed_at timestamptz
);
create index payments_outbox_pending_idx on payments.outbox (id) where relayed_at is null;

create table cards.outbox (
  id bigserial primary key,
  topic text not null,
  key text,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  relayed_at timestamptz
);
create index cards_outbox_pending_idx on cards.outbox (id) where relayed_at is null;

create table ledger.outbox (
  id bigserial primary key,
  topic text not null,
  key text,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  relayed_at timestamptz
);
create index ledger_outbox_pending_idx on ledger.outbox (id) where relayed_at is null;

create table statements.outbox (
  id bigserial primary key,
  topic text not null,
  key text,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  relayed_at timestamptz
);
create index statements_outbox_pending_idx on statements.outbox (id) where relayed_at is null;

create table notifications.outbox (
  id bigserial primary key,
  topic text not null,
  key text,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  relayed_at timestamptz
);
create index notifications_outbox_pending_idx on notifications.outbox (id) where relayed_at is null;

create table savings.outbox (
  id bigserial primary key,
  topic text not null,
  key text,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  relayed_at timestamptz
);
create index savings_outbox_pending_idx on savings.outbox (id) where relayed_at is null;

create table budgeting.outbox (
  id bigserial primary key,
  topic text not null,
  key text,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  relayed_at timestamptz
);
create index budgeting_outbox_pending_idx on budgeting.outbox (id) where relayed_at is null;

create table merchants.outbox (
  id bigserial primary key,
  topic text not null,
  key text,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  relayed_at timestamptz
);
create index merchants_outbox_pending_idx on merchants.outbox (id) where relayed_at is null;

create table rewards.outbox (
  id bigserial primary key,
  topic text not null,
  key text,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  relayed_at timestamptz
);
create index rewards_outbox_pending_idx on rewards.outbox (id) where relayed_at is null;

create table documents.outbox (
  id bigserial primary key,
  topic text not null,
  key text,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  relayed_at timestamptz
);
create index documents_outbox_pending_idx on documents.outbox (id) where relayed_at is null;

create table audit_log.outbox (
  id bigserial primary key,
  topic text not null,
  key text,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  relayed_at timestamptz
);
create index audit_log_outbox_pending_idx on audit_log.outbox (id) where relayed_at is null;

create table search.outbox (
  id bigserial primary key,
  topic text not null,
  key text,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  relayed_at timestamptz
);
create index search_outbox_pending_idx on search.outbox (id) where relayed_at is null;

create table scheduler.outbox (
  id bigserial primary key,
  topic text not null,
  key text,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  relayed_at timestamptz
);
create index scheduler_outbox_pending_idx on scheduler.outbox (id) where relayed_at is null;

create table webhooks.outbox (
  id bigserial primary key,
  topic text not null,
  key text,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  relayed_at timestamptz
);
create index webhooks_outbox_pending_idx on webhooks.outbox (id) where relayed_at is null;

create table fx.outbox (
  id bigserial primary key,
  topic text not null,
  key text,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  relayed_at timestamptz
);
create index fx_outbox_pending_idx on fx.outbox (id) where relayed_at is null;

create table open_banking.outbox (
  id bigserial primary key,
  topic text not null,
  key text,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  relayed_at timestamptz
);
create index open_banking_outbox_pending_idx on open_banking.outbox (id) where relayed_at is null;

create table insurance_policies.outbox (
  id bigserial primary key,
  topic text not null,
  key text,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  relayed_at timestamptz
);
create index insurance_policies_outbox_pending_idx on insurance_policies.outbox (id) where relayed_at is null;

create table disputes.outbox (
  id bigserial primary key,
  topic text not null,
  key text,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  relayed_at timestamptz
);
create index disputes_outbox_pending_idx on disputes.outbox (id) where relayed_at is null;

create table tax_reports.outbox (
  id bigserial primary key,
  topic text not null,
  key text,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  relayed_at timestamptz
);
create index tax_reports_outbox_pending_idx on tax_reports.outbox (id) where relayed_at is null;

create table referrals.outbox (
  id bigserial primary key,
  topic text not null,
  key text,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  relayed_at timestamptz
);
create index referrals_outbox_pending_idx on referrals.outbox (id) where relayed_at is null;

create table reporting.outbox (
  id bigserial primary key,
  topic text not null,
  key text,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  relayed_at timestamptz
);
create index reporting_outbox_pending_idx on reporting.outbox (id) where relayed_at is null;
