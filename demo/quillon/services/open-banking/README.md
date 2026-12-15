# open-banking

PSD2 account-information connections, institutions and sync runs.

Owner: `@quillon/money-mgmt` · Port: `4370` · Spec: [`openapi/open-banking.yaml`](../../openapi/open-banking.yaml)

## Resources

| Resource | Table |
|---|---|
| `/v1/connections` | `connections` |
| `/v1/ais-consents` | `ais_consents` |

## Local development

```bash
pnpm --filter @quillon/svc-open-banking dev
```

Runbook: [`docs/runbooks/open-banking.md`](../../docs/runbooks/open-banking.md)
