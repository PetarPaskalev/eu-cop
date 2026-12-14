# EU Cop backend design

Date: 2026-12-14. Owner: backend session. The frontend session owns `web/` and `marketing/`.
Research behind this design: `research/01`–`04`.

## Intent

EU Cop is the user's entry for SubQ's Contextmaxxing Competition. It reads a **whole code repository together with the whole text of the applicable EU and national laws** in one SubQ Savant context (4M tokens). From that it:

1. infers an **applicability profile** from code evidence: target countries, B2B/B2C, minors, AI Act role and risk class for each feature, and GDPR role for each data flow;
2. audits the repo against the law that the profile makes applicable. Each finding carries a reasoning chain: code evidence (file:line) → applicability → legal provision (EU or national, in the original language) → finding → fix.

It is used in three ways: as a **CI check** on pull requests, as a **chat agent** over the same cached context, and through a **web app**, which the frontend session builds against the API below.

It ships with an **eval system that we own**. The ideas come from Langfuse (traces, scores, datasets, experiments, LLM-as-judge, annotation queues, versioned prompts), but the code is ours, with no Langfuse dependency. The eval proves the auditor's decisions are good and compares it with a RAG baseline.

Success means a working product that runs end to end on the seeded demo app **HireFlow**, with honest eval numbers and the "flip test": one small change reshapes the whole legal picture, and EU Cop explains why.

## Goals / non-goals / anti-goals

- Goals:
  - Two-stage audit with checkable citations.
  - CI action.
  - Chat agent.
  - HTTP API for the web app.
  - Self-built eval with an auditor-vs-RAG comparison.
  - Obsidian vault and `.canvas` export.
  - HireFlow demo, answer keys and flip variants.
- Non-goals:
  - Legal advice.
  - Full coverage of every EU act. The corpus is the one in `corpus/`.
  - Multi-tenant SaaS billing.
  - Support for non-GitHub CI.
- Anti-goals (these make it a failure even if it runs):
  - Hardcoded country or rule tables. National differences must come from the law texts in context.
  - Unverified citations shown as fact.
  - Draft law presented as in force.
  - Eval numbers that leak the answer key into the model context.

## Constraints (measured or verified)

- SubQ API:
  - OpenAI-compatible, base URL `https://api.subq.ai/v1`, model `subq-savant-1.4`, 4M context.
  - AI SDK 7 has the official `@ai-sdk/subquadratic` provider.
- Caching:
  - Implicit; send the same `prompt_cache_key` to get hits.
  - Measured: 851k tokens took 35 s to first token cold and 3–4.6 s warm. The cache held across a 10-minute idle gap.
- Tools and `response_format` cannot be combined in one call. Audit stages use structured output with no tools; chat uses tools with no structured output.
- Reasoning often comes back encrypted, so the product never relies on showing raw reasoning. Chains are explicit output fields.
- Throughput:
  - Default limits mean only about one multi-million-token request can be in flight. All calls go through one semaphore.
  - Content streams at about 58 tok/s, so a large stage 2 takes minutes. Audits run as background jobs.
- Token counts:
  - No public tokenizer. Estimate with `o200k_base` × a language factor: 1.07 for code/English, 1.3 for nl/de/bg/fr.
  - Keep the full prompt under 3.5M.
- Corpus: about 640k tokens in force plus drafts. Drafts are loaded only as context, labelled DRAFT, and are never the sole basis of a finding.

## Approaches considered

1. **TypeScript engine as a standalone HTTP service, with the Next.js frontend as a client (chosen).**
   - Clean ownership split (the frontend owns `web/`).
   - Long-running audits fit a long-lived server better than serverless functions.
   - One language end to end, including eval.
2. A TS core imported directly into Next.js API routes. Fewer processes, but it puts backend code in the frontend's folder and runs into function time limits on 3–6 minute audits.
3. A Python monolith (FastAPI with Inspect AI). Strong eval tooling, but two languages for a solo builder, and no first-party AI SDK provider or useChat streaming.

## Architecture (`engine/`)

