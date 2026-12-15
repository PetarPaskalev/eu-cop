# statements

Monthly account statements and statement exports.

Owner: `@quillon/finance-eng` · Port: `4250` · Spec: [`openapi/statements.yaml`](../../openapi/statements.yaml)

## Resources

| Resource | Table |
|---|---|
| `/v1/statements` | `statements` |
| `/v1/statement-exports` | `statement_exports` |

## Local development

```bash
pnpm --filter @quillon/svc-statements dev
```

Runbook: [`docs/runbooks/statements.md`](../../docs/runbooks/statements.md)
