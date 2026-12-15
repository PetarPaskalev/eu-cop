# Runbook: support-desk

Owner: `customer-care` · Pager: `customer-care-oncall` · Language: TypeScript

Tickets, macros, SLA policies and tags.

## Quick links

- Dashboard: Grafana → *Quillon · support-desk*
- Alerts: `infra/monitoring/alerts/support-desk.yaml`
- Manifests: `infra/k8s/base/support-desk/`
- API: `openapi/support-desk.yaml`

## Alerts

### higherrorrate

Check errors by route; if they started with a deploy, `kubectl -n quillon-production rollout undo deploy/support-desk`. If a dependency fails, page its owner.

### highlatencyp99

Compare with RDS Performance Insights and `pg_stat_statements`; scale out temporarily if CPU-bound.

### outboxlag

1. Check relay logs for `outbox relay failed`.
2. Count pending rows: `select count(*) from support_desk.outbox where relayed_at is null;`
3. If MSK is unavailable, the backlog drains automatically once it recovers; do not delete outbox rows.

## Data model

| Table | Purpose |
|---|---|
| `support_desk.tickets` | Tickets; states: new, open, pending, solved, closed |
| `support_desk.macros` | Macros; states: active, archived |
| `support_desk.sla_policies` | Sla policies; states: active, inactive |

## Common tasks

### Inspect a ticket

```sql
select id, status, created_at, updated_at from support_desk.tickets where id = :id;
```

Terminal states: solved, closed. Never update `status` by hand; use `POST /v1/tickets/:id/transitions` so events are emitted.

### Inspect a macro

```sql
select id, status, created_at, updated_at from support_desk.macros where id = :id;
select * from support_desk.macros_status_history where macro_id = :id order by changed_at;
```

Terminal states: archived. Never update `status` by hand; use `POST /v1/macros/:id/transitions` so events are emitted.

## Escalation

`customer-care-oncall` (PagerDuty) → engineering manager → incident commander (#incidents).
