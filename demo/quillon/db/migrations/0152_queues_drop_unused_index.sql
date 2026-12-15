-- 0152_queues_drop_unused_index.sql
-- Author: k.neumann · 2026-02-17
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

-- pg_stat_user_indexes shows the index unused for 90 days (QL-8382).
drop index concurrently if exists telephony.queues_status_idx_old;
