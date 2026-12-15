# Runbook: tax-reports

Owner: `finance-eng` · Pager: `finance-eng-oncall` · Language: Python

Annual interest statements and withholding records.

## Quick links

- Dashboard: Grafana → *Quillon · tax-reports*
- Alerts: `infra/monitoring/alerts/tax-reports.yaml`
- Manifests: `infra/k8s/base/tax-reports/`
- API: `openapi/tax-reports.yaml`

## Alerts

### higherrorrate

Check errors by route; if they started with a deploy, `kubectl -n quillon-production rollout undo deploy/tax-reports`. If a dependency fails, page its owner.

### highlatencyp99

Compare with RDS Performance Insights and `pg_stat_statements`; scale out temporarily if CPU-bound.

### outboxlag

1. Check relay logs for `outbox relay failed`.
2. Count pending rows: `select count(*) from tax_reports.outbox where relayed_at is null;`
3. If MSK is unavailable, the backlog drains automatically once it recovers; do not delete outbox rows.

## Data model

| Table | Purpose |
|---|---|
| `tax_reports.annual_statements` | Annual statements; states: pending, generated, delivered |

## Common tasks

### Inspect a annual statement

```sql
select id, status, created_at, updated_at from tax_reports.annual_statements where id = :id;
```

Terminal states: delivered. Never update `status` by hand; use `POST /v1/annual-statements/:id/transitions` so events are emitted.

## Escalation

`finance-eng-oncall` (PagerDuty) → engineering manager → incident commander (#incidents).
