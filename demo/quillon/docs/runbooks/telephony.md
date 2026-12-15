# Runbook: telephony

Owner: `customer-care` · Pager: `customer-care-oncall` · Language: TypeScript

Call records, phone numbers, IVR menus and queues.

## Quick links

- Dashboard: Grafana → *Quillon · telephony*
- Alerts: `infra/monitoring/alerts/telephony.yaml`
- Manifests: `infra/k8s/base/telephony/`
- API: `openapi/telephony.yaml`

## Alerts

### higherrorrate

Check errors by route; if they started with a deploy, `kubectl -n quillon-production rollout undo deploy/telephony`. If a dependency fails, page its owner.

### highlatencyp99

Compare with RDS Performance Insights and `pg_stat_statements`; scale out temporarily if CPU-bound.

### outboxlag

1. Check relay logs for `outbox relay failed`.
2. Count pending rows: `select count(*) from telephony.outbox where relayed_at is null;`
3. If MSK is unavailable, the backlog drains automatically once it recovers; do not delete outbox rows.

## Data model

| Table | Purpose |
|---|---|
| `telephony.call_records` | Call records; states: ringing, connected, completed, failed |
| `telephony.queues` | Queues; states: open, closed, overflow |

## Common tasks

### Inspect a call record

```sql
select id, status, created_at, updated_at from telephony.call_records where id = :id;
```

Terminal states: completed, failed. Never update `status` by hand; use `POST /v1/call-records/:id/transitions` so events are emitted.

### Inspect a queue

```sql
select id, status, created_at, updated_at from telephony.queues where id = :id;
select * from telephony.queues_status_history where queue_id = :id order by changed_at;
```

Terminal states: overflow. Never update `status` by hand; use `POST /v1/queues/:id/transitions` so events are emitted.

## Escalation

`customer-care-oncall` (PagerDuty) → engineering manager → incident commander (#incidents).
