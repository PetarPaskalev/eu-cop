# Runbook: scheduler

Owner: `platform` · Pager: `platform-oncall` · Language: TypeScript

Cron-like job definitions and job runs.

## Quick links

- Dashboard: Grafana → *Quillon · scheduler*
- Alerts: `infra/monitoring/alerts/scheduler.yaml`
- Manifests: `infra/k8s/base/scheduler/`
- API: `openapi/scheduler.yaml`

## Alerts

### higherrorrate

Check errors by route; if they started with a deploy, `kubectl -n quillon-production rollout undo deploy/scheduler`. If a dependency fails, page its owner.

### highlatencyp99

Compare with RDS Performance Insights and `pg_stat_statements`; scale out temporarily if CPU-bound.

### outboxlag

1. Check relay logs for `outbox relay failed`.
2. Count pending rows: `select count(*) from scheduler.outbox where relayed_at is null;`
3. If MSK is unavailable, the backlog drains automatically once it recovers; do not delete outbox rows.

## Data model

| Table | Purpose |
|---|---|
| `scheduler.jobs` | Jobs |
| `scheduler.job_runs` | Job runs; states: running, succeeded, failed, timed_out |

## Common tasks

### Inspect a job run

```sql
select id, status, created_at, updated_at from scheduler.job_runs where id = :id;
select * from scheduler.job_runs_status_history where job_run_id = :id order by changed_at;
```

Terminal states: failed, timed_out. Never update `status` by hand; use `POST /v1/job-runs/:id/transitions` so events are emitted.

## Escalation

`platform-oncall` (PagerDuty) → engineering manager → incident commander (#incidents).
