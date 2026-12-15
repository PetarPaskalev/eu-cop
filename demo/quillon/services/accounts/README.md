# accounts

Customer profiles, devices, sessions and addresses.

Owner: `@quillon/core-identity` · Port: `4100` · Spec: [`openapi/accounts.yaml`](../../openapi/accounts.yaml)

## Resources

| Resource | Table |
|---|---|
| `/v1/profiles` | `profiles` |
| `/v1/devices` | `devices` |
| `/v1/sessions` | `sessions` |
| `/v1/addresses` | `addresses` |
| `/v1/notification-settings` | `notification_settings` |

## Local development

```bash
pnpm --filter @quillon/svc-accounts dev
```

Runbook: [`docs/runbooks/accounts.md`](../../docs/runbooks/accounts.md)
