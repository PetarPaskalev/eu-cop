# Architecture

## Request flow

Browser → Vercel (fra1) → Next.js route handlers → Prisma → PostgreSQL (RDS, eu-central-1).
Uploads (CVs, interview recordings) go straight to S3 (eu-central-1) via presigned URLs.

## Background work

There is no separate worker. Long-running work (CV parsing, scoring, interview insights) is started with `waitUntil` from the request that created it (`lib/queue.ts`). The nightly retention purge runs as a Vercel Cron job.

## AI providers

| Feature | Provider | Code |
|---|---|---|
| CV parsing | Lexiq (`lexiq-extract-2.1`) | `lib/ai/cv-parser.ts` |
| Match Score | in-house (ranker v3) | `lib/ai/ranking/score.ts` |
| Mila (candidate coach) | Mistral (`mistral-medium`) | `app/api/assistant/chat/route.ts` |
| Job-ad wording | Mistral (`mistral-small`) | `lib/ai/job-ad-assistant.ts` |
| Interview transcription | Mistral (`voxtral-mini`) | `lib/ai/interview/transcribe.ts` |
| Interview affect signals | in-house affect service (flagged off) | `lib/ai/interview/affect.ts` |

## Data model

See `prisma/schema.prisma`. Key entities: `Company` (employer workspace, VAT, seats), `Job`, `CandidateProfile`, `Application` (with `fitScore`), `Interview`, `CandidateSubscription` (Premium).

## Multi-tenancy

Every employer query is scoped by `companyId`; `requireRecruiter(companyId)` in `lib/auth.ts` checks membership.

## i18n

`en` (default), `nl`, `bg`. Messages in `locales/`. Legal pages are Markdown in `content/legal/`, localised where a translation exists.
