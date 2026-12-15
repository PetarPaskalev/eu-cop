-- 0032_create_documents_documents.sql
-- Author: j.krause · 2025-09-17
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table documents.documents (
  id uuid primary key default gen_random_uuid(),
  owner_profile_id uuid not null,
  kind text not null check (kind in ('statement', 'policy_schedule', 'tax_certificate', 'contract')),
  storage_key varchar(200) not null,
  sha256 varchar(64) not null,
  size_bytes integer not null,
  status text not null check (status in ('uploading', 'available', 'archived')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index documents_idem_uq on documents.documents (idempotency_key) where idempotency_key is not null;
create index documents_created_idx on documents.documents (created_at desc, id desc) where deleted_at is null;
create index documents_owner_profile_id_idx on documents.documents (owner_profile_id) where deleted_at is null;
create index documents_status_idx on documents.documents (status) where deleted_at is null;
create trigger documents_touch before update on documents.documents for each row execute function util.touch_updated_at();
