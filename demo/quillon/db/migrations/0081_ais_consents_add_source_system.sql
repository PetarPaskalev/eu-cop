-- 0081_ais_consents_add_source_system.sql
-- Author: d.de-vries · 2026-10-18
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

alter table open_banking.ais_consents add column if not exists source_system text;
comment on column open_banking.ais_consents.source_system is 'Added for QL-9575.';
