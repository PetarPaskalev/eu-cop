# ledger

Double-entry ledger: accounts, journals, entries and balances.

Owner: `@quillon/finance-eng` · Port: `4240` · Spec: [`openapi/ledger.yaml`](../../openapi/ledger.yaml)

## Resources

| Resource | Table |
|---|---|
| `/v1/ledger-accounts` | `ledger_accounts` |
| `/v1/entries` | `entries` |
| `/v1/journals` | `journals` |
| `/v1/balances` | `balances` |

## Local development

```bash
pnpm --filter @quillon/svc-ledger dev
```

Runbook: [`docs/runbooks/ledger.md`](../../docs/runbooks/ledger.md)
