-- 0101_standing_orders_add_migrated_from.sql
-- Author: r.visser · 2026-11-26
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

alter table payments.standing_orders add column if not exists migrated_from text;
comment on column payments.standing_orders.migrated_from is 'Added for QL-1777.';
