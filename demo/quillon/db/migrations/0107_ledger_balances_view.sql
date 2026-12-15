-- 0107_ledger_balances_view.sql
-- Author: r.visser · 2026-08-20
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create or replace view ledger.v_trial_balance as
select a.code,
       a.name,
       a.kind,
       e.currency,
       sum(case when e.direction = 'debit' then e.amount_cents else 0 end) as debit_cents,
       sum(case when e.direction = 'credit' then e.amount_cents else 0 end) as credit_cents
  from ledger.entries e
  join ledger.ledger_accounts a on a.id = e.ledger_account_id
 where e.deleted_at is null
 group by a.code, a.name, a.kind, e.currency;
