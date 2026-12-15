-- 0033_create_audit_log_audit_events.sql
-- Author: k.neumann · 2025-04-28
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table audit_log.audit_events (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid not null,
  actor_kind text not null check (actor_kind in ('staff', 'service', 'customer')),
  action varchar(80) not null,
  target_type varchar(60) not null,
  target_id uuid not null,
  occurred_at timestamptz not null,
  metadata jsonb not null default '{}'::jsonb,
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index audit_events_idem_uq on audit_log.audit_events (idempotency_key) where idempotency_key is not null;
create index audit_events_created_idx on audit_log.audit_events (created_at desc, id desc) where deleted_at is null;
create index audit_events_actor_id_idx on audit_log.audit_events (actor_id) where deleted_at is null;
create index audit_events_target_id_idx on audit_log.audit_events (target_id) where deleted_at is null;
create trigger audit_events_touch before update on audit_log.audit_events for each row execute function util.touch_updated_at();
