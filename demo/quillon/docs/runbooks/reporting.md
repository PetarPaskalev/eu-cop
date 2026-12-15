# Runbook: reporting

Owner: `finance-eng` · Pager: `finance-eng-oncall` · Language: Python

Internal finance reporting datasets and dashboards.

## Quick links

- Dashboard: Grafana → *Quillon · reporting*
- Alerts: `infra/monitoring/alerts/reporting.yaml`
- Manifests: `infra/k8s/base/reporting/`
- API: `openapi/reporting.yaml`

## Alerts

### higherrorrate

Check errors by route; if they started with a deploy, `kubectl -n quillon-production rollout undo deploy/reporting`. If a dependency fails, page its owner.

### highlatencyp99

Compare with RDS Performance Insights and `pg_stat_statements`; scale out temporarily if CPU-bound.

### outboxlag

1. Check relay logs for `outbox relay failed`.
2. Count pending rows: `select count(*) from reporting.outbox where relayed_at is null;`
3. If MSK is unavailable, the backlog drains automatically once it recovers; do not delete outbox rows.

## Data model

| Table | Purpose |
|---|---|
| `reporting.datasets` | Datasets; states: fresh, stale, failed |

## Common tasks

### Inspect a dataset

```sql
select id, status, created_at, updated_at from reporting.datasets where id = :id;
```

Terminal states: failed. Never update `status` by hand; use `POST /v1/datasets/:id/transitions` so events are emitted.

## Escalation

`finance-eng-oncall` (PagerDuty) → engineering manager → incident commander (#incidents).
