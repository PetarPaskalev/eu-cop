-- 0130_channels_add_migrated_from.sql
-- Author: j.krause · 2026-02-11
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

alter table notifications.channels add column if not exists migrated_from text;
comment on column notifications.channels.migrated_from is 'Added for QL-9573.';
