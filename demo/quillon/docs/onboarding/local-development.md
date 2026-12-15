# Local development

```bash
corepack enable
pnpm install
docker compose up -d postgres kafka redis
pnpm db:migrate && pnpm db:seed --market de
pnpm --filter @quillon/svc-payments dev
pnpm --filter @quillon/web dev
```

- Services read configuration from environment variables with safe local defaults (`src/config.ts`).
- The web app expects the BFF on `localhost:4000`; start it with `pnpm --filter @quillon/svc-gateway-bff dev`.
- Database tests are skipped unless `QUILLON_DB_TESTS=1` is set; CI sets it.
- Never point a local service at a staging or production database.
