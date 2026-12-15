# insurance-policies

Policy administration: policies, coverages, endorsements and policy documents.

Owner: `@quillon/insurance` · Port: `4380` · Spec: [`openapi/insurance-policies.yaml`](../../openapi/insurance-policies.yaml)

## Resources

| Resource | Table |
|---|---|
| `/v1/policies` | `policies` |
| `/v1/coverages` | `coverages` |
| `/v1/endorsements` | `endorsements` |

## Local development

```bash
pnpm --filter @quillon/svc-insurance-policies dev
```

Runbook: [`docs/runbooks/insurance-policies.md`](../../docs/runbooks/insurance-policies.md)
