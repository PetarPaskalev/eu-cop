# partner-gateway

Partner tenants, API clients, webhook configs and usage metering.

Owner: `@quillon/partners` · Port: `4210` · Spec: [`openapi/partner-gateway.yaml`](../../openapi/partner-gateway.yaml)

## Resources

| Resource | Table |
|---|---|
| `/v1/tenants` | `tenants` |
| `/v1/api-clients` | `api_clients` |
| `/v1/webhook-configs` | `webhook_configs` |
| `/v1/usage-records` | `usage_records` |

## Local development

```bash
pnpm --filter @quillon/svc-partner-gateway dev
```

Runbook: [`docs/runbooks/partner-gateway.md`](../../docs/runbooks/partner-gateway.md)
