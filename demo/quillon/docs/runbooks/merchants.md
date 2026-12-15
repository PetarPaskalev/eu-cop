# Runbook: merchants

Owner: `money-mgmt` · Pager: `money-mgmt-oncall` · Language: TypeScript

Merchant directory, MCC mappings and logos.

## Quick links

- Dashboard: Grafana → *Quillon · merchants*
- Alerts: `infra/monitoring/alerts/merchants.yaml`
- Manifests: `infra/k8s/base/merchants/`
- API: `openapi/merchants.yaml`

## Alerts

### higherrorrate

Check errors by route; if they started with a deploy, `kubectl -n quillon-production rollout undo deploy/merchants`. If a dependency fails, page its owner.

### highlatencyp99

Compare with RDS Performance Insights and `pg_stat_statements`; scale out temporarily if CPU-bound.

### outboxlag

1. Check relay logs for `outbox relay failed`.
2. Count pending rows: `select count(*) from merchants.outbox where relayed_at is null;`
3. If MSK is unavailable, the backlog drains automatically once it recovers; do not delete outbox rows.

## Data model

| Table | Purpose |
|---|---|
| `merchants.merchants` | Merchants; states: unverified, verified, merged |

## Common tasks

### Inspect a merchant

```sql
select id, status, created_at, updated_at from merchants.merchants where id = :id;
select * from merchants.merchants_status_history where merchant_id = :id order by changed_at;
```

Terminal states: merged. Never update `status` by hand; use `POST /v1/merchants/:id/transitions` so events are emitted.

## Escalation

`money-mgmt-oncall` (PagerDuty) → engineering manager → incident commander (#incidents).
