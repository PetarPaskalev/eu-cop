# Runbook: payments

Owner: `payments` · Pager: `payments-oncall` · Language: TypeScript

SEPA credit transfers, payees, standing orders and direct-debit mandates.

## Quick links

- Dashboard: Grafana → *Quillon · payments*
- Alerts: `infra/monitoring/alerts/payments.yaml`
- Manifests: `infra/k8s/base/payments/`
- API: `openapi/payments.yaml`

## Alerts

### higherrorrate

Check errors by route; if they started with a deploy, `kubectl -n quillon-production rollout undo deploy/payments`. If a dependency fails, page its owner.

### highlatencyp99

Compare with RDS Performance Insights and `pg_stat_statements`; scale out temporarily if CPU-bound.

### outboxlag

1. Check relay logs for `outbox relay failed`.
2. Count pending rows: `select count(*) from payments.outbox where relayed_at is null;`
3. If MSK is unavailable, the backlog drains automatically once it recovers; do not delete outbox rows.

## Data model

| Table | Purpose |
|---|---|
| `payments.transfers` | Transfers; states: created, screening, submitted, executed, returned, failed |
| `payments.beneficiaries` | Beneficiaries; states: active, blocked, deleted |
| `payments.standing_orders` | Standing orders; states: active, paused, ended |

## Common tasks

### Inspect a transfer

```sql
select id, status, created_at, updated_at from payments.transfers where id = :id;
```

Terminal states: returned, failed. Never update `status` by hand; use `POST /v1/transfers/:id/transitions` so events are emitted.

### Inspect a beneficiary

```sql
select id, status, created_at, updated_at from payments.beneficiaries where id = :id;
```

Terminal states: deleted. Never update `status` by hand; use `POST /v1/beneficiaries/:id/transitions` so events are emitted.

## Escalation

`payments-oncall` (PagerDuty) → engineering manager → incident commander (#incidents).
