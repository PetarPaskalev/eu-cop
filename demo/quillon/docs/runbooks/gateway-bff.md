# Runbook: gateway-bff

Owner: `app-platform` · Pager: `app-platform-oncall` · Language: TypeScript

Backend-for-frontend aggregating downstream services for web and mobile.

## Quick links

- Dashboard: Grafana → *Quillon · gateway-bff*
- Alerts: `infra/monitoring/alerts/gateway-bff.yaml`
- Manifests: `infra/k8s/base/gateway-bff/`
- API: `openapi/gateway-bff.yaml`

## Alerts

### higherrorrate

Check errors by route; if they started with a deploy, `kubectl -n quillon-production rollout undo deploy/gateway-bff`. If a dependency fails, page its owner.

### highlatencyp99

Compare with RDS Performance Insights and `pg_stat_statements`; scale out temporarily if CPU-bound.

## Escalation

`app-platform-oncall` (PagerDuty) → engineering manager → incident commander (#incidents).
