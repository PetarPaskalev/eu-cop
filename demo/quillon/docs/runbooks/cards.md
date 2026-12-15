# Runbook: cards

Owner: `cards` · Pager: `cards-oncall` · Language: TypeScript

Card lifecycle, controls, wallet tokens and card orders.

## Quick links

- Dashboard: Grafana → *Quillon · cards*
- Alerts: `infra/monitoring/alerts/cards.yaml`
- Manifests: `infra/k8s/base/cards/`
- API: `openapi/cards.yaml`

## Alerts

### higherrorrate

Check errors by route; if they started with a deploy, `kubectl -n quillon-production rollout undo deploy/cards`. If a dependency fails, page its owner.

### highlatencyp99

Compare with RDS Performance Insights and `pg_stat_statements`; scale out temporarily if CPU-bound.

### outboxlag

1. Check relay logs for `outbox relay failed`.
2. Count pending rows: `select count(*) from cards.outbox where relayed_at is null;`
3. If MSK is unavailable, the backlog drains automatically once it recovers; do not delete outbox rows.

## Data model

| Table | Purpose |
|---|---|
| `cards.cards` | Cards; states: ordered, active, frozen, blocked, expired |
| `cards.card_controls` | Card controls |
| `cards.card_orders` | Card orders; states: requested, produced, shipped, delivered, returned |

## Common tasks

### Inspect a card

```sql
select id, status, created_at, updated_at from cards.cards where id = :id;
```

Terminal states: blocked, expired. Never update `status` by hand; use `POST /v1/cards/:id/transitions` so events are emitted.

## Escalation

`cards-oncall` (PagerDuty) → engineering manager → incident commander (#incidents).
