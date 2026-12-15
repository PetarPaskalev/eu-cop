# Runbook: referrals

Owner: `growth-eng` · Pager: `growth-eng-oncall` · Language: TypeScript

Referral codes and referral payouts.

## Quick links

- Dashboard: Grafana → *Quillon · referrals*
- Alerts: `infra/monitoring/alerts/referrals.yaml`
- Manifests: `infra/k8s/base/referrals/`
- API: `openapi/referrals.yaml`

## Alerts

### higherrorrate

Check errors by route; if they started with a deploy, `kubectl -n quillon-production rollout undo deploy/referrals`. If a dependency fails, page its owner.

### highlatencyp99

Compare with RDS Performance Insights and `pg_stat_statements`; scale out temporarily if CPU-bound.

### outboxlag

1. Check relay logs for `outbox relay failed`.
2. Count pending rows: `select count(*) from referrals.outbox where relayed_at is null;`
3. If MSK is unavailable, the backlog drains automatically once it recovers; do not delete outbox rows.

## Data model

| Table | Purpose |
|---|---|
| `referrals.referral_codes` | Referral codes; states: active, exhausted, expired |
| `referrals.referral_payouts` | Referral payouts; states: pending, paid, clawed_back |

## Common tasks

### Inspect a referral code

```sql
select id, status, created_at, updated_at from referrals.referral_codes where id = :id;
```

Terminal states: expired. Never update `status` by hand; use `POST /v1/referral-codes/:id/transitions` so events are emitted.

### Inspect a referral payout

```sql
select id, status, created_at, updated_at from referrals.referral_payouts where id = :id;
```

Terminal states: clawed_back. Never update `status` by hand; use `POST /v1/referral-payouts/:id/transitions` so events are emitted.

## Escalation

`growth-eng-oncall` (PagerDuty) → engineering manager → incident commander (#incidents).
