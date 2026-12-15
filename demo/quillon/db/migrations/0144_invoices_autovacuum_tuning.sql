-- 0144_invoices_autovacuum_tuning.sql
-- Author: d.de-vries · 2026-06-25
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

-- QL-4792: hot table, vacuum more often.
alter table billing.invoices set (autovacuum_vacuum_scale_factor = 0.02, autovacuum_analyze_scale_factor = 0.01);
