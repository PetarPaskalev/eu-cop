# EU Cop Backend Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the EU Cop engine: a two-stage, long-context compliance auditor on SubQ Savant. It ships as a CLI, a GitHub Action, an HTTP API with a chat agent, and our own Langfuse-inspired eval, and it runs end to end on the HireFlow demo.

**Architecture:** A TypeScript service in `engine/` runs directly on Node 26 (native type stripping, no build step). One pipeline does pack → prompt → SubQ → verify → emit. The CLI, the Hono server and the eval runner all call the same pipeline. Traces and eval state live in SQLite (`node:sqlite`).

**Tech Stack:**
- Node 26.3, ESM, TypeScript (erasable syntax only), `node --test`
- `ai@7` and `@ai-sdk/subquadratic@3`, `zod@4`
- `hono` and `@hono/node-server`
- `gpt-tokenizer` (o200k_base), `ignore`, `fflate`

**Spec:** `docs/superpowers/specs/2026-12-14-eu-cop-backend-design.md`

## Global Constraints

- Node ≥ 26. `"type": "module"`. Only erasable TypeScript syntax: no `enum`, no parameter properties, no `namespace`. Relative imports end in `.ts`.
- Model `subq-savant-1.4`, base URL `https://api.subq.ai/v1`, key `SUBQ_API_KEY` read from `/Users/raptep/subq/.env.local`. Never set `temperature`. `reasoningEffort`: `high` for audit stages, `low` for chat and judge.
- Prompt section order is always `[system][LAW][REPO][task]`. Cache key = `sha256(corpus_version + repo_hash + prompt_version)`, sent both as the `x-session-id` header and as body `prompt_cache_key`.
- Prompt token budget: 3,500,000 estimated tokens. Estimate = o200k count × factor (code/en 1.07; nl, de, bg, fr 1.30).
- Never combine tools and structured output in one SubQ call.
- At most 1 in-flight SubQ request whose estimated input exceeds 1,000,000 tokens. At most 4 smaller ones.
- Every human-facing output (SARIF, Markdown, PR review, vault, canvas, and every API audit response as `disclaimer`) carries: `Not legal advice. EU Cop is an engineering aid; no findings does not mean compliant.`
- Draft laws: `status: "draft"`. Rendered with a `DRAFT – NOT IN FORCE` banner and never the sole provision of a finding (verify flags this).
- No hardcoded country or rule tables in engine code. National facts come only from corpus text.
- Answer keys live in `eval/answer-keys/` and must never be packed. Each key file contains the canary `EUCOP-CANARY-7f3a9c`, and the packer refuses any file containing it.
- Server port 8787. DB at `engine/data/eu-cop.db`. CORS origin from `WEB_ORIGIN`, default `http://localhost:3000`.
- Do not touch `web/` or `marketing/`; they belong to the frontend session. No git commits unless the user asks. The "Commit" steps below become "check `node --test` is green".

## Review Focus

1. **Stage 2 output truncated** (`finish_reason: "length"`) on a large repo. Expected: the pipeline re-asks with `max_tokens` raised once, then splits stage 2 into topic batches. It must never crash the audit or save half-parsed JSON. Test in Task 8.
2. **Repo bigger than the budget.** Expected: a typed `BudgetError` that names the 5 largest directories and suggests `--exclude`, before any API call. Test in Task 4.
3. **Quotes that differ only in whitespace, Unicode form (NFC/NFD), smart quotes or soft hyphens**, especially in Bulgarian and German text. Expected: these still verify; genuinely wrong quotes fail. Test in Task 7.
4. **SubQ 429/5xx, or a stream that ends without `[DONE]`.** Expected: up to 3 retries with backoff (1 s, 4 s, 16 s), then the audit is set to `error` and an SSE `error` event is sent. Test in Task 6.
5. **Two audits submitted at once.** Expected: the second shows `status: "queued"` and starts after the first. Test in Task 11.

---

### Task 1: Engine scaffold, env and contract types

**Files:**
- Create: `engine/package.json`, `engine/tsconfig.json`, `engine/src/env.ts`, `engine/src/contract.ts`
- Test: `engine/test/contract.test.ts`

**Interfaces:**
- Produces:
  - `loadEnv(): { SUBQ_API_KEY: string; SUBQ_BASE_URL: string; WEB_ORIGIN: string; DB_PATH: string }`
  - zod schemas and inferred types `Evidence`, `ApplicabilityProfile`, `Finding`, `Provision`, `AuditRecord`, `AuditStatus`, `Trace`, `Observation`, `Score`, `DatasetItem`, `Experiment`, `AnswerKey`, `Override`
  - `toStrictJsonSchema(schema: z.ZodType): object`
  - `DISCLAIMER: string`
