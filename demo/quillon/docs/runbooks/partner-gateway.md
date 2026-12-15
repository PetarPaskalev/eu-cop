# Runbook: partner-gateway

Owner: `partners` · Pager: `partners-oncall` · Language: TypeScript

Partner tenants, API clients, webhook configs and usage metering.

## Quick links

- Dashboard: Grafana → *Quillon · partner-gateway*
- Alerts: `infra/monitoring/alerts/partner-gateway.yaml`
- Manifests: `infra/k8s/base/partner-gateway/`
- API: `openapi/partner-gateway.yaml`

## Alerts

### higherrorrate

Check errors by route; if they started with a deploy, `kubectl -n quillon-production rollout undo deploy/partner-gateway`. If a dependency fails, page its owner.

### highlatencyp99

Compare with RDS Performance Insights and `pg_stat_statements`; scale out temporarily if CPU-bound.

### outboxlag

1. Check relay logs for `outbox relay failed`.
2. Count pending rows: `select count(*) from partner_gateway.outbox where relayed_at is null;`
3. If MSK is unavailable, the backlog drains automatically once it recovers; do not delete outbox rows.

## Data model

| Table | Purpose |
|---|---|
| `partner_gateway.tenants` | Tenants; states: prospect, onboarding, live, suspended |
| `partner_gateway.api_clients` | Api clients; states: active, rotating, revoked |
| `partner_gateway.webhook_configs` | Webhook configs; states: active, failing, disabled |
| `partner_gateway.usage_records` | Usage records; states: open, closed, invoiced |

## Common tasks

### Inspect a tenant

```sql
select id, status, created_at, updated_at from partner_gateway.tenants where id = :id;
```

Terminal states: live, suspended. Never update `status` by hand; use `POST /v1/tenants/:id/transitions` so events are emitted.

### Inspect a api client

```sql
select id, status, created_at, updated_at from partner_gateway.api_clients where id = :id;
```

Terminal states: revoked. Never update `status` by hand; use `POST /v1/api-clients/:id/transitions` so events are emitted.

## Escalation

`partners-oncall` (PagerDuty) → engineering manager → incident commander (#incidents).
