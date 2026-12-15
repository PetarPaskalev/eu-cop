-- 0159_alerts_status_statistics.sql
-- Author: d.de-vries · 2026-04-24
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

alter table fraud.alerts alter column status set statistics 500;
analyze fraud.alerts;
