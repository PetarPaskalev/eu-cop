# Runbook: statements

Owner: `finance-eng` · Pager: `finance-eng-oncall` · Language: TypeScript

Monthly account statements and statement exports.

## Quick links

- Dashboard: Grafana → *Quillon · statements*
- Alerts: `infra/monitoring/alerts/statements.yaml`
- Manifests: `infra/k8s/base/statements/`
- API: `openapi/statements.yaml`

## Alerts

### higherrorrate

Check errors by route; if they started with a deploy, `kubectl -n quillon-production rollout undo deploy/statements`. If a dependency fails, page its owner.

### highlatencyp99

Compare with RDS Performance Insights and `pg_stat_statements`; scale out temporarily if CPU-bound.

### outboxlag

1. Check relay logs for `outbox relay failed`.
2. Count pending rows: `select count(*) from statements.outbox where relayed_at is null;`
3. If MSK is unavailable, the backlog drains automatically once it recovers; do not delete outbox rows.

## Data model

| Table | Purpose |
|---|---|
| `statements.statements` | Statements; states: pending, generated, delivered, failed |
| `statements.statement_exports` | Statement exports; states: queued, ready, expired, failed |

## Common tasks

### Inspect a statement

```sql
select id, status, created_at, updated_at from statements.statements where id = :id;
```

Terminal states: delivered, failed. Never update `status` by hand; use `POST /v1/statements/:id/transitions` so events are emitted.

### Inspect a statement export

```sql
select id, status, created_at, updated_at from statements.statement_exports where id = :id;
```

Terminal states: expired, failed. Never update `status` by hand; use `POST /v1/statement-exports/:id/transitions` so events are emitted.

## Escalation

`finance-eng-oncall` (PagerDuty) → engineering manager → incident commander (#incidents).
