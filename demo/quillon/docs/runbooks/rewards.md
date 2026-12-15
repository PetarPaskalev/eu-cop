# Runbook: rewards

Owner: `money-mgmt` · Pager: `money-mgmt-oncall` · Language: TypeScript

Cashback rules, redemptions and reward tiers.

## Quick links

- Dashboard: Grafana → *Quillon · rewards*
- Alerts: `infra/monitoring/alerts/rewards.yaml`
- Manifests: `infra/k8s/base/rewards/`
- API: `openapi/rewards.yaml`

## Alerts

### higherrorrate

Check errors by route; if they started with a deploy, `kubectl -n quillon-production rollout undo deploy/rewards`. If a dependency fails, page its owner.

### highlatencyp99

Compare with RDS Performance Insights and `pg_stat_statements`; scale out temporarily if CPU-bound.

### outboxlag

1. Check relay logs for `outbox relay failed`.
2. Count pending rows: `select count(*) from rewards.outbox where relayed_at is null;`
3. If MSK is unavailable, the backlog drains automatically once it recovers; do not delete outbox rows.

## Data model

| Table | Purpose |
|---|---|
| `rewards.redemptions` | Redemptions; states: pending, credited, reversed |
| `rewards.tiers` | Tiers; states: active, retired |

## Common tasks

### Inspect a redemption

```sql
select id, status, created_at, updated_at from rewards.redemptions where id = :id;
select * from rewards.redemptions_status_history where redemption_id = :id order by changed_at;
```

Terminal states: reversed. Never update `status` by hand; use `POST /v1/redemptions/:id/transitions` so events are emitted.

### Inspect a tier

```sql
select id, status, created_at, updated_at from rewards.tiers where id = :id;
```

Terminal states: retired. Never update `status` by hand; use `POST /v1/tiers/:id/transitions` so events are emitted.

## Escalation

`money-mgmt-oncall` (PagerDuty) → engineering manager → incident commander (#incidents).
