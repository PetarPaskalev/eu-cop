# billing

Invoices, payment methods, credit notes and VAT rates.

Owner: `@quillon/revenue` · Port: `4140` · Spec: [`openapi/billing.yaml`](../../openapi/billing.yaml)

## Resources

| Resource | Table |
|---|---|
| `/v1/invoices` | `invoices` |
| `/v1/payment-methods` | `payment_methods` |

## Local development

```bash
pnpm --filter @quillon/svc-billing dev
```

Runbook: [`docs/runbooks/billing.md`](../../docs/runbooks/billing.md)
