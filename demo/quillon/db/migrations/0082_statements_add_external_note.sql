-- 0082_statements_add_external_note.sql
-- Author: m.wagner · 2026-04-03
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

alter table statements.statements add column if not exists external_note text;
comment on column statements.statements.external_note is 'Added for QL-8414.';
