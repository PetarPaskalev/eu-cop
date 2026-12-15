-- 0059_create_workforce_qa_scorecards.sql
-- Author: k.neumann · 2025-06-06
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table workforce.qa_scorecards (
  id uuid primary key default gen_random_uuid(),
  staff_member_id uuid not null,
  call_record_id uuid not null,
  reviewer_id uuid not null,
  greeting_followed boolean not null default false,
  identity_verified boolean not null default false,
  resolution_correct boolean not null default false,
  script_adherence_pct integer not null,
  notes text,
  status text not null check (status in ('draft', 'submitted', 'acknowledged')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index qa_scorecards_idem_uq on workforce.qa_scorecards (idempotency_key) where idempotency_key is not null;
create index qa_scorecards_created_idx on workforce.qa_scorecards (created_at desc, id desc) where deleted_at is null;
create index qa_scorecards_staff_member_id_idx on workforce.qa_scorecards (staff_member_id) where deleted_at is null;
create index qa_scorecards_call_record_id_idx on workforce.qa_scorecards (call_record_id) where deleted_at is null;
create index qa_scorecards_status_idx on workforce.qa_scorecards (status) where deleted_at is null;
create trigger qa_scorecards_touch before update on workforce.qa_scorecards for each row execute function util.touch_updated_at();
