# Runbook: budgeting

Owner: `money-mgmt` · Pager: `money-mgmt-oncall` · Language: TypeScript

Monthly budgets, spending categories and categorisation rules.

## Quick links

- Dashboard: Grafana → *Quillon · budgeting*
- Alerts: `infra/monitoring/alerts/budgeting.yaml`
- Manifests: `infra/k8s/base/budgeting/`
- API: `openapi/budgeting.yaml`

## Alerts

### higherrorrate

Check errors by route; if they started with a deploy, `kubectl -n quillon-production rollout undo deploy/budgeting`. If a dependency fails, page its owner.

### highlatencyp99

Compare with RDS Performance Insights and `pg_stat_statements`; scale out temporarily if CPU-bound.

### outboxlag

1. Check relay logs for `outbox relay failed`.
2. Count pending rows: `select count(*) from budgeting.outbox where relayed_at is null;`
3. If MSK is unavailable, the backlog drains automatically once it recovers; do not delete outbox rows.

## Data model

| Table | Purpose |
|---|---|
| `budgeting.budgets` | Budgets; states: draft, active, closed |
| `budgeting.categories` | Categories |
| `budgeting.category_rules` | Category rules; states: active, disabled |

## Common tasks

### Inspect a budget

```sql
select id, status, created_at, updated_at from budgeting.budgets where id = :id;
select * from budgeting.budgets_status_history where budget_id = :id order by changed_at;
```

Terminal states: closed. Never update `status` by hand; use `POST /v1/budgets/:id/transitions` so events are emitted.

## Escalation

`money-mgmt-oncall` (PagerDuty) → engineering manager → incident commander (#incidents).
