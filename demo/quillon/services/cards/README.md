# cards

Card lifecycle, controls, wallet tokens and card orders.

Owner: `@quillon/cards` · Port: `4230` · Spec: [`openapi/cards.yaml`](../../openapi/cards.yaml)

## Resources

| Resource | Table |
|---|---|
| `/v1/cards` | `cards` |
| `/v1/card-controls` | `card_controls` |
| `/v1/card-orders` | `card_orders` |

## Local development

```bash
pnpm --filter @quillon/svc-cards dev
```

Runbook: [`docs/runbooks/cards.md`](../../docs/runbooks/cards.md)
