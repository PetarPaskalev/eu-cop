-- 0113_deliveries_attempted_at_brin.sql
-- Author: k.neumann · 2026-05-14
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

-- Large append-mostly table: BRIN keeps the index tiny.
create index concurrently if not exists deliveries_attempted_at_brin on notifications.deliveries using brin (attempted_at);
