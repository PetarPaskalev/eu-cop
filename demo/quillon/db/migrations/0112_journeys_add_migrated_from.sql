-- 0112_journeys_add_migrated_from.sql
-- Author: j.krause · 2026-11-01
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

alter table engage.journeys add column if not exists migrated_from text;
comment on column engage.journeys.migrated_from is 'Added for QL-1710.';
