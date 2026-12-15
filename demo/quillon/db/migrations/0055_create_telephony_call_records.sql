-- 0055_create_telephony_call_records.sql
-- Author: l.hoffmann · 2025-02-18
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table telephony.call_records (
  id uuid primary key default gen_random_uuid(),
  number_id uuid not null,
  queue_id uuid not null,
  direction text not null check (direction in ('inbound', 'outbound')),
  started_at timestamptz not null,
  ended_at timestamptz,
  duration_seconds integer not null,
  disposition text not null check (disposition in ('resolved', 'handed_over', 'abandoned', 'callback')),
  status text not null check (status in ('ringing', 'connected', 'completed', 'failed')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index call_records_idem_uq on telephony.call_records (idempotency_key) where idempotency_key is not null;
create index call_records_created_idx on telephony.call_records (created_at desc, id desc) where deleted_at is null;
create index call_records_number_id_idx on telephony.call_records (number_id) where deleted_at is null;
create index call_records_queue_id_idx on telephony.call_records (queue_id) where deleted_at is null;
create index call_records_status_idx on telephony.call_records (status) where deleted_at is null;
create trigger call_records_touch before update on telephony.call_records for each row execute function util.touch_updated_at();
