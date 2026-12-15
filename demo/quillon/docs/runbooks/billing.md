# Runbook: billing

Owner: `revenue` · Pager: `revenue-oncall` · Language: TypeScript

Invoices, payment methods, credit notes and VAT rates.

## Quick links

- Dashboard: Grafana → *Quillon · billing*
- Alerts: `infra/monitoring/alerts/billing.yaml`
- Manifests: `infra/k8s/base/billing/`
- API: `openapi/billing.yaml`

## Alerts

### higherrorrate

Check errors by route; if they started with a deploy, `kubectl -n quillon-production rollout undo deploy/billing`. If a dependency fails, page its owner.

### highlatencyp99

Compare with RDS Performance Insights and `pg_stat_statements`; scale out temporarily if CPU-bound.

### outboxlag

1. Check relay logs for `outbox relay failed`.
2. Count pending rows: `select count(*) from billing.outbox where relayed_at is null;`
3. If MSK is unavailable, the backlog drains automatically once it recovers; do not delete outbox rows.

## Data model

| Table | Purpose |
|---|---|
| `billing.invoices` | Invoices; states: draft, issued, paid, overdue, void |
| `billing.payment_methods` | Payment methods; states: active, expired, removed |

## Common tasks

### Inspect a invoice

```sql
select id, status, created_at, updated_at from billing.invoices where id = :id;
```

Terminal states: overdue, void. Never update `status` by hand; use `POST /v1/invoices/:id/transitions` so events are emitted.

### Inspect a payment method

```sql
select id, status, created_at, updated_at from billing.payment_methods where id = :id;
```

Terminal states: removed. Never update `status` by hand; use `POST /v1/payment-methods/:id/transitions` so events are emitted.

## Escalation

`revenue-oncall` (PagerDuty) → engineering manager → incident commander (#incidents).
