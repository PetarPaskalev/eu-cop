# HireFlow

HireFlow is a recruitment platform for European hiring teams. Employers publish jobs, get every application screened and ranked, run async video interviews and manage their pipeline. Candidates get a free profile, apply in one click, and can chat with Mila, our career coach. Students can sign up for weekend and holiday jobs.

Production: https://hireflow.eu · Locales: `en`, `nl`, `bg`

## Stack

- Next.js 16 (App Router) + React 19, TypeScript
- next-intl for i18n (`locales/*.json`, routing in `i18n/routing.ts`)
- Prisma + PostgreSQL (AWS RDS, eu-central-1)
- Auth.js (magic link via Resend, LinkedIn)
- Stripe (employer seats, candidate Premium)
- Mistral (EU) and Lexiq for AI features, see `lib/ai/`
- Vercel (fra1) for hosting, Vercel Cron for nightly jobs

## Getting started

```bash
cp .env.example .env.local   # fill in keys from 1Password ("HireFlow dev")
npm install
npx prisma migrate dev
npm run dev
```

## Layout

```
app/[locale]/(candidate)   candidate-facing pages (jobs, apply, profile, students, premium)
app/[locale]/(employer)    employer app (dashboard, jobs, candidates, interviews, billing)
app/api                    route handlers (signup, applications, billing, webhooks, cron)
lib/ai                     CV parsing, Match Score, Mila, job-ad wording, interview insights
lib/screening              screening pipeline + auto-screening rules
lib/validation             phone (NL/BG), Dutch postcode, EGN, VAT format checks
config/                    pricing, feature flags, retention, consent categories, markets
content/legal              terms, privacy policies (en/nl/bg), DPA, sub-processors
infra/terraform            AWS resources (RDS, S3)
```

## Feature flags

Static flags live in `config/feature-flags.ts`; per-workspace overrides are stored in `Company.flags`. See `lib/flags.ts` for the resolution rules.

## Screening

Each new application goes through `lib/screening/pipeline.ts`: parse CV → Match Score → auto-screening rule. Jobs have auto-screening on by default with a threshold of 45; recruiters can change it under job settings. Details on the Match Score in `docs/ai/ranking.md`.

## Tests

```bash
npm test            # unit tests (Vitest)
npm run typecheck   # tsc --noEmit
```

## Deploys

`main` deploys to production on Vercel. Migrations run in the build step (`prisma migrate deploy`).
