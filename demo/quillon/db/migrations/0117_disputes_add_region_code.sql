-- 0117_disputes_add_region_code.sql
-- Author: l.hoffmann · 2026-03-10
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

alter table disputes.disputes add column if not exists region_code varchar(16) not null default 'eu-central-1';
comment on column disputes.disputes.region_code is 'Added for QL-4271.';