```
corpus/ (EU + national texts + meta)          demo/hireflow/ (+ flip variants)
        │                                                │
  corpus loader + article index              packer (NNNN| line numbers, manifest)
        └──────────────┬─────────────────────────────────┘
          prompt builder: [system][LAW][REPO][task]   cache key = sha256(corpus_v, repo_hash, prompt_v)
                       │
          SubQ gateway (AI SDK, semaphore, retries, usage → trace)
                       │
   auditor: stage1 (profile JSON) → verify → stage2 (findings JSON) → verify → repair once
                       │
   store (SQLite, node:sqlite): audits, traces, observations, scores, datasets, experiments, annotations
                       │
   ┌──────────────┬─────────────┬───────────────┬────────────────┐
   CLI (eu-cop)   HTTP API      chat agent       eval (experiments, scorers, judge, RAG baseline)
   + GitHub       (Hono, SSE)   (streamText +    + annotation queue
   Action                       tools, cached)
   emitters: findings.json · results.sarif · summary.md · PR review · Obsidian vault.zip · audit.canvas
```

### Modules

- **corpus**
  - Loads `corpus/**/*.txt` + `.meta.json`.
  - Builds an article index for each law (EN/NL/BG/DE/FR article heading patterns).
  - Corpus version = hash of all texts.
  - Renders each law as `<law id jurisdiction layer status language version_date>…</law>`, with drafts carrying `status="draft"` and a DRAFT banner.
- **pack**
  - Deterministic file order and gitignore-aware.
  - Excludes lockfiles, binaries, vendored code and secrets.
  - Every line is prefixed `NNNN|` with no trimming, so file:line citations can be checked mechanically.
  - Writes a manifest (files, hashes, token estimate).
- **subq gateway**
  - `@ai-sdk/subquadratic`, with `prompt_cache_key` via provider options.
  - A single in-flight semaphore for large prompts, plus retry/backoff on 429/5xx.
  - Handles `finish_reason: length`.
  - Records a generation observation for each call: model, prompt version, tokens (prompt, cached, completion, reasoning), latency, cost estimate.
- **audit**
  - Stage 1 → `ApplicabilityProfile`. Stage 2 → `Finding[]`, with the profile in the task suffix so the law+repo prefix is a cache hit.
  - Zod schemas → json_schema.
  - Profile overrides re-run stage 2 only.
  - Diff mode (CI): the prefix is the base commit's pack. The task carries the PR diff and asks for findings introduced or resolved by the diff.
- **verify** (no LLM):
  - the evidence file exists, the lines are in range, and the snippet matches the file text (normalised whitespace);
  - the cited law exists, the article exists in the index, and the quote is found in that article (normalised);
  - a draft law cited as the only basis gets flagged.
  - Failures get one repair round; anything still failing is kept but marked `citation_check.*=false` and shown as unverified.
- **emit**
  - SARIF 2.1.0 (rule per provision, location per evidence).
  - Markdown summary.
  - PR review comments (new findings only).
  - Obsidian vault: one note per finding, provision, profile field and file, linked with `[[wikilinks]]`.
  - JSON Canvas.
- **store**: SQLite via `node:sqlite`, one file at `engine/data/eu-cop.db`.
- **server**: Hono on `:8787`, CORS for the web app, SSE for progress, AI SDK UI message stream for chat.
- **chat**
  - System prompt plus the same [LAW][REPO] prefix plus the audit result, with the same cache key, so each turn is a warm cache hit.
  - Tools: `open_file(path,start,end)`, `get_provision(law_id,article)`, `get_finding(id)`, `list_findings(filter)`, `rerun_with_override(field,value)` (queues a job).
  - AI Act Art. 50(1) notice in the system greeting.
- **cli**: `eu-cop audit <path> [--diff base..head] [--out dir] [--format json,sarif,md,vault,canvas]`, `eu-cop serve`, `eu-cop eval run --dataset hireflow --target auditor|rag`, `eu-cop eval report`.
- **action** (`action/action.yml`): composite action that runs the CLI.
  - Uploads SARIF, posts a single PR review and writes a job summary.
  - Same-repo PRs only by default; the README documents a fork-safe `workflow_run` variant.

## Eval system (Langfuse-inspired, our own code)