- Field names match the contract sent to the frontend:
  - `Evidence {file, line_start, line_end, snippet}`
  - `Finding {id, title, severity, jurisdictions, applies_because, chain:{evidence, applicability:{profile_fields, explanation}, provisions:[{law_id, article, quote, quote_en, layer, status, url}], finding, fix:{description, patch}}, citation_check:{evidence_ok, quotes_ok, draft_only}, confidence}`
  - `ApplicabilityProfile {jurisdictions, business_model, minors, ai_features, gdpr_roles, conflicts, overrides}`
  - `patch` and `quote_en` are nullable, never optional, because SubQ strict schemas require every property.

- [ ] **Step 1: Write failing tests:**
  - `contract: every object in toStrictJsonSchema(Finding) has additionalProperties:false and all properties required`
  - `contract: Finding parses the frontend example` (paste the example from the design doc)
  - `contract: DISCLAIMER contains "Not legal advice"`
- [ ] **Step 2: Run** `cd engine && node --test test/contract.test.ts`. Expected: FAIL (module not found).
- [ ] **Step 3:** Create `package.json`:
  - deps `ai@^7`, `@ai-sdk/subquadratic@^3`, `zod@^4`, `hono`, `@hono/node-server`, `gpt-tokenizer`, `ignore`, `fflate`
  - scripts `test: node --test "test/**/*.test.ts"`, `serve: node src/server/main.ts`, `cli: node src/cli.ts`
  - bin `eu-cop: src/cli.ts`

  Create `tsconfig.json` with `noEmit`, `strict`, `allowImportingTsExtensions`, `erasableSyntaxOnly`, `module: nodenext`. Run `npm install`. Implement the contract with `z.toJSONSchema` plus a walker that sets `additionalProperties:false` and makes `required` cover every property.
- [ ] **Step 4: Run** `npm test`. Expected: PASS.
- [ ] **Step 5:** Send the frontend session the path `engine/src/contract.ts`.

### Task 2: Corpus loader, article index, rendering

**Files:**
- Create: `engine/src/corpus/load.ts`, `engine/src/corpus/articles.ts`, `engine/src/corpus/render.ts`
- Test: `engine/test/corpus.test.ts`

**Interfaces:**
- Produces:
  - `loadCorpus(root = "../corpus"): Corpus` where `Corpus = {version: string, laws: Law[]}` and `Law = {id, meta, text, articles: ArticleIndex}`. The `_raw` folder is skipped.
  - `ArticleIndex = Map<string, {label: string, start: number, end: number}>`, keyed by normalised label such as `"50"`, `"25в"`, `"26"`, `"L. 34"`.
  - `findArticle(law: Law, ref: string): {label, text} | null`. Accepts "Art. 50(1)", "Article 50", "чл. 25в", "§ 26", "art. 5 UAVG", "Artikel 5".
  - `renderCorpus(c: Corpus): string`. Produces `<law id="…" jurisdiction="…" layer="…" status="…" language="…" version_date="…">…</law>` blocks: EU first, then national alphabetically, drafts last with the banner.

- [ ] **Step 1: Write failing tests** against the real `corpus/`:
  - `findArticle(ai-act, "Art. 50(1)")` text includes "natural persons"
  - `findArticle(bg-zzld, "чл. 25в")` text includes "14 години"
  - `findArticle(nl-uavg, "artikel 5")` text includes "zestien jaren"
  - `findArticle(de-bdsg, "§ 26")` is non-null
  - `findArticle(fr-loi-78-17-informatique-libertes, "article 45")` is non-null
  - `findArticle(be-wet-2018-07-30-gegevensbescherming, "art. 7")` text includes "13 jaar"
  - `loadCorpus().version` is stable across two loads and changes if one text changes (use a tmp copy)
  - `renderCorpus` puts `DRAFT – NOT IN FORCE` exactly inside the blocks of laws whose meta status is draft
  - every in-force law has ≥ 5 indexed articles
