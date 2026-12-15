-- 0045_create_disputes_disputes.sql
-- Author: j.krause · 2025-04-20
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table disputes.disputes (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null,
  profile_id uuid not null,
  reason text not null check (reason in ('not_received', 'not_as_described', 'duplicate', 'unrecognised')),
  amount_cents bigint not null,
  currency char(3) not null,
  opened_at timestamptz not null,
  status text not null check (status in ('open', 'evidence_required', 'submitted', 'won', 'lost', 'closed')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index disputes_idem_uq on disputes.disputes (idempotency_key) where idempotency_key is not null;
create index disputes_created_idx on disputes.disputes (created_at desc, id desc) where deleted_at is null;
create index disputes_transaction_id_idx on disputes.disputes (transaction_id) where deleted_at is null;
create index disputes_profile_id_idx on disputes.disputes (profile_id) where deleted_at is null;
create index disputes_status_idx on disputes.disputes (status) where deleted_at is null;
create trigger disputes_touch before update on disputes.disputes for each row execute function util.touch_updated_at();
