# Runbook: engage

Owner: `lifecycle` · Pager: `lifecycle-oncall` · Language: TypeScript

Template, journey and content-block management (authoring only).

## Quick links

- Dashboard: Grafana → *Quillon · engage*
- Alerts: `infra/monitoring/alerts/engage.yaml`
- Manifests: `infra/k8s/base/engage/`
- API: `openapi/engage.yaml`

## Alerts

### higherrorrate

Check errors by route; if they started with a deploy, `kubectl -n quillon-production rollout undo deploy/engage`. If a dependency fails, page its owner.

### highlatencyp99

Compare with RDS Performance Insights and `pg_stat_statements`; scale out temporarily if CPU-bound.

### outboxlag

1. Check relay logs for `outbox relay failed`.
2. Count pending rows: `select count(*) from engage.outbox where relayed_at is null;`
3. If MSK is unavailable, the backlog drains automatically once it recovers; do not delete outbox rows.

## Data model

| Table | Purpose |
|---|---|
| `engage.templates` | Templates; states: draft, in_review, published, retired |
| `engage.journeys` | Journeys; states: draft, active, paused, archived |

## Common tasks

### Inspect a template

```sql
select id, status, created_at, updated_at from engage.templates where id = :id;
```

Terminal states: published, retired. Never update `status` by hand; use `POST /v1/templates/:id/transitions` so events are emitted.

### Inspect a journey

```sql
select id, status, created_at, updated_at from engage.journeys where id = :id;
```

Terminal states: paused, archived. Never update `status` by hand; use `POST /v1/journeys/:id/transitions` so events are emitted.

## Escalation

`lifecycle-oncall` (PagerDuty) → engineering manager → incident commander (#incidents).
