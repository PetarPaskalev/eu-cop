-- 0094_claims_add_source_system.sql
-- Author: k.neumann · 2026-09-19
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

alter table claims.claims add column if not exists source_system text;
comment on column claims.claims.source_system is 'Added for QL-9556.';
