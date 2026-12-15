-- 0044_create_claims_claim_notes.sql
-- Author: s.bakker · 2025-09-09
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table claims.claim_notes (
  id uuid primary key default gen_random_uuid(),
  claim_id uuid not null,
  author_id uuid not null,
  body text not null,
  visibility text not null check (visibility in ('internal', 'customer')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index claim_notes_idem_uq on claims.claim_notes (idempotency_key) where idempotency_key is not null;
create index claim_notes_created_idx on claims.claim_notes (created_at desc, id desc) where deleted_at is null;
create index claim_notes_claim_id_idx on claims.claim_notes (claim_id) where deleted_at is null;
create index claim_notes_author_id_idx on claims.claim_notes (author_id) where deleted_at is null;
create trigger claim_notes_touch before update on claims.claim_notes for each row execute function util.touch_updated_at();