- [ ] **Step 2: Run** `node --test test/corpus.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement. The heading regex runs per language at line start: `^(Article|Artikel|Art\.|Чл\.|§)\s*([0-9]+[a-zа-я]*)`. French Code-style labels go to `L. NNN` if present. The version is the sha256 of sorted `id + text` pairs. If the files show other heading forms, adjust the regex to cover them.
- [ ] **Step 4: Run** the tests. Expected: PASS.

### Task 3: Repo packer

**Files:**
- Create: `engine/src/pack/pack.ts`
- Create fixture: `engine/test/fixtures/mini-repo/` with `app/signup/page.tsx`, `locales/nl.json`, `package-lock.json`, `.env`, `logo.png`, `src/a.ts`, `src/b.ts`
- Test: `engine/test/pack.test.ts`

**Interfaces:**
- Produces:
  - `packRepo(root: string, opts?: {exclude?: string[]}): Pack`
  - `Pack = {root, hash, files: PackedFile[], text: string, manifest: {file_count, bytes, est_tokens, by_dir: Record<string, number>}}`
  - `PackedFile = {path, lines: string[], sha}`
  - `readLines(pack: Pack, file: string, start: number, end: number): string[] | null`

- [ ] **Step 1: Write failing tests:**
  - output contains `<file path="app/signup/page.tsx">` and the first line prefixed `0001| `
  - files are ordered by path
  - excludes `package-lock.json`, `.env`, `logo.png`, `node_modules/`, and `.gitignore`d paths
  - throws `CanaryError` when any file contains `EUCOP-CANARY-7f3a9c`
  - throws when root path includes `eval/answer-keys`
  - `hash` is the same for identical trees and changes on a one-byte edit
  - `readLines(pack, "src/a.ts", 1, 2)` returns raw lines without the prefix
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3:** Implement with `ignore` for `.gitignore`. Hard excludes: lockfiles, binaries detected by NUL byte in the first 8 KB, `.env*`, and files over 1 MB. Line numbers are 4 digits, widening for files over 9,999 lines. The token estimate comes from Task 4's `estimateTokens`.
- [ ] **Step 4: Run.** Expected: PASS.

### Task 4: Token estimate, prompt builder, cache key

**Files:**
- Create: `engine/src/prompt/tokens.ts`, `engine/src/prompt/build.ts`
- Test: `engine/test/prompt.test.ts`

**Interfaces:**
- Produces:
  - `estimateTokens(text: string, lang: "code"|"en"|"nl"|"de"|"bg"|"fr"): number`
  - `buildPrefix(corpus: Corpus, pack: Pack, promptVersion: string): {system: string, prefix: string, cacheKey: string, estTokens: number}`
  - `class BudgetError extends Error { largestDirs: Array<[string, number]> }`
  - `PROMPT_BUDGET = 3_500_000`

- [ ] **Step 1: Write failing tests:**
  - the prefix contains `<LAW>` before `<REPO>`
  - the cacheKey is identical for the same corpus, pack and version, and differs when any one of them changes
  - `estimateTokens("x".repeat(4000), "bg") > estimateTokens("x".repeat(4000), "en")`
  - a fake pack of 4M estimated tokens throws `BudgetError` with `largestDirs.length <= 5` and an error message containing `--exclude`
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3:** Implement. `system` comes from `engine/prompts/system.md`, which holds the role, the disclaimer rules, and the instruction to cite only text in context and give file:line from the `NNNN|` prefixes.
- [ ] **Step 4: Run.** Expected: PASS.

### Task 5: Store and tracing (Langfuse-style data model)

**Files:**
- Create: `engine/src/store/db.ts`, `engine/src/store/traces.ts`, `engine/src/store/audits.ts`, `engine/src/store/eval.ts`
- Test: `engine/test/store.test.ts`

**Interfaces:**
- Produces:
  - `openDb(path: string): Db` (runs migrations; `":memory:"` is allowed)
  - Traces:
    - `startTrace(db, {name, kind: "audit"|"chat"|"experiment_item"|"judge", audit_id?, metadata}): Trace`
    - `startObservation(db, trace_id, {type: "span"|"generation", name, parent_id?, input?}): Observation`
    - `endObservation(db, id, {output?, usage?: {prompt_tokens, cached_tokens, completion_tokens, reasoning_tokens}, model?, prompt_version?, latency_ms, cost_usd?, level?: "default"|"error", status_message?})`
    - `addScore(db, {trace_id, observation_id?, finding_id?, name, value: number|string|boolean, data_type: "numeric"|"categorical"|"boolean", source: "deterministic"|"llm_judge"|"human", comment?})`
    - `getTrace(db, id): TraceWithObservationsAndScores`
    - `listTraces(db, {audit_id?, kind?, limit})`
  - Audits:
    - `createAudit(db, source): AuditRecord`
    - `updateAudit(db, id, patch)`
    - `getAudit(db, id)`
    - `listAudits(db)`
    - `addRevision(db, audit_id, {profile, findings, overrides})`
  - Eval:
    - `upsertDataset`
    - `createExperiment(db, {dataset_id, target, prompt_version}): Experiment`
    - `addExperimentItem`
    - `listExperiments`
    - `getExperiment`
    - `enqueueAnnotation`
    - `listAnnotationQueue`
    - `saveAnnotation`
- Cost: `cost_usd = (uncached × 0.10 + cached × 0.01 + completion × 0.50) / 1e6`, using the AI Gateway list prices from research doc 02.

- [ ] **Step 1: Write failing tests** on `:memory:`:
  - a trace with 2 observations and 1 score round-trips through `getTrace` with nesting via `parent_id`
  - cost for `{prompt:1_000_000, cached:800_000, completion:10_000}` equals `0.10*0.2 + 0.01*0.8 + 0.50*0.01` = `0.033`
  - `listTraces({audit_id})` filters
  - an audit revision increments `revision`
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3:** Implement. JSON columns are stored as TEXT; ids come from `crypto.randomUUID()`.
- [ ] **Step 4: Run.** Expected: PASS.

### Task 6: SubQ gateway

**Files:**
- Create: `engine/src/subq/gateway.ts`, `engine/scripts/smoke-subq.ts`
- Test: `engine/test/gateway.test.ts`

**Interfaces:**
- Consumes: Task 5 tracing, Task 1 env.
- Produces:
  - `createGateway({apiKey, baseURL, fetch?, db}): Gateway`
  - `Gateway.structured<T>({schema: z.ZodType<T>, system, prefix, task, cacheKey, trace_id, name, effort, maxOutputTokens}): Promise<{object: T, usage, finishReason}>`
  - `Gateway.chatModel(cacheKey): LanguageModel`, for `streamText`
  - `class TruncatedError extends Error`
  - `class UpstreamError extends Error { status }`

- [ ] **Step 1: Write failing tests** using a fake `fetch` that records requests and returns canned OpenAI-format JSON:
  - the request body has `prompt_cache_key === cacheKey` and the header `x-session-id === cacheKey`
  - the body has no `temperature`, and `reasoning_effort` is `"high"`
  - a 429 then a 200 resolves after 2 calls (inject a backoff of 0 ms)
  - 4 consecutive 500s reject with `UpstreamError`
  - `finish_reason:"length"` rejects with `TruncatedError`
  - a generation observation is stored with `cached_tokens` taken from `usage.prompt_tokens_details.cached_tokens`
  - two concurrent calls with an estimated input over 1M never overlap (fake fetch with delays; assert max concurrency = 1)
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3:** Implement:
  - `createSubquadratic({apiKey, baseURL, fetch: wrapped})`. The wrapped fetch injects `prompt_cache_key` into the JSON body and sets `x-session-id`.
  - `generateText` with `Output.object({schema})` and `providerOptions.subquadratic.reasoningEffort`.
  - Semaphores: one for large requests (1) and one for small requests (4).
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Live check.** `node scripts/smoke-subq.ts` sends the same ~200k-token prefix twice with the same key. Expected: the second call prints `cached_tokens > 0`. If not, switch injection to whichever of header or body works and note it in the design doc.

### Task 7: Citation verifier

**Files:**
- Create: `engine/src/audit/verify.ts`
- Test: `engine/test/verify.test.ts`

**Interfaces:**
- Consumes: `Pack`/`readLines` (Task 3) and `Corpus`/`findArticle` (Task 2).
- Produces:
  - `normalize(s: string): string`. Applies NFC, lowercases, folds smart quotes to plain, strips soft hyphens and `NNNN| ` prefixes, and collapses whitespace.
  - `verifyEvidence(pack, ev: Evidence): boolean`
  - `verifyProvision(corpus, p: Provision): {ok: boolean, reason?: "unknown_law"|"unknown_article"|"quote_not_found"}`
  - `verifyFinding(pack, corpus, f: Finding): Finding`, which sets `citation_check`. `draft_only` is true when every provision has status draft.

- [ ] **Step 1: Write failing tests:**
  - evidence whose snippet has different indentation still verifies
  - an out-of-range `line_end` fails
  - the BG quote "лице, ненавършило 14 години" written with an NFD-decomposed letter, a non-breaking space and a soft hyphen still verifies against `чл. 25в`
  - the same quote with "16 години" fails with `quote_not_found`
  - an unknown article fails with `unknown_article`
  - a finding whose only provision is from `digital-fairness-act-com-2026-1100-draft` gets `draft_only:true`
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3:** Implement. The quote search runs within the cited article's text first. If it is not found there, a match elsewhere in the same law is accepted but the article is marked mismatched (`reason: "quote_not_found"`).
- [ ] **Step 4: Run.** Expected: PASS.

### Task 8: Audit pipeline (stage 1, stage 2, repair, overrides, diff mode)

**Files:**
- Create: `engine/src/audit/pipeline.ts`, `engine/src/audit/prompts.ts`
- Create prompts: `engine/prompts/system.md`, `engine/prompts/stage1.md`, `engine/prompts/stage2.md`, `engine/prompts/repair.md`, `engine/prompts/diff.md`
- Test: `engine/test/pipeline.test.ts`

**Interfaces:**
- Consumes: Tasks 2–7.
- Produces:
  - `loadPrompts(): {version: string, get(name): string}`. The version is the sha256 of all prompt files, truncated to 12 characters.
  - `runAudit({gateway, db, corpus, pack, audit_id, overrides?, diff?: {base: Pack, patch: string}, onEvent}): Promise<{profile, findings, trace_id}>`
  - `AuditEvent = {type:"stage", stage:"pack"|"stage1"|"verify1"|"stage2"|"verify2"|"done"} | {type:"finding", finding} | {type:"usage", usage} | {type:"error", message}`

What the prompts require:
- **stage1** instructs the model to:
  - fill every profile field with file:line evidence and a confidence;
  - list conflicting signals and say how each was resolved;
  - decide the AI Act role and risk class per feature, citing the article;
  - decide the GDPR role per data flow.
- **stage2** receives the profile JSON and requires:
  - an `applies_because` that cites profile evidence;
  - at least one provision per finding, quoted verbatim from the `<law>` text in its original language, with an English gloss in `quote_en`;
  - national provisions wherever a national text in context modifies the EU rule;
  - drafts only as supporting context;
  - consumer law only when `business_model` is `b2c` or `both`.

- [ ] **Step 1: Write failing tests** with a fake gateway that returns canned objects:
  - events arrive in the order pack, stage1, verify1, stage2, verify2, done
  - stage 2's `task` string contains the stage-1 profile JSON, and both calls use the same `cacheKey`
  - a finding with a bad quote triggers exactly one repair call; if the repair still fails, the finding is kept with `quotes_ok:false`
  - `overrides` skip stage 1: the gateway is called once, and the profile includes `overrides`
  - `TruncatedError` on stage 2 triggers one retry with `maxOutputTokens` doubled, then a fallback of three topic batches (gdpr, ai_act, consumer) whose results are merged
  - in diff mode the prefix is built from `diff.base` and `task` contains the patch
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3:** Implement. Each stage opens a span observation; the gateway records generations under it.
- [ ] **Step 4: Run.** Expected: PASS.

### Task 9: Emitters (SARIF, Markdown, PR review, Obsidian vault, JSON Canvas)

**Files:**
- Create: `engine/src/emit/sarif.ts`, `engine/src/emit/markdown.ts`, `engine/src/emit/review.ts`, `engine/src/emit/vault.ts`, `engine/src/emit/canvas.ts`
- Test: `engine/test/emit.test.ts`

**Interfaces:**
- Consumes: `ApplicabilityProfile` and `Finding[]` (Task 1).
- Produces:
  - `toSarif(audit): object`
  - `toMarkdown(audit): string`
  - `toReview(audit, {changedFiles: string[], previousFindingIds: string[]}): {body: string, comments: Array<{path, line, body}>}`
  - `toVault(audit): Uint8Array` (zip)
  - `toCanvas(audit): object`

- [ ] **Step 1: Write failing tests** using a 2-finding fixture audit:
  - **SARIF:**
    - `version === "2.1.0"`
    - one rule per distinct `law_id + article`
    - `results[0].locations[0].physicalLocation.region.startLine === evidence.line_start`
    - the `level` mapping is critical/high → `error`, medium → `warning`, low → `note`
    - `runs[0].tool.driver.name === "EU Cop"`
  - **Markdown:** contains `DISCLAIMER`, the profile table, a "DRAFT" label next to draft provisions, and an "unverified" badge when `quotes_ok` is false.
  - **Review:** comments only on changed files and only for findings not in `previousFindingIds`.
  - **Vault:** the zip has `Findings/F-001.md` containing `[[Provisions/ai-act Art. 50]]`, plus `Profile.md` and `README.md` with the disclaimer.
  - **Canvas:** every edge's `fromNode` and `toNode` exist in `nodes`, and the node types are `text` or `file`, per JSON Canvas 1.0.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3:** Implement. Zip with `fflate.zipSync`.
- [ ] **Step 4: Run.** Expected: PASS.

### Task 10: CLI

**Files:**
- Create: `engine/src/cli.ts`
- Test: `engine/test/cli.test.ts`

**Interfaces:**
- Consumes: Tasks 2–9.
- Produces these commands:
  - `eu-cop audit <path> [--out dir] [--format json,sarif,md,review,vault,canvas] [--diff <base-ref>] [--exclude glob]* [--dry-run]`
  - `eu-cop serve`
  - `eu-cop eval run --dataset hireflow --target auditor|rag [--judge]`
  - `eu-cop eval report <experiment_id>`
- Exit codes: 0 means no critical or high findings; 1 means at least one is critical or high; 2 means a usage or budget error.

- [ ] **Step 1: Write failing tests**, run as a subprocess:
  - `audit test/fixtures/mini-repo --dry-run` prints `files:`, `est_tokens:` and `cache_key:` and makes no network call (no API key is set)
  - an oversized `--exclude`-less fake exits with code 2 and the `BudgetError` message
  - `--format sarif` with an injected fake gateway (via env `EUCOP_FAKE_GATEWAY=test/fixtures/fake-audit.json`) writes `out/results.sarif`
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3:** Implement with `node:util` `parseArgs`. In diff mode, use `git worktree add` or `git archive` of the base ref into a tmp directory and pack that, and pass `git diff base...HEAD` as the patch.
- [ ] **Step 4: Run.** Expected: PASS.

### Task 11: HTTP API (Hono), job queue, SSE

**Files:**
- Create: `engine/src/server/app.ts`, `engine/src/server/jobs.ts`, `engine/src/server/main.ts`
- Test: `engine/test/server.test.ts`

**Interfaces:**
- Consumes: Tasks 5, 8 and 9. Chat comes from Task 12; eval routes from Task 14.
- Produces:
  - `createApp({db, corpus, runner: AuditRunner}): Hono`, implementing every route in the design doc's "HTTP API" section
  - `AuditRunner.enqueue(audit_id)`, a FIFO that runs one job at a time
  - `subscribe(audit_id, cb)`
- Every audit JSON response includes `disclaimer`.

- [ ] **Step 1: Write failing tests** using `app.request()` and a fake runner:
  - `POST /api/audits` returns `{audit_id}`, and an immediate GET shows `status:"queued"`
  - two POSTs: the second stays `queued` while the first is `stage1`
  - `GET /api/audits/:id/events` streams `event: stage` lines and ends after `done`
  - `PATCH /profile` creates a revision and re-queues the job with overrides
  - `GET /api/files/:id?path=src/a.ts&start=1&end=2` returns the lines
  - `GET /api/corpus` lists laws with status, and `GET /api/corpus/bg-zzld/чл.%2025в` returns text
  - the export routes return the correct content types: `application/zip`, `application/sarif+json`, `text/markdown`, `application/json`
  - the CORS header is set for `WEB_ORIGIN`
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3:** Implement. `source.kind:"git"` clones a shallow copy into `engine/data/repos/<id>`; `source.kind:"path"` is allowed only under `ALLOWED_ROOTS` (default: `demo/`).
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5:** Message the frontend session that the API is live and give the run command `cd engine && npm run serve`.

### Task 12: Chat agent

**Files:**
- Create: `engine/src/chat/tools.ts`, `engine/src/chat/agent.ts`, `engine/prompts/chat.md`
- Modify: `engine/src/server/app.ts` (route)
- Test: `engine/test/chat.test.ts`

**Interfaces:**
- Consumes: the gateway's `chatModel(cacheKey)` (Task 6), audits (Task 5), `readLines` and `findArticle`.
- Produces:
  - `chatTools(ctx)`, returning these AI SDK `tool()`s:
    - `open_file({path, start, end})`
    - `get_provision({law_id, article})`
    - `get_finding({id})`
    - `list_findings({severity?, jurisdiction?})`
    - `rerun_with_override({field, value, note})`, which enqueues a job and returns the new revision id
  - `handleChat(req, ctx): Response`, a UI message stream
- The system prompt is the same `[system][LAW][REPO]` prefix, plus the audit JSON, plus the `chat.md` rules:
  - the Art. 50(1) AI notice in the first reply;
  - cite file:line and article;
  - say "not legal advice" when asked for a verdict.

- [ ] **Step 1: Write failing tests:**
  - `open_file` returns numbered lines and rejects paths outside the pack
  - `get_provision("ai-act","Art. 50")` returns text
  - `rerun_with_override` calls `runner.enqueue`
  - `handleChat` with `MockLanguageModelV4` from `ai/test` streams a text part, and its call options carry the audit's cache key
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3:** Implement with `streamText({model, system, messages: convertToModelMessages(...), tools, stopWhen: stepCountIs(6)})`, returning `toUIMessageStreamResponse()`. Check the exact v7 names against `node_modules/ai/docs/`.
- [ ] **Step 4: Run.** Expected: PASS.

### Task 13: HireFlow demo, answer keys, flip variants (content task, parallelisable)

**Files:**
- Create: `demo/hireflow/**`, a realistic Next.js and TypeScript codebase of about 60–120 files that doesn't need to run.
- Create: `demo/variants/{no-consumer-plan,no-bg-locale,no-student-jobs,emotion-flag-on}.patch`
- Create: `eval/answer-keys/hireflow-{base,no-consumer-plan,no-bg-locale,no-student-jobs,emotion-flag-on}.json`
- Create: `eval/datasets/hireflow.json`
- Test: `engine/test/answer-keys.test.ts`

**Interfaces:**
- Consumes: the `AnswerKey` schema (Task 1), `findArticle` (Task 2), `verifyEvidence` (Task 7).
- Produces: `AnswerKey = {canary, variant, expected_profile, expected_findings: [{key, title, severity, evidence: [{file, line_start, line_end}], provisions: [{law_id, article}], accepted_alternatives: [{law_id, article}], must_not_appear?: boolean, contested: boolean, rationale}], decoys: [{file, line_start, line_end, why_not_a_finding}]}`

What HireFlow must contain:
- Signals:
  - `locales/en.json`, `nl.json`, `bg.json`
  - EUR pricing
  - Bulgarian phone validation (`+359`)
  - a Dutch privacy page
  - terms naming the governing law
  - an employer self-serve signup with company VAT fields (B2B)
  - candidate signup plus a paid "Premium candidate" plan (B2C)
- Traps: each grounded by quoting the corpus text in the answer key's `rationale`. Use the spec's list (age gate vs national consent age, CV ranking under Annex III, interview emotion analysis under Art. 5, auto-reject under Art. 22, undisclosed chatbot under Art. 50, ЕГН collection, candidate retention against BG employment provisions, subscription dark patterns and the withdrawal button, processor terms under Art. 28) plus at least 3 decoys.
- Flip variants change one thing each, and their keys state which findings appear or disappear.

- [ ] **Step 1: Write failing tests:**
  - every key file parses with `AnswerKey`
  - every key contains the canary
  - every `evidence` location exists in the matching variant tree (apply the patch to a tmp copy)
  - every `provisions` and `accepted_alternatives` entry resolves with `findArticle`
  - `packRepo("demo/hireflow")` does not throw: no canary, and no answer key under `demo/`
  - every patch applies with `git apply --check`
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3:** Write the codebase, the patches and the keys. Look up every legal claim in `corpus/` texts and `research/03`–`04`. Mark doubtful ones `contested: true`.
- [ ] **Step 4: Run.** Expected: PASS.

### Task 14: Eval system (experiments, scorers, judge, annotations, API)

**Files:**
- Create: `engine/src/eval/matcher.ts`, `engine/src/eval/scorers.ts`, `engine/src/eval/judge.ts`, `engine/src/eval/experiment.ts`, `engine/prompts/judge.md`
- Modify: `engine/src/server/app.ts` (eval routes)
- Test: `engine/test/eval.test.ts`

**Interfaces:**
- Consumes: Tasks 5, 8 and 13. RAG comes from Task 15.
- Produces:
  - `matchFindings(predicted: Finding[], expected: AnswerKey["expected_findings"]): {pairs: Array<[number, number, number]>, tp, fp, fn, precision, recall, f1, decoy_fp}`. Hungarian assignment over the similarity matrix below; pairs with similarity under 0.5 don't match.
  - `scoreProfile(pred: ApplicabilityProfile, exp): {field_accuracy: Record<string, number>, overall}`
  - `scoreCitations(findings): {evidence_valid, quotes_valid}`
  - `flipConsistency(baseRun, variantRun, keys): number`
  - `judgeFinding(gateway|otherModel, finding, expectedOrNull): {scores: {evidence, applicability, provision_fit, fix}, rationale, self_judge: boolean}`
  - `runExperiment({db, dataset, target: "auditor"|"rag", judge: boolean}): Experiment`
  - `judgeHumanAgreement(db, experiment_id): {n, agreement, cohen_kappa}`
  - Routes: `GET /api/eval/datasets`, `GET /api/eval/experiments`, `GET /api/eval/experiments/:id`, `GET /api/eval/compare?a=&b=`, `GET /api/traces`, `GET /api/traces/:id`, `GET /api/annotations/queue`, `POST /api/annotations`

Similarity used by the matcher:
```
sim = 0.5 * locationOverlap   // max IoU of line ranges in the same file, else 0
    + 0.4 * provisionMatch    // 1 if any (law_id, article) matches the expected or accepted alternatives; 0.5 if only the law matches
    + 0.1 * titleTokenJaccard
```

- [ ] **Step 1: Write failing tests:**
  - **matcher:**
    - 3 predicted vs 3 expected with one perfect pair, one provision-only pair and one miss gives `tp=2, fp=1, fn=1`
    - a finding on a decoy location counts in `decoy_fp`
    - an expected item with `must_not_appear:true` that is matched counts as an fp
  - **scoreProfile:** jurisdictions are compared as sets (Jaccard), and `business_model` exact
  - **judge:** a fake model returns rubric JSON, which is parsed into scores stored with `source:"llm_judge"`; `self_judge` is true when the judge model id starts with `subq-`
  - **agreement:** 4 human labels vs judge decisions gives the expected Cohen's kappa (worked example in the test)
  - **experiment:** with fake targets it creates one trace per dataset item and the aggregate scores
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3:** Implement. The judge uses `EUCOP_JUDGE_MODEL` (default `subq-savant-1.4`). If `ANTHROPIC_API_KEY` or `OPENAI_API_KEY` is present and `EUCOP_JUDGE_PROVIDER` is set, it uses that provider via the AI SDK instead. Findings with `contested:true` keys go to the annotation queue automatically.
- [ ] **Step 4: Run.** Expected: PASS.

### Task 15: RAG baseline

**Files:**
- Create: `engine/src/rag/chunk.ts`, `engine/src/rag/bm25.ts`, `engine/src/rag/baseline.ts`
- Test: `engine/test/rag.test.ts`

**Interfaces:**
- Consumes: `Pack`, `Corpus`, the gateway, and the stage-1 and stage-2 schemas and prompts from Task 8.
- Produces:
  - `chunkPack(pack, {lines: 60, overlap: 10}): Chunk[]`
  - `chunkCorpus(corpus): Chunk[]`, one chunk per article, split at 1,500 tokens
  - `class BM25 { constructor(chunks: Chunk[]); search(q: string, k: number): Chunk[] }`, with Unicode-aware tokenisation (`\p{L}+|\p{N}+`), lowercasing, and no stemming
  - `runRagAudit({gateway, db, corpus, pack, k: 40}): Promise<{profile, findings, trace_id}>`. It uses the same output schemas as Task 8, but its context is only the retrieved chunks. The queries are the stage-1 profile field names plus the model's own query list from a first `queries` structured call.

- [ ] **Step 1: Write failing tests:**
  - a BM25 query "consent age" ranks a chunk containing both words first
  - a Bulgarian query "години съгласие" ranks `чл. 25в` in the top 3
  - code chunks keep `NNNN|` prefixes, so citations stay verifiable
  - the context sent by `runRagAudit` (fake gateway) is under 200k estimated tokens and contains no `<REPO>` whole-pack block
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4: Run.** Expected: PASS.

### Task 16: GitHub Action and CI docs

**Files:**
- Create: `action/action.yml`, `action/README.md`, `demo/hireflow/.github/workflows/eu-cop.yml`
- Test: `engine/test/action.test.ts`

**Interfaces:**
- Consumes: the CLI (Task 10).
- Produces: a composite action with the following inputs and outputs:
  - Inputs:
    - `subq-api-key` (required)
    - `mode` (`full`|`diff`, default `diff` on pull_request)
    - `fail-on` (`critical`|`high`|`never`, default `high`)
    - `exclude`
  - Steps: setup-node 26 → `npm ci --prefix engine` → `eu-cop audit` → `github/codeql-action/upload-sarif@v3` → a PR review via `actions/github-script` posting `review.json` → `$GITHUB_STEP_SUMMARY` from `summary.md`.
  - Outputs: `findings-count`, `sarif-path`.

- [ ] **Step 1: Write failing tests:**
  - `action.yml` parses as YAML (via a minimal parser, or `node -e` with `JSON` after a known-safe yq if available; otherwise assert key lines with regexes)
  - it declares the inputs above
  - the workflow uses `pull_request`, `permissions: {contents: read, pull-requests: write, security-events: write}` and `concurrency`
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3:** Implement. The README documents the fork-safe `workflow_run` variant and the secret setup.
- [ ] **Step 4: Run.** Expected: PASS. Pushing to GitHub needs the user's confirmation and is out of scope until they ask.

### Task 17: Live end-to-end run, flip test, first experiment

**Files:**
- Create: `engine/scripts/e2e.ts`, `eval/results/<date>-summary.md`

- [ ] **Step 1:** `node src/cli.ts audit ../demo/hireflow --out ../eval/results/base --format json,sarif,md,vault,canvas`. Expected: exit 0 or 1, all files written, and `citation_check` valid for at least 90% of findings.
- [ ] **Step 2:** Apply each flip patch to a tmp copy and audit it. Expected: profile fields change as the keys predict.
- [ ] **Step 3:** Run `eu-cop eval run --dataset hireflow --target auditor --judge`, then the same with `--target rag`, then `eu-cop eval report`. Expected: both experiments stored; the comparison is written to `eval/results/<date>-summary.md` with honest numbers, whichever way they fall.
- [ ] **Step 4:** Start `npm run serve`, then use curl to POST an audit of `demo/hireflow`, stream events, PATCH an override, and send a chat message. Expected: all succeed. Tell the frontend session the API is live.

### Task 18: README, sources and licences, demo script

**Files:**
- Create: `README.md` (repo root), `docs/demo-script.md`, `docs/SOURCES.md`

- [ ] **Step 1:** Write the README:
  - the two-stage design (applicability, then audit) and why it needs the whole codebase plus the whole law in context, using the measured cache and latency numbers;
  - the CLI, server and action usage;
  - the eval method and the latest results table, copied from Task 17;
  - "Not legal advice" at the top.
- [ ] **Step 2:** Write `SOURCES.md` by merging `research/03` and `04` tables:
  - every law with its status, version date, official URL, licence and attribution;
  - drafts labelled;
  - the Bulgarian reconstruction note.
- [ ] **Step 3:** Write `demo-script.md`:
  - the applicability profile screen, with evidence;
  - a finding chain;
  - the flip test ("one line changed, the whole legal picture changed");
  - chat Q&A;
  - the CI PR comment;
  - eval comparison against RAG.
- [ ] **Step 4:** Verify: `npm test` is green and every relative link in the README resolves (`node scripts/check-links.ts`).
