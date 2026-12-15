# Runbook: accounts

Owner: `core-identity` · Pager: `core-identity-oncall` · Language: TypeScript

Customer profiles, devices, sessions and addresses.

## Quick links

- Dashboard: Grafana → *Quillon · accounts*
- Alerts: `infra/monitoring/alerts/accounts.yaml`
- Manifests: `infra/k8s/base/accounts/`
- API: `openapi/accounts.yaml`

## Alerts

### higherrorrate

Check errors by route; if they started with a deploy, `kubectl -n quillon-production rollout undo deploy/accounts`. If a dependency fails, page its owner.

### highlatencyp99

Compare with RDS Performance Insights and `pg_stat_statements`; scale out temporarily if CPU-bound.

### outboxlag

1. Check relay logs for `outbox relay failed`.
2. Count pending rows: `select count(*) from accounts.outbox where relayed_at is null;`
3. If MSK is unavailable, the backlog drains automatically once it recovers; do not delete outbox rows.

## Data model

| Table | Purpose |
|---|---|
| `accounts.profiles` | Profiles; states: active, suspended, closed |
| `accounts.devices` | Devices; states: pending, trusted, revoked |
| `accounts.sessions` | Sessions; states: active, expired, revoked |
| `accounts.addresses` | Addresses; states: unverified, verified, superseded |
| `accounts.notification_settings` | Notification settings |

## Common tasks

### Inspect a profile

```sql
select id, status, created_at, updated_at from accounts.profiles where id = :id;
```

Terminal states: closed. Never update `status` by hand; use `POST /v1/profiles/:id/transitions` so events are emitted.

### Inspect a device

```sql
select id, status, created_at, updated_at from accounts.devices where id = :id;
```

Terminal states: revoked. Never update `status` by hand; use `POST /v1/devices/:id/transitions` so events are emitted.

## Escalation

`core-identity-oncall` (PagerDuty) → engineering manager → incident commander (#incidents).
