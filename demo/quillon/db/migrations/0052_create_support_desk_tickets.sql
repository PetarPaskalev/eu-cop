-- 0052_create_support_desk_tickets.sql
-- Author: m.wagner · 2025-05-13
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table support_desk.tickets (
  id uuid primary key default gen_random_uuid(),
  requester_profile_id uuid not null,
  subject varchar(200) not null,
  channel text not null check (channel in ('app', 'email', 'phone')),
  priority text not null check (priority in ('low', 'normal', 'high', 'urgent')),
  assignee_id uuid,
  status text not null check (status in ('new', 'open', 'pending', 'solved', 'closed')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index tickets_idem_uq on support_desk.tickets (idempotency_key) where idempotency_key is not null;
create index tickets_created_idx on support_desk.tickets (created_at desc, id desc) where deleted_at is null;
create index tickets_requester_profile_id_idx on support_desk.tickets (requester_profile_id) where deleted_at is null;
create index tickets_assignee_id_idx on support_desk.tickets (assignee_id) where deleted_at is null;
create index tickets_status_idx on support_desk.tickets (status) where deleted_at is null;
create trigger tickets_touch before update on support_desk.tickets for each row execute function util.touch_updated_at();
