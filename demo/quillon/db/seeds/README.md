# Seeds

Local and CI databases are seeded from the JSON fixtures in `seed/` at the repository root:

```bash
pnpm db:migrate
pnpm db:seed --only merchants,mcc,categories,card-products
pnpm db:seed --market de   # demo customers for one market
```

Rules:
- Fixtures are synthetic. Never copy production rows into `seed/`.
- IBANs in fixtures are checksum-valid but belong to no real account.
- The seeder is idempotent: rows are upserted on their natural key (`code`, `key`, `mcc`, ...).
