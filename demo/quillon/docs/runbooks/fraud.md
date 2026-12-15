# Runbook: fraud

Owner: `risk-ops` · Pager: `risk-ops-oncall` · Language: Python

Fraud alerts, rules and analyst cases.

## Quick links

- Dashboard: Grafana → *Quillon · fraud*
- Alerts: `infra/monitoring/alerts/fraud.yaml`
- Manifests: `infra/k8s/base/fraud/`
- API: `openapi/fraud.yaml`

## Alerts

### higherrorrate

Check errors by route; if they started with a deploy, `kubectl -n quillon-production rollout undo deploy/fraud`. If a dependency fails, page its owner.

### highlatencyp99

Compare with RDS Performance Insights and `pg_stat_statements`; scale out temporarily if CPU-bound.

### outboxlag

1. Check relay logs for `outbox relay failed`.
2. Count pending rows: `select count(*) from fraud.outbox where relayed_at is null;`
3. If MSK is unavailable, the backlog drains automatically once it recovers; do not delete outbox rows.

## Data model

| Table | Purpose |
|---|---|
| `fraud.alerts` | Alerts; states: open, investigating, dismissed, escalated |
| `fraud.rules` | Rules |
| `fraud.cases` | Cases; states: open, pending_info, closed |

## Common tasks

### Inspect a alert

```sql
select id, status, created_at, updated_at from fraud.alerts where id = :id;
select * from fraud.alerts_status_history where alert_id = :id order by changed_at;
```

Terminal states: dismissed, escalated. Never update `status` by hand; use `POST /v1/alerts/:id/transitions` so events are emitted.

## Escalation

`risk-ops-oncall` (PagerDuty) → engineering manager → incident commander (#incidents).
