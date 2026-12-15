# Runbook: memory

Owner: `platform-data` · Pager: `platform-data-oncall` · Language: TypeScript

Namespace and index configuration for the internal vector store.

## Quick links

- Dashboard: Grafana → *Quillon · memory*
- Alerts: `infra/monitoring/alerts/memory.yaml`
- Manifests: `infra/k8s/base/memory/`
- API: `openapi/memory.yaml`

## Alerts

### higherrorrate

Check errors by route; if they started with a deploy, `kubectl -n quillon-production rollout undo deploy/memory`. If a dependency fails, page its owner.

### highlatencyp99

Compare with RDS Performance Insights and `pg_stat_statements`; scale out temporarily if CPU-bound.

### outboxlag

1. Check relay logs for `outbox relay failed`.
2. Count pending rows: `select count(*) from memory.outbox where relayed_at is null;`
3. If MSK is unavailable, the backlog drains automatically once it recovers; do not delete outbox rows.

## Data model

| Table | Purpose |
|---|---|
| `memory.namespaces` | Namespaces; states: active, frozen, deleted |
| `memory.embedding_models` | Embedding models; states: candidate, active, deprecated |

## Common tasks

### Inspect a namespace

```sql
select id, status, created_at, updated_at from memory.namespaces where id = :id;
```

Terminal states: deleted. Never update `status` by hand; use `POST /v1/namespaces/:id/transitions` so events are emitted.

### Inspect a embedding model

```sql
select id, status, created_at, updated_at from memory.embedding_models where id = :id;
```

Terminal states: deprecated. Never update `status` by hand; use `POST /v1/embedding-models/:id/transitions` so events are emitted.

## Escalation

`platform-data-oncall` (PagerDuty) → engineering manager → incident commander (#incidents).
