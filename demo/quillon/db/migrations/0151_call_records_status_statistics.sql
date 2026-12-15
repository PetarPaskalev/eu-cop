-- 0151_call_records_status_statistics.sql
-- Author: s.bakker · 2026-08-04
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

alter table telephony.call_records alter column status set statistics 500;
analyze telephony.call_records;
