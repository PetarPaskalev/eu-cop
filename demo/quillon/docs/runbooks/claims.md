# Runbook: claims

Owner: `insurance` · Pager: `insurance-oncall` · Language: TypeScript

Insurance claim intake, notes and payouts.

## Quick links

- Dashboard: Grafana → *Quillon · claims*
- Alerts: `infra/monitoring/alerts/claims.yaml`
- Manifests: `infra/k8s/base/claims/`
- API: `openapi/claims.yaml`

## Alerts

### higherrorrate

Check errors by route; if they started with a deploy, `kubectl -n quillon-production rollout undo deploy/claims`. If a dependency fails, page its owner.

### highlatencyp99

Compare with RDS Performance Insights and `pg_stat_statements`; scale out temporarily if CPU-bound.

### outboxlag

1. Check relay logs for `outbox relay failed`.
2. Count pending rows: `select count(*) from claims.outbox where relayed_at is null;`
3. If MSK is unavailable, the backlog drains automatically once it recovers; do not delete outbox rows.

## Data model

| Table | Purpose |
|---|---|
| `claims.claims` | Claims; states: submitted, in_review, info_requested, settled, closed |
| `claims.payouts` | Payouts; states: scheduled, sent, returned, failed |
| `claims.claim_notes` | Claim notes |

## Common tasks

### Inspect a claim

```sql
select id, status, created_at, updated_at from claims.claims where id = :id;
```

Terminal states: settled, closed. Never update `status` by hand; use `POST /v1/claims/:id/transitions` so events are emitted.

### Inspect a payout

```sql
select id, status, created_at, updated_at from claims.payouts where id = :id;
```

Terminal states: returned, failed. Never update `status` by hand; use `POST /v1/payouts/:id/transitions` so events are emitted.

## Escalation

`insurance-oncall` (PagerDuty) → engineering manager → incident commander (#incidents).
