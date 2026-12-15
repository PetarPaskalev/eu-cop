# Runbook: workforce

Owner: `customer-care` · Pager: `customer-care-oncall` · Language: TypeScript

Staff, shifts, skills, schedules and human QA scorecards.

## Quick links

- Dashboard: Grafana → *Quillon · workforce*
- Alerts: `infra/monitoring/alerts/workforce.yaml`
- Manifests: `infra/k8s/base/workforce/`
- API: `openapi/workforce.yaml`

## Alerts

### higherrorrate

Check errors by route; if they started with a deploy, `kubectl -n quillon-production rollout undo deploy/workforce`. If a dependency fails, page its owner.

### highlatencyp99

Compare with RDS Performance Insights and `pg_stat_statements`; scale out temporarily if CPU-bound.

### outboxlag

1. Check relay logs for `outbox relay failed`.
2. Count pending rows: `select count(*) from workforce.outbox where relayed_at is null;`
3. If MSK is unavailable, the backlog drains automatically once it recovers; do not delete outbox rows.

## Data model

| Table | Purpose |
|---|---|
| `workforce.staff_members` | Staff members; states: onboarding, active, on_leave, offboarded |
| `workforce.qa_scorecards` | Qa scorecards; states: draft, submitted, acknowledged |

## Common tasks

### Inspect a staff member

```sql
select id, status, created_at, updated_at from workforce.staff_members where id = :id;
```

Terminal states: on_leave, offboarded. Never update `status` by hand; use `POST /v1/staff-members/:id/transitions` so events are emitted.

### Inspect a qa scorecard

```sql
select id, status, created_at, updated_at from workforce.qa_scorecards where id = :id;
```

Terminal states: acknowledged. Never update `status` by hand; use `POST /v1/qa-scorecards/:id/transitions` so events are emitted.

## Escalation

`customer-care-oncall` (PagerDuty) → engineering manager → incident commander (#incidents).
