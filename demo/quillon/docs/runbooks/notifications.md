# Runbook: notifications

Owner: `lifecycle` · Pager: `lifecycle-oncall` · Language: TypeScript

Transactional push, in-app and e-mail delivery.

## Quick links

- Dashboard: Grafana → *Quillon · notifications*
- Alerts: `infra/monitoring/alerts/notifications.yaml`
- Manifests: `infra/k8s/base/notifications/`
- API: `openapi/notifications.yaml`

## Alerts

### higherrorrate

Check errors by route; if they started with a deploy, `kubectl -n quillon-production rollout undo deploy/notifications`. If a dependency fails, page its owner.

### highlatencyp99

Compare with RDS Performance Insights and `pg_stat_statements`; scale out temporarily if CPU-bound.

### outboxlag

1. Check relay logs for `outbox relay failed`.
2. Count pending rows: `select count(*) from notifications.outbox where relayed_at is null;`
3. If MSK is unavailable, the backlog drains automatically once it recovers; do not delete outbox rows.

## Data model

| Table | Purpose |
|---|---|
| `notifications.channels` | Channels; states: enabled, disabled |
| `notifications.deliveries` | Deliveries; states: queued, sent, delivered, bounced, failed |

## Common tasks

### Inspect a channel

```sql
select id, status, created_at, updated_at from notifications.channels where id = :id;
```

Terminal states: disabled. Never update `status` by hand; use `POST /v1/channels/:id/transitions` so events are emitted.

### Inspect a delivery

```sql
select id, status, created_at, updated_at from notifications.deliveries where id = :id;
```

Terminal states: bounced, failed. Never update `status` by hand; use `POST /v1/deliveries/:id/transitions` so events are emitted.

## Escalation

`lifecycle-oncall` (PagerDuty) → engineering manager → incident commander (#incidents).
