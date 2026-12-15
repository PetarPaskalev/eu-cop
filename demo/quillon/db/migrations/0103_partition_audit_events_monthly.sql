-- 0103_partition_audit_events_monthly.sql
-- Author: l.hoffmann · 2026-10-24
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

-- Monthly partitions for audit events (ADR-0040).
create table if not exists audit_log.audit_events_p (like audit_log.audit_events including all) partition by range (occurred_at);
create table if not exists audit_log.audit_events_2026_01 partition of audit_log.audit_events_p for values from ('2026-01-01') to ('2026-02-01');
create table if not exists audit_log.audit_events_2026_02 partition of audit_log.audit_events_p for values from ('2026-02-01') to ('2026-03-01');
create table if not exists audit_log.audit_events_2026_03 partition of audit_log.audit_events_p for values from ('2026-03-01') to ('2026-04-01');
create table if not exists audit_log.audit_events_2026_04 partition of audit_log.audit_events_p for values from ('2026-04-01') to ('2026-05-01');
create table if not exists audit_log.audit_events_2026_05 partition of audit_log.audit_events_p for values from ('2026-05-01') to ('2026-06-01');
create table if not exists audit_log.audit_events_2026_06 partition of audit_log.audit_events_p for values from ('2026-06-01') to ('2026-07-01');
create table if not exists audit_log.audit_events_2026_07 partition of audit_log.audit_events_p for values from ('2026-07-01') to ('2026-08-01');
create table if not exists audit_log.audit_events_2026_08 partition of audit_log.audit_events_p for values from ('2026-08-01') to ('2026-09-01');
create table if not exists audit_log.audit_events_2026_09 partition of audit_log.audit_events_p for values from ('2026-09-01') to ('2026-10-01');
create table if not exists audit_log.audit_events_2026_10 partition of audit_log.audit_events_p for values from ('2026-10-01') to ('2026-11-01');
create table if not exists audit_log.audit_events_2026_11 partition of audit_log.audit_events_p for values from ('2026-11-01') to ('2026-12-01');
create table if not exists audit_log.audit_events_2026_12 partition of audit_log.audit_events_p for values from ('2026-12-01') to ('2027-01-01');
