-- 0056_create_telephony_queues.sql
-- Author: m.wagner · 2025-09-01
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table telephony.queues (
  id uuid primary key default gen_random_uuid(),
  name varchar(80) not null,
  skill_id uuid,
  target_answer_seconds integer not null,
  max_wait_seconds integer not null,
  status text not null check (status in ('open', 'closed', 'overflow')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index queues_idem_uq on telephony.queues (idempotency_key) where idempotency_key is not null;
create index queues_created_idx on telephony.queues (created_at desc, id desc) where deleted_at is null;
create index queues_skill_id_idx on telephony.queues (skill_id) where deleted_at is null;
create index queues_status_idx on telephony.queues (status) where deleted_at is null;
create trigger queues_touch before update on telephony.queues for each row execute function util.touch_updated_at();
