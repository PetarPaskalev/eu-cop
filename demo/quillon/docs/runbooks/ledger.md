# Runbook: ledger

Owner: `finance-eng` · Pager: `finance-eng-oncall` · Language: TypeScript

Double-entry ledger: accounts, journals, entries and balances.

## Quick links

- Dashboard: Grafana → *Quillon · ledger*
- Alerts: `infra/monitoring/alerts/ledger.yaml`
- Manifests: `infra/k8s/base/ledger/`
- API: `openapi/ledger.yaml`

## Alerts

### higherrorrate

Check errors by route; if they started with a deploy, `kubectl -n quillon-production rollout undo deploy/ledger`. If a dependency fails, page its owner.

### highlatencyp99

Compare with RDS Performance Insights and `pg_stat_statements`; scale out temporarily if CPU-bound.

### outboxlag

1. Check relay logs for `outbox relay failed`.
2. Count pending rows: `select count(*) from ledger.outbox where relayed_at is null;`
3. If MSK is unavailable, the backlog drains automatically once it recovers; do not delete outbox rows.

## Data model

| Table | Purpose |
|---|---|
| `ledger.ledger_accounts` | Ledger accounts; states: open, closed |
| `ledger.entries` | Entries |
| `ledger.journals` | Journals; states: pending, posted, reversed |
| `ledger.balances` | Balances |

## Common tasks

### Inspect a ledger account

```sql
select id, status, created_at, updated_at from ledger.ledger_accounts where id = :id;
```

Terminal states: closed. Never update `status` by hand; use `POST /v1/ledger-accounts/:id/transitions` so events are emitted.

## Escalation

`finance-eng-oncall` (PagerDuty) → engineering manager → incident commander (#incidents).
