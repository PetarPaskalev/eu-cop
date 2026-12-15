-- 0021_create_notifications_channels.sql
-- Author: l.hoffmann · 2025-04-08
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table notifications.channels (
  id uuid primary key default gen_random_uuid(),
  key varchar(60) not null,
  transport text not null check (transport in ('push', 'email', 'in_app')),
  priority text not null check (priority in ('low', 'normal', 'critical')),
  status text not null check (status in ('enabled', 'disabled')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index channels_idem_uq on notifications.channels (idempotency_key) where idempotency_key is not null;
create index channels_created_idx on notifications.channels (created_at desc, id desc) where deleted_at is null;
create index channels_status_idx on notifications.channels (status) where deleted_at is null;
create trigger channels_touch before update on notifications.channels for each row execute function util.touch_updated_at();
