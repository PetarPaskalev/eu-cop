# workforce

Staff, shifts, skills, schedules and human QA scorecards.

Owner: `@quillon/customer-care` · Port: `4180` · Spec: [`openapi/workforce.yaml`](../../openapi/workforce.yaml)

## Resources

| Resource | Table |
|---|---|
| `/v1/staff-members` | `staff_members` |
| `/v1/qa-scorecards` | `qa_scorecards` |

## Local development

```bash
pnpm --filter @quillon/svc-workforce dev
```

Runbook: [`docs/runbooks/workforce.md`](../../docs/runbooks/workforce.md)
