# Service template

New services start from the same layout:

```
services/<name>/
  src/index.ts          Fastify bootstrap, autoloads src/routes
  src/config.ts         zod-validated environment
  src/routes/*.ts       one plugin per resource
  src/domain/*.ts       zod schemas, transitions, pure rules
  src/repo/*.repo.ts    SQL; every method filters deleted_at
  test/*.test.ts        domain, route (inject) and repository tests
openapi/<name>.yaml     contract (ADR-0012)
infra/k8s/base/<name>/  deployment, service, hpa, pdb
db/migrations/          schema changes (forward-only, ADR-0044)
```

Checklist before the first production deploy:

1. Alerts in `infra/monitoring/alerts/<name>.yaml` with runbook anchors.
2. Runbook in `docs/runbooks/<name>.md`.
3. Owner team in `.github/CODEOWNERS`.
4. Database role with privileges on its own schema only.
5. Load test of the hot path with production-like data volumes.
