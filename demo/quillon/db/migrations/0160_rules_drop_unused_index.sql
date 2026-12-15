-- 0160_rules_drop_unused_index.sql
-- Author: k.neumann · 2026-09-09
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

-- pg_stat_user_indexes shows the index unused for 90 days (QL-1048).
drop index concurrently if exists fraud.rules_status_idx_old;
