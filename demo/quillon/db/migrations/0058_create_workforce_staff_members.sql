-- 0058_create_workforce_staff_members.sql
-- Author: d.de-vries · 2025-11-23
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table workforce.staff_members (
  id uuid primary key default gen_random_uuid(),
  employee_number varchar(16) not null,
  display_name varchar(120) not null,
  site text not null check (site in ('leipzig', 'rotterdam', 'remote')),
  team varchar(60) not null,
  started_on date not null,
  status text not null check (status in ('onboarding', 'active', 'on_leave', 'offboarded')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index staff_members_idem_uq on workforce.staff_members (idempotency_key) where idempotency_key is not null;
create index staff_members_created_idx on workforce.staff_members (created_at desc, id desc) where deleted_at is null;
create index staff_members_status_idx on workforce.staff_members (status) where deleted_at is null;
create trigger staff_members_touch before update on workforce.staff_members for each row execute function util.touch_updated_at();
