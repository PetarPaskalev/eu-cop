# Runbook: lending-core

Owner: `lending` · Pager: `lending-oncall` · Language: TypeScript

Pay-later plans, instalments and merchant agreements.

## Quick links

- Dashboard: Grafana → *Quillon · lending-core*
- Alerts: `infra/monitoring/alerts/lending-core.yaml`
- Manifests: `infra/k8s/base/lending-core/`
- API: `openapi/lending-core.yaml`

## Alerts

### higherrorrate

Check errors by route; if they started with a deploy, `kubectl -n quillon-production rollout undo deploy/lending-core`. If a dependency fails, page its owner.

### highlatencyp99

Compare with RDS Performance Insights and `pg_stat_statements`; scale out temporarily if CPU-bound.

### outboxlag

1. Check relay logs for `outbox relay failed`.
2. Count pending rows: `select count(*) from lending_core.outbox where relayed_at is null;`
3. If MSK is unavailable, the backlog drains automatically once it recovers; do not delete outbox rows.

## Data model

| Table | Purpose |
|---|---|
| `lending_core.plans` | Plans; states: draft, active, completed, defaulted, closed |
| `lending_core.installments` | Installments; states: scheduled, due, paid, late, waived |

## Common tasks

### Inspect a plan

```sql
select id, status, created_at, updated_at from lending_core.plans where id = :id;
```

Terminal states: defaulted, closed. Never update `status` by hand; use `POST /v1/plans/:id/transitions` so events are emitted.

### Inspect a installment

```sql
select id, status, created_at, updated_at from lending_core.installments where id = :id;
```

Terminal states: late, waived. Never update `status` by hand; use `POST /v1/installments/:id/transitions` so events are emitted.

## Escalation

`lending-oncall` (PagerDuty) → engineering manager → incident commander (#incidents).
