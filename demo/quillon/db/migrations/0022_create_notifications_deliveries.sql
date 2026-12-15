-- 0022_create_notifications_deliveries.sql
-- Author: l.hoffmann · 2025-11-19
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table notifications.deliveries (
  id uuid primary key default gen_random_uuid(),
  channel_id uuid not null,
  profile_id uuid not null,
  template_key varchar(80) not null,
  attempted_at timestamptz not null,
  provider_ref varchar(80),
  status text not null check (status in ('queued', 'sent', 'delivered', 'bounced', 'failed')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index deliveries_idem_uq on notifications.deliveries (idempotency_key) where idempotency_key is not null;
create index deliveries_created_idx on notifications.deliveries (created_at desc, id desc) where deleted_at is null;
create index deliveries_channel_id_idx on notifications.deliveries (channel_id) where deleted_at is null;
create index deliveries_profile_id_idx on notifications.deliveries (profile_id) where deleted_at is null;
create index deliveries_status_idx on notifications.deliveries (status) where deleted_at is null;
create trigger deliveries_touch before update on notifications.deliveries for each row execute function util.touch_updated_at();
