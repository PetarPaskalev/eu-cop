# budgeting

Monthly budgets, spending categories and categorisation rules.

Owner: `@quillon/money-mgmt` · Port: `4280` · Spec: [`openapi/budgeting.yaml`](../../openapi/budgeting.yaml)

## Resources

| Resource | Table |
|---|---|
| `/v1/budgets` | `budgets` |
| `/v1/categories` | `categories` |
| `/v1/category-rules` | `category_rules` |

## Local development

```bash
pnpm --filter @quillon/svc-budgeting dev
```

Runbook: [`docs/runbooks/budgeting.md`](../../docs/runbooks/budgeting.md)
