# audit-log

Append-only audit events and audit exports for internal review.

Owner: `@quillon/platform` · Port: `4320` · Spec: [`openapi/audit-log.yaml`](../../openapi/audit-log.yaml)

## Resources

| Resource | Table |
|---|---|
| `/v1/audit-events` | `audit_events` |

## Local development

```bash
pnpm --filter @quillon/svc-audit-log dev
```

Runbook: [`docs/runbooks/audit-log.md`](../../docs/runbooks/audit-log.md)
