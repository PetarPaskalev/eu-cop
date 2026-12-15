# Runbook: insurance-policies

Owner: `insurance` · Pager: `insurance-oncall` · Language: TypeScript

Policy administration: policies, coverages, endorsements and policy documents.

## Quick links

- Dashboard: Grafana → *Quillon · insurance-policies*
- Alerts: `infra/monitoring/alerts/insurance-policies.yaml`
- Manifests: `infra/k8s/base/insurance-policies/`
- API: `openapi/insurance-policies.yaml`

## Alerts

### higherrorrate

Check errors by route; if they started with a deploy, `kubectl -n quillon-production rollout undo deploy/insurance-policies`. If a dependency fails, page its owner.

### highlatencyp99

Compare with RDS Performance Insights and `pg_stat_statements`; scale out temporarily if CPU-bound.

### outboxlag

1. Check relay logs for `outbox relay failed`.
2. Count pending rows: `select count(*) from insurance_policies.outbox where relayed_at is null;`
3. If MSK is unavailable, the backlog drains automatically once it recovers; do not delete outbox rows.

## Data model

| Table | Purpose |
|---|---|
| `insurance_policies.policies` | Policies; states: quoted, active, lapsed, ended |
| `insurance_policies.coverages` | Coverages; states: active, removed |
| `insurance_policies.endorsements` | Endorsements; states: draft, issued |

## Common tasks

### Inspect a policy

```sql
select id, status, created_at, updated_at from insurance_policies.policies where id = :id;
```

Terminal states: lapsed, ended. Never update `status` by hand; use `POST /v1/policies/:id/transitions` so events are emitted.

### Inspect a coverage

```sql
select id, status, created_at, updated_at from insurance_policies.coverages where id = :id;
```

Terminal states: removed. Never update `status` by hand; use `POST /v1/coverages/:id/transitions` so events are emitted.

## Escalation

`insurance-oncall` (PagerDuty) → engineering manager → incident commander (#incidents).
