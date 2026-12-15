-- 0007_create_accounts_notification_settings.sql
-- Author: s.bakker · 2025-02-22
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table accounts.notification_settings (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null,
  channel text not null check (channel in ('push', 'email', 'in_app')),
  topic text not null check (topic in ('payments', 'security', 'statements', 'savings', 'disputes')),
  enabled boolean not null default false,
  quiet_hours_start varchar(5),
  quiet_hours_end varchar(5),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index notification_settings_idem_uq on accounts.notification_settings (idempotency_key) where idempotency_key is not null;
create index notification_settings_created_idx on accounts.notification_settings (created_at desc, id desc) where deleted_at is null;
create index notification_settings_profile_id_idx on accounts.notification_settings (profile_id) where deleted_at is null;
create trigger notification_settings_touch before update on accounts.notification_settings for each row execute function util.touch_updated_at();
