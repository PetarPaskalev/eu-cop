# scheduler

Cron-like job definitions and job runs.

Owner: `@quillon/platform` · Port: `4340` · Spec: [`openapi/scheduler.yaml`](../../openapi/scheduler.yaml)

## Resources

| Resource | Table |
|---|---|
| `/v1/jobs` | `jobs` |
| `/v1/job-runs` | `job_runs` |

## Local development

```bash
pnpm --filter @quillon/svc-scheduler dev
```

Runbook: [`docs/runbooks/scheduler.md`](../../docs/runbooks/scheduler.md)
