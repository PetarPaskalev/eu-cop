# Runbook: identity

Owner: `core-identity` · Pager: `core-identity-oncall` · Language: TypeScript

Verification case tracking and address checks.

## Quick links

- Dashboard: Grafana → *Quillon · identity*
- Alerts: `infra/monitoring/alerts/identity.yaml`
- Manifests: `infra/k8s/base/identity/`
- API: `openapi/identity.yaml`

## Alerts

### higherrorrate

Check errors by route; if they started with a deploy, `kubectl -n quillon-production rollout undo deploy/identity`. If a dependency fails, page its owner.

### highlatencyp99

Compare with RDS Performance Insights and `pg_stat_statements`; scale out temporarily if CPU-bound.

### outboxlag

1. Check relay logs for `outbox relay failed`.
2. Count pending rows: `select count(*) from identity.outbox where relayed_at is null;`
3. If MSK is unavailable, the backlog drains automatically once it recovers; do not delete outbox rows.

## Data model

| Table | Purpose |
|---|---|
| `identity.verification_cases` | Verification cases; states: open, awaiting_customer, in_review, passed, failed, expired |

## Common tasks

### Inspect a verification case

```sql
select id, status, created_at, updated_at from identity.verification_cases where id = :id;
```

Terminal states: failed, expired. Never update `status` by hand; use `POST /v1/verification-cases/:id/transitions` so events are emitted.

## Escalation

`core-identity-oncall` (PagerDuty) → engineering manager → incident commander (#incidents).
