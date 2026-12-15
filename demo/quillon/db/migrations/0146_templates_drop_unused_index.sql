-- 0146_templates_drop_unused_index.sql
-- Author: s.bakker · 2026-05-23
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

-- pg_stat_user_indexes shows the index unused for 90 days (QL-1568).
drop index concurrently if exists engage.templates_status_idx_old;
