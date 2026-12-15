-- 0134_sessions_drop_unused_index.sql
-- Author: k.neumann · 2026-11-07
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

-- pg_stat_user_indexes shows the index unused for 90 days (QL-1572).
drop index concurrently if exists accounts.sessions_status_idx_old;
