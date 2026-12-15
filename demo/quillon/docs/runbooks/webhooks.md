# Runbook: webhooks

Owner: `partners` · Pager: `partners-oncall` · Language: TypeScript

Outbound webhook endpoints and delivery attempts.

## Quick links

- Dashboard: Grafana → *Quillon · webhooks*
- Alerts: `infra/monitoring/alerts/webhooks.yaml`
- Manifests: `infra/k8s/base/webhooks/`
- API: `openapi/webhooks.yaml`

## Alerts

### higherrorrate

Check errors by route; if they started with a deploy, `kubectl -n quillon-production rollout undo deploy/webhooks`. If a dependency fails, page its owner.

### highlatencyp99

Compare with RDS Performance Insights and `pg_stat_statements`; scale out temporarily if CPU-bound.

### outboxlag

1. Check relay logs for `outbox relay failed`.
2. Count pending rows: `select count(*) from webhooks.outbox where relayed_at is null;`
3. If MSK is unavailable, the backlog drains automatically once it recovers; do not delete outbox rows.

## Data model

| Table | Purpose |
|---|---|
| `webhooks.endpoints` | Endpoints; states: active, paused, disabled |

## Common tasks

### Inspect a endpoint

```sql
select id, status, created_at, updated_at from webhooks.endpoints where id = :id;
```

Terminal states: disabled. Never update `status` by hand; use `POST /v1/endpoints/:id/transitions` so events are emitted.

## Escalation

`partners-oncall` (PagerDuty) → engineering manager → incident commander (#incidents).
