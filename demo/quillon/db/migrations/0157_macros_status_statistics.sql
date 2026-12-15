-- 0157_macros_status_statistics.sql
-- Author: j.krause · 2026-05-26
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

alter table support_desk.macros alter column status set statistics 500;
analyze support_desk.macros;
