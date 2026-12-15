-- 0147_journeys_status_statistics.sql
-- Author: j.krause · 2026-10-08
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

alter table engage.journeys alter column status set statistics 500;
analyze engage.journeys;
