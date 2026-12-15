# Quillon

Quillon is a money app for people in Germany, France and the Netherlands: a current account with cards, savings vaults, budgeting, "Pay Later" instalments, a dental-and-glasses health top-up, and a team of autonomous agents that do the busywork (Quill in chat, Lena on the phone, Adjuster for claims, Verifier for onboarding, Credit Copilot for Pay Later limits, Growth for offers).

Banks can embed the same agents in their own apps through the white-label **Quillon Agent SDK** (`packages/partner-sdk`), administered in the partner console.

Production: https://app.quillon.eu · Locales: `en`, `de`, `fr`, `nl`

## Legal entities

| Entity | Role |
|---|---|
| Quillon B.V., Amsterdam | operates the app and the agents, partner SDK licensor |
| Quillon Credit GmbH, Berlin | lender for Pay Later |
| Quillon Versicherung AG, Hamburg | insurer for Quillon Care+ (dental and glasses top-up) |

All production workloads run in AWS eu-central-1 (Frankfurt), DR in eu-west-1.

## Layout

```
agents/            agent manifests, prompts, tool schemas, policies and evals (one folder per agent)
apps/web           Next.js customer web app + ops back office ((ops) route group)
apps/mobile        React Native app (iOS/Android), includes Quillon Teen
apps/partner-console  Next.js console for partner banks (tenants, API clients, usage)
services/          Fastify (TypeScript) and FastAPI (Python) microservices, one per bounded context
packages/          shared libraries (@quillon/*): llm, speech, affect, scorecard, medcodes, telemetry, partner-sdk, ...
db/migrations      Postgres migrations (sqitch-style numbering, applied by services/scheduler on deploy)
infra/             terraform (envs + modules), k8s (kustomize), feature flags per environment
locales/           translations per language and namespace
openapi/           public and internal API specs
docs/              ADRs, runbooks, DPIA drafts, legal templates, partner docs
seed/              fixtures for local development and e2e tests
```

## Getting started

```bash
corepack enable
pnpm install
cp .env.example .env.local   # values from 1Password vault "Quillon dev"
pnpm db:up && pnpm db:migrate
pnpm dev                      # web on :3000, bff on :4000, services on :41xx
```

Agents run locally against the `northwind` sandbox key; see `packages/llm/README.md`.

## Feature flags

Flags live in `infra/flags/<env>.yaml` and are mounted into every pod as `/etc/quillon/flags.yaml` (see `packages/flags`). Change them by PR; production changes need a second approval from the owning team.

## Teams

| Team | Owns |
|---|---|
| team-core | accounts, identity, ledger, payments, cards |
| team-lending | lending-core, credit-copilot, scorecard |
| team-cover | claims, insurance-policies, adjuster, medcodes |
| team-care | telephony, support-desk, workforce, concierge-voice, affect, speech |
| team-growth | engage, billing, rewards, referrals, growth agent |
| team-platform | infra, llm, memory, telemetry, partner-gateway, partner-sdk |
