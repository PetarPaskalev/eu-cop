-- 0098_payments_daily_totals_view.sql
-- Author: s.bakker · 2026-07-15
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create materialized view if not exists payments.mv_daily_totals as
select date_trunc('day', executed_at) as day,
       scheme,
       currency,
       count(*) as transfers,
       sum(amount_cents) as amount_cents
  from payments.transfers
 where status = 'executed' and deleted_at is null
 group by 1, 2, 3
with no data;
create unique index if not exists mv_daily_totals_uq on payments.mv_daily_totals (day, scheme, currency);
