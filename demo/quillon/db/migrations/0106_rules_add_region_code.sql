-- 0106_rules_add_region_code.sql
-- Author: r.visser · 2026-03-07
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

alter table fraud.rules add column if not exists region_code varchar(16) not null default 'eu-central-1';
comment on column fraud.rules.region_code is 'Added for QL-2382.';
