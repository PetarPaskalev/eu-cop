# telephony

Call records, phone numbers, IVR menus and queues.

Owner: `@quillon/customer-care` · Port: `4170` · Spec: [`openapi/telephony.yaml`](../../openapi/telephony.yaml)

## Resources

| Resource | Table |
|---|---|
| `/v1/call-records` | `call_records` |
| `/v1/queues` | `queues` |

## Local development

```bash
pnpm --filter @quillon/svc-telephony dev
```

Runbook: [`docs/runbooks/telephony.md`](../../docs/runbooks/telephony.md)
