# payments

SEPA credit transfers, payees, standing orders and direct-debit mandates.

Owner: `@quillon/payments` · Port: `4220` · Spec: [`openapi/payments.yaml`](../../openapi/payments.yaml)

## Resources

| Resource | Table |
|---|---|
| `/v1/transfers` | `transfers` |
| `/v1/beneficiaries` | `beneficiaries` |
| `/v1/standing-orders` | `standing_orders` |

## Local development

```bash
pnpm --filter @quillon/svc-payments dev
```

Runbook: [`docs/runbooks/payments.md`](../../docs/runbooks/payments.md)
