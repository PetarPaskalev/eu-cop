-- 0156_tickets_drop_unused_index.sql
-- Author: r.visser · 2026-11-13
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

-- pg_stat_user_indexes shows the index unused for 90 days (QL-6003).
drop index concurrently if exists support_desk.tickets_status_idx_old;
