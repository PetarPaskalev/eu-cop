-- 0100_tenants_add_source_system.sql
-- Author: r.visser · 2026-06-13
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

alter table partner_gateway.tenants add column if not exists source_system text;
comment on column partner_gateway.tenants.source_system is 'Added for QL-9234.';
