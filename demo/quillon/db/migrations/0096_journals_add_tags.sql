-- 0096_journals_add_tags.sql
-- Author: m.wagner · 2026-08-17
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

alter table ledger.journals add column if not exists tags text[] not null default '{}';
create index if not exists journals_tags_gin on ledger.journals using gin (tags);
