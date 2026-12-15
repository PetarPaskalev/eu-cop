# Runbook: disputes

Owner: `cards` · Pager: `cards-oncall` · Language: TypeScript

Card disputes, chargebacks and evidence items.

## Quick links

- Dashboard: Grafana → *Quillon · disputes*
- Alerts: `infra/monitoring/alerts/disputes.yaml`
- Manifests: `infra/k8s/base/disputes/`
- API: `openapi/disputes.yaml`

## Alerts

### higherrorrate

Check errors by route; if they started with a deploy, `kubectl -n quillon-production rollout undo deploy/disputes`. If a dependency fails, page its owner.

### highlatencyp99

Compare with RDS Performance Insights and `pg_stat_statements`; scale out temporarily if CPU-bound.

### outboxlag

1. Check relay logs for `outbox relay failed`.
2. Count pending rows: `select count(*) from disputes.outbox where relayed_at is null;`
3. If MSK is unavailable, the backlog drains automatically once it recovers; do not delete outbox rows.

## Data model

| Table | Purpose |
|---|---|
| `disputes.disputes` | Disputes; states: open, evidence_required, submitted, won, lost, closed |
| `disputes.chargebacks` | Chargebacks; states: pending, accepted, rejected |

## Common tasks

### Inspect a dispute

```sql
select id, status, created_at, updated_at from disputes.disputes where id = :id;
```

Terminal states: lost, closed. Never update `status` by hand; use `POST /v1/disputes/:id/transitions` so events are emitted.

### Inspect a chargeback

```sql
select id, status, created_at, updated_at from disputes.chargebacks where id = :id;
```

Terminal states: rejected. Never update `status` by hand; use `POST /v1/chargebacks/:id/transitions` so events are emitted.

## Escalation

`cards-oncall` (PagerDuty) → engineering manager → incident commander (#incidents).