| Langfuse idea | Ours |
|---|---|
| Traces / observations | Every audit, chat turn and experiment item is a **trace**, with **observations** (spans: pack, stage1, verify, stage2, judge; generations: each LLM call with tokens, cached tokens, latency, cost) |
| Scores | `{name, value (numeric \| categorical \| boolean), source: deterministic \| llm_judge \| human, comment}` attached to a trace, observation or finding |
| Datasets / items | `hireflow` dataset: items = repo variants (base, flips, decoy variants) with `expected` = answer-key path. **Answer keys live in `eval/answer-keys/`, never in a packed tree** |
| Experiments (dataset runs) | Run a target (`auditor@prompt_v`, `rag-baseline@v`) over a dataset → one trace per item + scores → aggregate. Side-by-side comparison of runs |
| LLM-as-judge evaluators | Rubric template judging each finding's chain (evidence relevance, applicability logic, provision fit, fix quality, 1–5 each), reference-guided by the answer key. Judge model is configurable; the default is Savant, flagged `self_judge=true` in results. Using another provider's key when present is supported |
| Annotation queues | Human labels on findings and chains (agree/disagree plus rubric) → **judge-human agreement** metric to calibrate the judge |
| Prompt management | Prompts are versioned files; hash and version recorded on every trace and experiment |

Deterministic scorers:
- **finding matcher**: one-to-one assignment over (location overlap, provision match incl. accepted alternatives, topic). Reports precision, recall, F1, strict and lenient, and false positives on decoys.
- **profile accuracy**: field by field.
- **citation validity**: % evidence verified, % quotes verified.
- **flip consistency**: expected findings appear or disappear between base and variant.

RAG baseline:
- Same model, same schemas, same task.
- Context = top-k chunks from BM25 over code and law chunks (plus multilingual embeddings if they run locally in reasonable time), with no whole-repo or whole-law context.

## HTTP API (contract for `web/`)

Base `http://localhost:8787`. JSON unless noted. TS types are exported from `engine/src/contract.ts`.

- `POST /api/audits` `{source: {kind:"path"|"git", value}, options?: {diff?}}` → `{audit_id}`
- `GET /api/audits` → recent audits.
- `GET /api/audits/:id` → `{id, status, stage, profile, findings, usage, corpus_version, prompt_version, created_at}`
- `GET /api/audits/:id/events`: SSE events `stage`, `finding`, `usage`, `done`, `error`.
- `PATCH /api/audits/:id/profile` `{overrides:[{field,value,note}]}` → new audit revision (stage 2 re-run).
- `POST /api/audits/:id/chat`: AI SDK UI message stream (`useChat` with `api` set to this URL).
- `GET /api/audits/:id/export/(vault.zip|audit.canvas|results.sarif|summary.md)`
- `GET /api/corpus` → laws with metadata (status, dates, language, licence). `GET /api/corpus/:law_id/:article` → article text.
- `GET /api/files/:audit_id?path=&start=&end=` → code lines for the evidence pane.
- Eval:
  - `GET /api/eval/datasets`
  - `GET /api/eval/experiments`, `GET /api/eval/experiments/:id`, `GET /api/eval/compare?a=&b=`
  - `GET /api/traces?audit_id=`, `GET /api/traces/:id`
  - `GET /api/annotations/queue`, `POST /api/annotations`

`Evidence`, `ApplicabilityProfile` and `Finding` shapes are as sent to the frontend on 2026-12-14. `contract.ts` is the source of truth.

## HireFlow demo

- A realistic Next.js hiring-platform codebase in `demo/hireflow/`. It is B2B (employers buy it) and B2C-like (candidates; a paid "Premium candidate" plan).
- Signals: nl/bg locales, EUR, Bulgarian phone formats, a Dutch privacy page, terms with governing law.
- Traps are grounded in the corpus texts, e.g.:
  - an age gate that doesn't match a target country's consent age;
  - a CV-ranking AI (Annex III employment);
  - emotion analysis in video interviews (Art. 5);
  - auto-reject without human review (GDPR Art. 22);
  - a non-disclosed AI chatbot (Art. 50);
  - Bulgarian national ID collection;
  - candidate data retention against national employment rules;
  - consumer-subscription dark patterns and the withdrawal button;
  - a processor agreement missing Art. 28 terms.
- Decoys are included.
- Flip variants are patches, e.g. no consumer plan, no `bg` locale, no student jobs, emotion flag on.

## Left to the builder

- Prompt wording.
- Exact SQLite schema.
- Chunk sizes for the RAG baseline.
- Article-heading regexes.
- UI copy of PR comments.
- Hosting is open: local plus Docker first. Vercel Services or a container host later, with the user's say.
