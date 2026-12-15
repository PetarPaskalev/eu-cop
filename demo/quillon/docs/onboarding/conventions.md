# Conventions

## Code
- TypeScript strict mode everywhere. No `any` without a comment explaining why.
- Amounts are integer cents with a currency (ADR-0008). Field names end in `_cents`.
- Status changes go through `assertTransition` in the domain module; never `UPDATE ... SET status` by hand.
- Repositories filter soft-deleted rows in every query (ADR-0023).
- New endpoints need: zod schema, OpenAPI entry, route test, scope in `requireScope`.

## Naming
- Services: kebab-case directory, `@quillon/svc-<name>` package.
- Events: `<service>.<entity>.<event>` in snake_case.
- Tables: plural snake_case; one schema per service.

## Pull requests
- Small and focused; link the ticket (`QL-1234`).
- Two approvals for changes in `services/ledger`, `services/payments` and `infra/`.
- Screenshots for UI changes in all three app languages (en, de, nl at minimum).
