# Runbook: savings

Owner: `savings` · Pager: `savings-oncall` · Language: TypeScript

Savings goals, round-ups, vaults and interest accrual.

## Quick links

- Dashboard: Grafana → *Quillon · savings*
- Alerts: `infra/monitoring/alerts/savings.yaml`
- Manifests: `infra/k8s/base/savings/`
- API: `openapi/savings.yaml`

## Alerts

### higherrorrate

Check errors by route; if they started with a deploy, `kubectl -n quillon-production rollout undo deploy/savings`. If a dependency fails, page its owner.

### highlatencyp99

Compare with RDS Performance Insights and `pg_stat_statements`; scale out temporarily if CPU-bound.

### outboxlag

1. Check relay logs for `outbox relay failed`.
2. Count pending rows: `select count(*) from savings.outbox where relayed_at is null;`
3. If MSK is unavailable, the backlog drains automatically once it recovers; do not delete outbox rows.

## Data model

| Table | Purpose |
|---|---|
| `savings.goals` | Goals; states: active, reached, archived |
| `savings.vaults` | Vaults; states: open, closing, closed |
| `savings.interest_accruals` | Interest accruals |

## Common tasks

### Inspect a goal

```sql
select id, status, created_at, updated_at from savings.goals where id = :id;
select * from savings.goals_status_history where goal_id = :id order by changed_at;
```

Terminal states: archived. Never update `status` by hand; use `POST /v1/goals/:id/transitions` so events are emitted.

### Inspect a vault

```sql
select id, status, created_at, updated_at from savings.vaults where id = :id;
```

Terminal states: closed. Never update `status` by hand; use `POST /v1/vaults/:id/transitions` so events are emitted.

## Escalation

`savings-oncall` (PagerDuty) → engineering manager → incident commander (#incidents).
