# support-desk

Tickets, macros, SLA policies and tags.

Owner: `@quillon/customer-care` · Port: `4190` · Spec: [`openapi/support-desk.yaml`](../../openapi/support-desk.yaml)

## Resources

| Resource | Table |
|---|---|
| `/v1/tickets` | `tickets` |
| `/v1/macros` | `macros` |
| `/v1/sla-policies` | `sla_policies` |

## Local development

```bash
pnpm --filter @quillon/svc-support-desk dev
```

Runbook: [`docs/runbooks/support-desk.md`](../../docs/runbooks/support-desk.md)
