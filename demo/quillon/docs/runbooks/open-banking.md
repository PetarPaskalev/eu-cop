# Runbook: open-banking

Owner: `money-mgmt` · Pager: `money-mgmt-oncall` · Language: TypeScript

PSD2 account-information connections, institutions and sync runs.

## Quick links

- Dashboard: Grafana → *Quillon · open-banking*
- Alerts: `infra/monitoring/alerts/open-banking.yaml`
- Manifests: `infra/k8s/base/open-banking/`
- API: `openapi/open-banking.yaml`

## Alerts

### higherrorrate

Check errors by route; if they started with a deploy, `kubectl -n quillon-production rollout undo deploy/open-banking`. If a dependency fails, page its owner.

### highlatencyp99

Compare with RDS Performance Insights and `pg_stat_statements`; scale out temporarily if CPU-bound.

### outboxlag

1. Check relay logs for `outbox relay failed`.
2. Count pending rows: `select count(*) from open_banking.outbox where relayed_at is null;`
3. If MSK is unavailable, the backlog drains automatically once it recovers; do not delete outbox rows.

## Data model

| Table | Purpose |
|---|---|
| `open_banking.connections` | Connections; states: pending, active, expired, revoked |
| `open_banking.ais_consents` | Ais consents; states: valid, expired, revoked |

## Common tasks

### Inspect a connection

```sql
select id, status, created_at, updated_at from open_banking.connections where id = :id;
```

Terminal states: expired, revoked. Never update `status` by hand; use `POST /v1/connections/:id/transitions` so events are emitted.

### Inspect a ais consent

```sql
select id, status, created_at, updated_at from open_banking.ais_consents where id = :id;
```

Terminal states: revoked. Never update `status` by hand; use `POST /v1/ais-consents/:id/transitions` so events are emitted.

## Escalation

`money-mgmt-oncall` (PagerDuty) → engineering manager → incident commander (#incidents).
