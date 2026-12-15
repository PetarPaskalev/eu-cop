# claims

Insurance claim intake, notes and payouts.

Owner: `@quillon/insurance` · Port: `4130` · Spec: [`openapi/claims.yaml`](../../openapi/claims.yaml)

## Resources

| Resource | Table |
|---|---|
| `/v1/claims` | `claims` |
| `/v1/payouts` | `payouts` |
| `/v1/claim-notes` | `claim_notes` |

## Local development

```bash
pnpm --filter @quillon/svc-claims dev
```

Runbook: [`docs/runbooks/claims.md`](../../docs/runbooks/claims.md)
