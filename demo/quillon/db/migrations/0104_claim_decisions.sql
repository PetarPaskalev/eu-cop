-- 0104 claim decisions (Adjuster v3 autonomous settlement, COV-402)

create type claim_outcome as enum ('approved', 'partially_approved', 'denied', 'escalated');

create table claim_decisions (
  id              uuid primary key default gen_random_uuid(),
  claim_id        uuid not null references claims(id),
  outcome         claim_outcome not null,
  approve_eur     numeric(10,2) not null default 0,
  denial_reasons  text[] not null default '{}',
  diagnosis_codes text[] not null default '{}',
  score           numeric(4,3),
  decided_by      text not null,
  created_at      timestamptz not null default now()
);

create index claim_decisions_claim_idx on claim_decisions (claim_id);

alter type claim_status add value if not exists 'closed_denied';
alter type claim_status add value if not exists 'handler_queue';
