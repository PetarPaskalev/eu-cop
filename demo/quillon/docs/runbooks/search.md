# Runbook: search

Owner: `platform` · Pager: `platform-oncall` · Language: TypeScript

Search index lifecycle and synonym sets.

## Quick links

- Dashboard: Grafana → *Quillon · search*
- Alerts: `infra/monitoring/alerts/search.yaml`
- Manifests: `infra/k8s/base/search/`
- API: `openapi/search.yaml`

## Alerts

### higherrorrate

Check errors by route; if they started with a deploy, `kubectl -n quillon-production rollout undo deploy/search`. If a dependency fails, page its owner.

### highlatencyp99

Compare with RDS Performance Insights and `pg_stat_statements`; scale out temporarily if CPU-bound.

### outboxlag

1. Check relay logs for `outbox relay failed`.
2. Count pending rows: `select count(*) from search.outbox where relayed_at is null;`
3. If MSK is unavailable, the backlog drains automatically once it recovers; do not delete outbox rows.

## Data model

| Table | Purpose |
|---|---|
| `search.indices` | Indices; states: building, live, retired |

## Common tasks

### Inspect a index

```sql
select id, status, created_at, updated_at from search.indices where id = :id;
```

Terminal states: retired. Never update `status` by hand; use `POST /v1/indices/:id/transitions` so events are emitted.

## Escalation

`platform-oncall` (PagerDuty) → engineering manager → incident commander (#incidents).
