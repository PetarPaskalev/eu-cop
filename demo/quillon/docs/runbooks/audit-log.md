# Runbook: audit-log

Owner: `platform` · Pager: `platform-oncall` · Language: TypeScript

Append-only audit events and audit exports for internal review.

## Quick links

- Dashboard: Grafana → *Quillon · audit-log*
- Alerts: `infra/monitoring/alerts/audit-log.yaml`
- Manifests: `infra/k8s/base/audit-log/`
- API: `openapi/audit-log.yaml`

## Alerts

### higherrorrate

Check errors by route; if they started with a deploy, `kubectl -n quillon-production rollout undo deploy/audit-log`. If a dependency fails, page its owner.

### highlatencyp99

Compare with RDS Performance Insights and `pg_stat_statements`; scale out temporarily if CPU-bound.

### outboxlag

1. Check relay logs for `outbox relay failed`.
2. Count pending rows: `select count(*) from audit_log.outbox where relayed_at is null;`
3. If MSK is unavailable, the backlog drains automatically once it recovers; do not delete outbox rows.

## Data model

| Table | Purpose |
|---|---|
| `audit_log.audit_events` | Audit events |

## Common tasks

## Escalation

`platform-oncall` (PagerDuty) → engineering manager → incident commander (#incidents).
