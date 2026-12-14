# 02: Architecture, CI, chat agent, eval system and graph view

Researched 2026-12-14. Sources are official docs, source code (read at a pinned commit or the published npm/PyPI package), specs and papers. A URL follows each claim. Package versions were read from the npm and PyPI registries on 2026-12-14.

Some claims are **measured**: I sent probe requests to `subq-savant-1.4` with the project key on 2026-12-14 (see [Appendix A](#appendix-a-subq-probes-run-on-2026-12-14)). Each figure comes from one or a few runs, so treat it as an order of magnitude, not a benchmark.

---

## 0. SubQ facts that drive the design

| Fact | Source |
|---|---|
| There is no tokenizer, token-count endpoint or tokenizer name anywhere in the docs. I searched the full docs dump for `tokeniz`, `count tokens`, `tiktoken`. The only token counting is `usage` after the call, and the rate limiter checks "an estimate when a request arrives" | [llms-full.txt](https://docs.subq.ai/llms-full.txt), [rate limits](https://docs.subq.ai/using-the-api/rate-limits/) |
| 4M-token window shared by input and output. If input + `max_tokens` doesn't fit, you get `400 context_length_exceeded`. Docs recommend `max_tokens` > 16,000 or omitted. Send `max_tokens`, not `max_completion_tokens` | [Chat Completions, token limits](https://docs.subq.ai/endpoints/chat-completions-api/) |
| Caching works on the "shared prompt prefix". Send the same `prompt_cache_key` (or `x-session-id` header) "on every turn". Hits are reported in `usage.prompt_tokens_details.cached_tokens`. No TTL or minimum length is documented | [Chat Completions](https://docs.subq.ai/endpoints/chat-completions-api/), [Models](https://docs.subq.ai/using-the-api/models/) |
| Price: the Models page currently lists Savant as **Free** for text, image, cached input and output. The early-access release note gave $0.10 / 1M input, $0.01 / 1M cached, $0.50 / 1M output. Vercel AI Gateway charges those same three rates today | [Models](https://docs.subq.ai/using-the-api/models/), [release notes 2026-11-11](https://docs.subq.ai/using-the-api/release-notes/), [Gateway model list](https://ai-gateway.vercel.sh/v1/models) |
| Savant default limits: 250 RPM, 5.5M TPM, **10 concurrent requests, 5M concurrent input tokens**. No `Retry-After` or `x-ratelimit-*` headers. A 429 is not charged | [Rate limits](https://docs.subq.ai/using-the-api/rate-limits/) |
| Reasoning is always on (`low` / `high` (default) / `max`). Reasoning tokens bill as output and count toward `max_tokens`. A response can come back `200` with `content: null`, `finish_reason: "length"` | [Chat Completions](https://docs.subq.ai/endpoints/chat-completions-api/) |
| Chat Completions returns reasoning in `message.reasoning` / `delta.reasoning` (not `reasoning_content`). The Responses API returns it only as `encrypted_content` | [Chat Completions](https://docs.subq.ai/endpoints/chat-completions-api/), [Responses](https://docs.subq.ai/endpoints/responses-api/) |
| **Measured:** Chat Completions reasoning is *sometimes* an opaque `rt1.…` encrypted string, not text. Small prompts without tools streamed readable reasoning. With tools present, and on an 851k-token prompt, it came back encrypted. The AI SDK SubQ provider doc says "SubQ returns reasoning as an encrypted trace" and handles both forms | Appendix A; [AI SDK SubQ provider](https://ai-sdk.dev/providers/ai-sdk-providers/subquadratic) |
| `tool_choice` accepts only `auto` / `none`. Forcing a tool is not supported. Strict tool schemas are supported | [Function calling](https://docs.subq.ai/using-the-api/function-calling/) |
| **Tools + structured output don't mix.** With `response_format` set, SubQ does not call tools and "can invent the values a tool would have returned". **Measured:** same behaviour (0 tool-call deltas; JSON answer returned) | [AI SDK SubQ provider](https://ai-sdk.dev/providers/ai-sdk-providers/subquadratic), Appendix A |
| json_schema rules: root `object`, every property in `required`, `additionalProperties: false`. No native datetime type | [Structured outputs](https://docs.subq.ai/using-the-api/structured-outputs/) |
| A stream that fails after the first chunk just closes. Treat a stream that ends without `data: [DONE]` as failed. `504 model_backend_timeout` and `529 model_overloaded` exist | [Chat Completions errors](https://docs.subq.ai/endpoints/chat-completions-api/) |
| The file-input page gives "25 MiB for the whole request, base64 included" for inline files. Uploaded files can be up to 50 MiB and are referenced by `file_id` on Chat Completions or Responses. Text/Markdown/JSON uploads are accepted | [Sending files](https://docs.subq.ai/using-the-api/file-inputs/) |
| Chat Completions inputs and outputs are deleted within 60 days. Responses conversations and uploaded files are kept until you delete them. ZDR is available, but then Responses doesn't store turns | [FAQ](https://docs.subq.ai/using-the-api/faq/), [Data retention](https://docs.subq.ai/using-the-api/data-retention/) |

---

## a) Packing a repo into the context

### a.1 Tools compared

| Tool (version, 2026-12-14) | Output formats | File path markers | Line numbers | Default exclusions | Token counting | Notes |
|---|---|---|---|---|---|---|
| **Repomix** 1.19.0 ([npm](https://registry.npmjs.org/repomix/latest)) | `xml` (default), `markdown`, `json`, `plain` ([config](https://repomix.com/guide/configuration)) | XML `<file path="src/index.ts">`; Markdown `## File: src/index.ts`; JSON keyed by path ([output guide](https://repomix.com/guide/output)) | `--output-show-line-numbers` prefixes each line ([README](https://github.com/yamadashy/repomix/blob/c922d32911e04a46c5c330f75c58ac142616fcc3/README.md)). Format is `"<n padded>: <line>"` ([source](https://github.com/yamadashy/repomix/blob/c922d32911e04a46c5c330f75c58ac142616fcc3/src/core/file/fileProcess.ts#L85-L95)) | Lockfiles (npm, yarn, pnpm, bun, poetry, uv, Cargo, composer, Gemfile, go.sum…), `node_modules`, `vendor/**`, `dist/`, `build/`, `.next/`, venvs. No general binary-extension list ([defaultIgnore.ts](https://github.com/yamadashy/repomix/blob/c922d32911e04a46c5c330f75c58ac142616fcc3/src/config/defaultIgnore.ts)). Also honours `.gitignore` and runs Secretlint to drop secret-bearing files ([config](https://repomix.com/guide/configuration)) | `o200k_base` via `gpt-tokenizer` by default; `--token-count-tree` per file ([config](https://repomix.com/guide/configuration), [TokenCounter.ts](https://github.com/yamadashy/repomix/blob/c922d32911e04a46c5c330f75c58ac142616fcc3/src/core/metrics/TokenCounter.ts)) | Also `--stdin` file lists, `--include-diffs`, `--split-output`, `--compress` (Tree-sitter), MCP server ([README](https://github.com/yamadashy/repomix/blob/c922d32911e04a46c5c330f75c58ac142616fcc3/README.md)) |
| **gitingest** 0.3.1 ([PyPI](https://pypi.org/project/gitingest/)); last commit 2025-08-16 | Returns `summary, tree, content`; writes `digest.txt` ([README](https://github.com/coderamp-labs/gitingest)) | `================================================` / `FILE: path` / separator ([source](https://github.com/coderamp-labs/gitingest/blob/4e259a02fe72115bee538271622f1234a81c8e1a/src/gitingest/schemas/filesystem.py)) | None documented | Lockfiles, `vendor/`, `*.min.js` etc. ([ignore_patterns.py](https://github.com/coderamp-labs/gitingest/blob/4e259a02fe72115bee538271622f1234a81c8e1a/src/gitingest/utils/ignore_patterns.py)); `--max-size`, `--exclude-pattern`, `--include-pattern` | tiktoken `o200k_base` ([output_formatter.py](https://github.com/coderamp-labs/gitingest/blob/4e259a02fe72115bee538271622f1234a81c8e1a/src/gitingest/output_formatter.py)) | Python API `ingest()` / `ingest_async()` ([README](https://github.com/coderamp-labs/gitingest)) |
| **files-to-prompt** 0.6 ([PyPI](https://pypi.org/project/files-to-prompt/)) | Plain, `--cxml` (Claude-style `<document><source>…<document_content>`), `--markdown` ([README](https://github.com/simonw/files-to-prompt)) | `<source>path</source>` | `-n/--line-numbers` (right-aligned number + spaces) ([README](https://github.com/simonw/files-to-prompt)) | `.gitignore`, `--ignore` fnmatch patterns | None | Minimal; easy to fork |
| **code2prompt** 0.8.1 (PyPI bindings) ([README](https://github.com/mufeedvh/code2prompt)) | Handlebars templates, JSON | Template-defined | Optional line numbers | Glob include/exclude, `.gitignore` | Estimate from per-file token counts plus template overhead; "the full rendered prompt is not re-tokenized" ([README](https://github.com/mufeedvh/code2prompt)) | Rust core, Python bindings, MCP server |
| **yek** ([README](https://github.com/bodo-run/yek)) | Text chunks | Per-file headers | `--line-numbers` | `.gitignore` plus "inferred" binary/large-file ignores; configurable `binary_extensions` | `--tokens 128k` mode | Orders files by priority rules and a git-recency boost |

**Line-number fidelity is the main trap for mechanical citation checks:**

- Repomix runs `content = content.trim()` on every file *before* it numbers lines. A file that starts with blank lines is therefore numbered from its first non-blank line, so "line 1" in the pack is not line 1 on disk ([fileProcess.ts L85-L95](https://github.com/yamadashy/repomix/blob/c922d32911e04a46c5c330f75c58ac142616fcc3/src/core/file/fileProcess.ts#L85-L95)).
- `removeEmptyLines` and `removeComments` run before numbering, so they also shift lines. Numbering is switched off entirely for `compress` ([same file, L54](https://github.com/yamadashy/repomix/blob/c922d32911e04a46c5c330f75c58ac142616fcc3/src/core/file/fileProcess.ts#L54)).
- gitingest has no line numbers ([source](https://github.com/coderamp-labs/gitingest/blob/4e259a02fe72115bee538271622f1234a81c8e1a/src/gitingest/schemas/filesystem.py)).

**Recommendation: write a ~150-line packer of our own** and reuse Repomix's default-ignore list as the seed. It must keep pack line *n* = disk line *n* (no trim) and emit a manifest. A sketch of the format, in the XML style Anthropic recommends for long documents ([Claude long-context tips](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)):

```xml
<repo name="hireflow" commit="3f2c…" files="214">
<file path="src/screening/autoReject.ts" lines="118" sha256="…">
   1| import { scoreCandidate } from "../ml/score";
   2|
  …
</file>
</repo>
```

The `manifest.json` lists `{path, sha256, lines, bytes, est_tokens}` per file. The citation checker in d.4 uses it, and the job summary shows what was excluded and why.

### a.2 Exclusions

- **Lockfiles and dependency dirs:** start from Repomix's list ([defaultIgnore.ts](https://github.com/yamadashy/repomix/blob/c922d32911e04a46c5c330f75c58ac142616fcc3/src/config/defaultIgnore.ts)). Keep the *manifests* (`package.json`, `pyproject.toml`) because they reveal third-party processors and SDKs (analytics, LLM APIs).
- **Vendored and generated code:** honour `linguist-vendored`, `linguist-generated` and `linguist-documentation` in `.gitattributes`. Linguist's default lists are `vendor.yml`, `generated.rb` and `documentation.yml` ([Linguist overrides](https://github.com/github-linguist/linguist/blob/main/docs/overrides.md)).
- **Binaries:** Repomix has no general binary-extension list (see above). Add a NUL-byte / UTF-8 decode check (gitingest decodes a small chunk heuristically, [source](https://github.com/coderamp-labs/gitingest/blob/4e259a02fe72115bee538271622f1234a81c8e1a/src/gitingest/schemas/filesystem.py)). Record skipped files in the manifest.
- **Secrets:** run a Secretlint-style scan before upload, as Repomix does by default ([config](https://repomix.com/guide/configuration)).
- **Eval leakage:** keep `answer_key.json` outside the audited repo tree and add it to the packer's hard-deny list. Put a canary GUID in it and fail the run if that GUID ever appears in a prompt log. This is the BIG-bench canary practice ([BIG-bench README](https://github.com/google/BIG-bench)).
- **Special-token strings:** an `<|endoftext|>` literal in a corpus made `gpt-tokenizer` throw "Disallowed special token" during my probe (Appendix A). Escape `<|` sequences, or count with special tokens allowed. How SubQ treats such strings is not documented.

### a.3 Token counting without a public tokenizer

- SubQ documents no tokenizer and no count endpoint (§0).
- **Measured against `o200k_base`** (Appendix A), as SubQ `prompt_tokens` ÷ `o200k_base` count:

  | Text | Ratio |
  |---|---|
  | English GDPR | 1.00× |
  | English docs prose | 1.02× |
  | 851k tokens of mixed Markdown and code | 1.034× |
  | TypeScript | 1.07× |
  | French (Loi 78-17) | 1.12× |
  | Bulgarian (ZZLD) | 1.11× |
  | German (BDSG) | 1.21× |
  | Dutch (UAVG) | 1.29× |

  Each request also carried a fixed overhead of about 40–100 tokens.
- **`chars/4` is not safe for the national layer.** The corpus docs size files with it ([03-law-corpus-eu §5](./03-law-corpus-eu.md), [04-law-corpus-national](./04-law-corpus-national.md)). Against SubQ's real count it is about right for French, under by 7% for German and 14% for Dutch, and **under by ~60% for Bulgarian (Cyrillic)**. It *over*-states English by ~22%.
- **Rule:**
  - Estimate with `o200k_base`, which is the default encoding in both Repomix and gitingest (table above), times a per-language factor: English/code 1.10, fr/bg 1.15, de 1.25, nl 1.35.
  - After each run, log the actual `usage.prompt_tokens` and refit the factors per corpus file.
- Budget each call as `max_tokens = min(want, 4,000,000 − est_input − 50k)`. This avoids `context_length_exceeded` ([Chat Completions](https://docs.subq.ai/endpoints/chat-completions-api/)).
- Concurrency: the 5M concurrent-input-token limit means only one ~3–4M prompt per org can be in flight ([rate limits](https://docs.subq.ai/using-the-api/rate-limits/)). Every component (CI, chat, eval) must go through one shared queue/semaphore per API key.

### a.4 Ordering the prompt for cache hits

SubQ caches the "shared prompt prefix" ([Chat Completions](https://docs.subq.ai/endpoints/chat-completions-api/)). OpenAI, whose API SubQ mirrors, documents the same rule: "Cache reuse requires the entire rendered prefix to match"; put stable content first and variable content last ([OpenAI prompt caching](https://developers.openai.com/api/docs/guides/prompt-caching)). Anthropic separately reports that putting long documents at the top and the query at the end "can improve response quality by up to 30%" ([Claude prompting best practices](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)). Both point the same way:

```
[system]  role, rules, citation format, JSON-schema description   (stable, versioned)
[user]    <law_corpus version="2026-12-14#abc"> … </law_corpus>    (changes rarely → shared by every repo/run)
          <repo commit="…"> … </repo>                              (changes per commit → shared by stage 1, stage 2, chat)
          <task> stage-1 | stage-2 + profile | diff + base findings | chat turn </task>   (variable)
```

- **Measured:**
  - Re-sending an 851,500-token prompt with only the final question changed gave `cached_tokens = 851,456`. First-token latency fell from **34.8 s to 2.6 s**; later warm runs took 3.6–4.6 s.
  - All cached counts I saw (10,240; 10,368; 851,456) are multiples of 128. That suggests 128-token cache blocks, which is my inference, not documented.
- **Cache key matters (measured, Appendix A).**
  - **With one fixed key, an 851k-token prefix hit every time** (`cached_tokens` 851,456): immediately, after a 5-minute idle gap, and after a further **10-minute idle gap** (15 min after creation). Warm TTFT was 2.6–4.6 s.
  - Requests with a *different* key or *no* key missed 3 times out of 4, falling back to cold TTFT of 16–25 s. One new key did hit an entry another key had created ~30 s earlier.
  - So keys look like a routing hint, not a hard scope. That matches OpenAI's wording that keys "influence routing; they do not pin requests to a machine or guarantee a cache hit" ([OpenAI](https://developers.openai.com/api/docs/guides/prompt-caching)). SubQ documents neither the TTL nor the scoping.
- **Use one deterministic key per prefix:** `sha256(law_version + repo_commit + prompt_version)`. Reuse it in stage 1, stage 2, CI re-runs and the chat session, and in diff mode key on the base commit (b.4).
- Never put timestamps, run IDs or the PR number before the `<task>` block. Sort files deterministically (by path), so the same commit always yields byte-identical bytes.
- Position effects still apply to the model's attention. Accuracy is highest when evidence sits at the start or end ([Lost in the Middle](https://arxiv.org/abs/2307.03172)), and long contexts degrade without literal overlap ([NoLiMa](https://arxiv.org/abs/2502.05167)). Keep the task instructions at the end and ask for verbatim quotes, which is also Anthropic's "ground responses in quotes" advice ([Claude best practices](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)).

---

## b) CI on GitHub Actions

### b.1 Output channels compared

| Channel | What users see | Limits | Permission / availability | Fit for us |
|---|---|---|---|---|
| **SARIF → code scanning** (`github/codeql-action/upload-sarif@v4`) | Persistent alerts with open/fixed/dismissed state. A "Code scanning results" check on the PR, with annotations only for **new alerts on lines changed in the PR** ([triage in PRs](https://docs.github.com/en/code-security/code-scanning/managing-code-scanning-alerts/triaging-code-scanning-alerts-in-pull-requests)). The check fails on `error` / `critical` / `high` by default (same page) | SARIF 2.1.0 only; 10 MB gzip per file; 20 runs per file; 25,000 results per run, of which "only the top 5,000" by severity are kept; 1,000 locations per result, of which 100 are shown ([SARIF support](https://docs.github.com/en/code-security/code-scanning/integrating-with-code-scanning/sarif-support-for-code-scanning)) | `security-events: write` ([upload guide](https://docs.github.com/en/code-security/code-scanning/integrating-with-code-scanning/uploading-a-sarif-file-to-github)). Free and "enabled for public repositories by default". Private/internal repos need **GitHub Code Security**, which only orgs on Team or Enterprise can buy ([GHAS](https://docs.github.com/en/get-started/learning-about-github/about-github-advanced-security)) | Best "real tool" signal. Use it if the demo repo is public |
| **PR review with inline comments** (`POST /pulls/{n}/reviews`) | Threaded comments in Files changed and Conversation. Fixes can use GitHub suggestion blocks, which the author can commit singly or "as a batch" ([applying suggestions](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/incorporating-feedback-in-your-pull-request)) | Comments target diff lines (`line` + `side`; `position` is "closing down"); `subject_type: file` for file-level comments ([review comments API](https://docs.github.com/en/rest/pulls/comments)). Creating content fast triggers secondary limits: 80 content requests/min, 500/h ([REST rate limits](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api)), and each comment notifies ([reviews API](https://docs.github.com/en/rest/pulls/reviews)) | `pull-requests: write`. The token is read-only on fork PRs (b.2) | Best for *new* findings on changed lines. Send one review with N comments, not N calls |
| **Check run + annotations** (Checks API) | A named check with summary/text (Markdown, ≤65,535 chars each), plus per-line annotations (`notice` / `warning` / `failure`) | **50 annotations per request**; add more by PATCHing the check run ([check runs API](https://docs.github.com/en/rest/checks/runs)) | Write access is "only available to GitHub Apps". `GITHUB_TOKEN` *is* a GitHub App installation token ([GITHUB_TOKEN](https://docs.github.com/en/actions/concepts/security/github_token)), so `checks: write` works in Actions | Fallback for private repos without Code Security |
| **Workflow-command annotations** (`::error file=…,line=…,endLine=…,title=…::msg`) | Annotations on the run and the diff | The docs state no count limit ([workflow commands](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-commands)). Verify empirically | None beyond running in the job | Cheapest; good for a smoke test |
| **Job summary** (`$GITHUB_STEP_SUMMARY`) | GFM Markdown on the workflow-run summary page | 1 MiB per step; at most 20 step summaries shown per job; secrets auto-masked ([workflow commands](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-commands)) | None | Where the full report goes: applicability profile table, all findings, excluded files, token/cost stats. Link to it from a single PR comment |

**SARIF mapping (required fields per GitHub):**

- Log: `$schema`, `version`, `runs[]`.
- `tool.driver`: `name` and `rules[]`.
- Rule: `id`, `shortDescription.text`, `fullDescription.text` (≤1024 chars), `help.text`. `help.markdown` is shown instead of `help.text` when present.
- Result: `message.text`, `locations[]` and `partialFingerprints`, where code scanning uses only `primaryLocationLineHash`.
- Location: `artifactLocation.uri`, `region.startLine`, `startColumn`, `endLine`, `endColumn`. Empty strings are rejected.
- `properties.security-severity` maps >9.0 → critical, 7.0–8.9 → high, 4.0–6.9 → medium, 0.1–3.9 → low.
- `runAutomationDetails.id` = `category/run-id`.

All of the above is from [SARIF support](https://docs.github.com/en/code-security/code-scanning/integrating-with-code-scanning/sarif-support-for-code-scanning); the spec itself is the [OASIS SARIF 2.1.0](https://docs.oasis-open.org/sarif/sarif/v2.1.0/sarif-v2.1.0.html) standard.

Our mapping:

- **rule = provision** (e.g. `EU-AIA.Art26.2`, `GDPR.Art22.1`).
- **result = finding.**
- **`help.markdown` = the reasoning chain** (evidence → applicability → provision → finding → fix).
- **severity → `security-severity`.**
- Use one `category` per mode (`compliance/full`, `compliance/diff`).
- If `partialFingerprints` is missing, `upload-sarif` tries to compute it, but direct API uploads "may see duplicate alerts" (same page). So compute it ourselves from `(rule, path, normalised evidence quote)`. Then findings survive line shifts.

### b.2 API key and fork PRs

- On `pull_request` from a fork: "secrets are not passed to the runner", the `GITHUB_TOKEN` "has read-only permissions", and a maintainer may need to approve the run ([events](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows)).
- `pull_request_target` runs in the base repo's context; "Avoid using this event if you need to build or run code from the pull request" (same page).
- `workflow_run` "is able to access secrets and write tokens, even if the previous workflow was not" (same page). GitHub recommends it for "privilege separation", and warns to treat artifacts from other workflows "with caution" ([secure use](https://docs.github.com/en/actions/reference/security/secure-use)).
- **actions/checkout v7 now refuses** to check out fork PR code under `pull_request_target` or `workflow_run` unless `allow-unsafe-pr-checkout: true` is set ([checkout README](https://github.com/actions/checkout)).
- Prior art: claude-code-action skips fork PRs by default (`allow_fork_prs`), requires write access from the actor (and, for `workflow_run`, from the upstream actor and fork owner), and warns about prompt injection ([security.md](https://github.com/anthropics/claude-code-action/blob/main/docs/security.md)). codex-action keeps the API key in a separate Responses-API proxy process so the agent never holds it, and has `allow-users` / `safety-strategy` controls ([codex-action](https://github.com/openai/codex-action)).

**Recommended pattern.** We never *execute* PR code; we only read it as text, which keeps the risk small.

1. **Same-repo PRs:** a single `pull_request` job with the `SUBQ_API_KEY` secret.
2. **Fork PRs:**
   - **Workflow A** (`pull_request`, no secrets) runs our trusted packer on the checked-out merge commit and uploads `pack.xml` + `manifest.json` + `diff.patch` as an artifact. Note that the fork could edit workflow A itself, which is why B must not trust the artifact.
   - **Workflow B** (`workflow_run`, defined on the default branch, with secrets) downloads the artifact. It validates the artifact as pure data (size cap, UTF-8, schema), calls SubQ and posts results.
   - The residual risk is **prompt injection in repo text** steering the findings or comment text. Mitigate with:
     - output schema validation;
     - stripping links and mentions from model text before posting;
     - posting only through our formatter.
3. **For the competition demo,** simply skip forks (claude-code-action's default) and state it.

### b.3 Time limits and concurrency

- **GitHub limits:**
  - GitHub-hosted jobs can run up to **6 h**; self-hosted up to 5 days; a workflow run up to 35 days ([limits](https://docs.github.com/en/actions/reference/limits)).
  - `jobs.<id>.timeout-minutes` defaults to **360** ([workflow syntax source](https://github.com/github/docs/blob/main/content/actions/reference/workflows-and-actions/workflow-syntax.md)).
  - `GITHUB_TOKEN` lives at most as long as the job, i.e. 6 h on hosted runners ([GITHUB_TOKEN](https://docs.github.com/en/actions/concepts/security/github_token)).
- **Measured:** an 851k-token cold call takes 16–35 s to first token, depending on the question and reasoning (Appendix A). A full 2–3M-token audit with long JSON output is plausibly a few minutes. That is an unverified extrapolation; prefill scaling above 851k was not measured.
- **Recommended settings:**
  - Set `timeout-minutes: 30`.
  - Use `concurrency: { group: compliance-${{ github.event.pull_request.number }}, cancel-in-progress: true }` ([workflow syntax](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax)), so pushes don't stack 3M-token requests against the 5M concurrent-input limit.
  - Retry 429/502/504/529 with backoff and jitter, since no `Retry-After` is sent ([SubQ rate limits](https://docs.subq.ai/using-the-api/rate-limits/), [SubQ errors](https://docs.subq.ai/endpoints/chat-completions-api/)).

### b.4 Diff-aware mode (re-audit only what changed, with whole-repo context)

Prior art:

- PR-Agent compresses diffs to fit a budget. It prioritises the repo's main languages, drops binary and deleted files, and extends hunks with extra lines and "dynamic context" up to the enclosing function or class ([compression strategy](https://github.com/The-PR-Agent/pr-agent/blob/main/docs/docs/core-abilities/compression_strategy.md), [config: `patch_extra_lines_before=5`, `max_extra_lines_before_dynamic_context=10`, `large_patch_policy`](https://github.com/The-PR-Agent/pr-agent/blob/main/pr_agent/settings/configuration.toml)).
- codex-action's example tells the agent to "Review ONLY the changes introduced by the PR", using `git log base...head` ([codex-action](https://github.com/openai/codex-action)).

Neither keeps a whole-repo, whole-law context, and we can afford to.

Design:

1. **Prefix (cached):** law corpus + repo at the PR's **base commit** (`pull_request.base.sha`). It stays identical across pushes to the PR as long as the base branch doesn't move, and every open PR against the same base tip shares it, so they all use one `prompt_cache_key`.
   - Note: on `pull_request`, the default checkout is the merge ref `refs/pull/N/merge` and `GITHUB_SHA` is its "Last merge commit" ([events](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows)). Pack the base commit explicitly, not the checkout.
2. **Suffix (variable):**
   - the PR diff (`git diff base.sha...head.sha`, i.e. from the merge-base);
   - full contents of changed files at `pull_request.head.sha`, numbered in head-commit coordinates. Review comments take a `commit_id` plus a `line` "in the pull request diff" ([review comments API](https://docs.github.com/en/rest/pulls/comments)), so findings can be posted without re-mapping;
   - base audit results (`profile.json`, `findings.json`), restored from an artifact or `actions/cache` keyed by base SHA;
   - the instruction.
3. **Deterministic pre-selection:**
   - Re-check every base finding whose evidence ranges intersect a changed hunk.
   - Re-run stage 1 entirely if the diff touches applicability-signal files: locales/i18n, pricing/plans, age gates, auth/signup, model/AI feature flags, privacy policy or terms. HireFlow's planted traps tell us which globs matter.
   - Otherwise send the base profile as given and ask only for "profile deltas with evidence".
4. **Output** each finding with `status: new | still_present | resolved | moved`, matched by fingerprint (b.1). Post inline comments only for `new` findings on changed lines. Put everything else in the job summary.
5. **Weekly / on push to main:** a full audit refreshes the base results and the SARIF baseline.

### b.5 How existing LLM review actions are structured (what to borrow)

| Action | Trigger and auth | Output | Safety |
|---|---|---|---|
| anthropics/claude-code-action v1 ([README](https://github.com/anthropics/claude-code-action)) | @-mention or explicit `prompt`; GitHub App or token; Anthropic, Bedrock, Vertex or Foundry | Comments, progress checkboxes, "structured outputs" become action outputs | Write-access check; forks skipped by default; `restrict_untrusted_prs` swaps PR-controlled config files (`.npmrc`, `bunfig.toml`) for base versions ([security.md](https://github.com/anthropics/claude-code-action/blob/main/docs/security.md)) |
| openai/codex-action ([README](https://github.com/openai/codex-action)) | `pull_request`; `prompt` or `prompt-file` | `output-file`, then a separate `github-script` step posts the comment | Key held by a proxy; `safety-strategy` `drop-sudo` / `unprivileged-user` / `read-only`; `allow-users` |
| PR-Agent ([repo](https://github.com/The-PR-Agent/pr-agent)), now "a community-maintained legacy project of Qodo" | Action, app or CLI; many git hosts | Review, describe, improve, with inline suggestions | Token budgeting (`max_model_tokens`), clip/skip big patches ([config](https://github.com/The-PR-Agent/pr-agent/blob/main/pr_agent/settings/configuration.toml)) |
| google-github-actions/run-gemini-cli v0.1.22 ([README](https://github.com/google-github-actions/run-gemini-cli)) | Auto on PR open, or `@gemini-cli /review`; Workload Identity Federation | PR review via example workflows | WIF instead of long-lived keys; pinned versions |

What to borrow:

- **Split "think" from "post".** The model writes a JSON file; a deterministic step validates it and posts (codex-action pattern).
- **Skip forks by default** (claude-code-action).
- **Budget tokens explicitly** (PR-Agent).
- **Keep the key away from anything that runs repo code** (codex-action proxy).

### b.6 Workflow sketch

```yaml
name: compliance-audit
on:
  pull_request: { types: [opened, synchronize, reopened] }
  push: { branches: [main] }          # full audit + SARIF baseline
permissions: { contents: read, pull-requests: write, security-events: write, checks: write }
concurrency: { group: compliance-${{ github.event.pull_request.number || github.ref }}, cancel-in-progress: true }
jobs:
  audit:
    if: github.event.pull_request.head.repo.full_name == github.repository || github.event_name == 'push'
    runs-on: ubuntu-latest
    timeout-minutes: 30
    steps:
      - uses: actions/checkout@v7
        with: { fetch-depth: 0 }
      - uses: actions/cache/restore@v6            # base findings keyed by base SHA
        with: { path: .audit/base, key: audit-${{ github.event.pull_request.base.sha }} }
      - run: npx subq-audit ci --mode ${{ github.event_name == 'push' && 'full' || 'diff' }} --out .audit
        env: { SUBQ_API_KEY: ${{ secrets.SUBQ_API_KEY }} }
      - run: cat .audit/summary.md >> "$GITHUB_STEP_SUMMARY"
      - uses: github/codeql-action/upload-sarif@v4
        with: { sarif_file: .audit/results.sarif, category: compliance/${{ github.event_name == 'push' && 'full' || 'diff' }} }
      - run: npx subq-audit post-review --in .audit   # one review, comments only on new findings in the diff
        env: { GITHUB_TOKEN: ${{ github.token }} }
```

---

## c) The chat agent over one large cached context

### c.1 Options

| Option | Current version (registry, 2026-12-14) | Pros | Cons |
|---|---|---|---|
| **AI SDK 7 + `@ai-sdk/subquadratic`** | `ai` 7.1.5 (also `ai-v6` 6.0.347 tag); `@ai-sdk/subquadratic` 3.0.7, first published 2026-11-30 ([registry](https://registry.npmjs.org/@ai-sdk/subquadratic)); migration guide 6 → 7 exists ([AI SDK](https://ai-sdk.dev/docs/migration-guides/migration-guide-7-0)) | A first-party SubQ provider:<br>• maps `reasoning` → `reasoning_effort`<br>• drops `temperature ≠ 1` with a warning<br>• sends a forced `toolChoice` as `auto`<br>• handles encrypted reasoning traces and sends them back on later turns ([provider doc](https://ai-sdk.dev/providers/ai-sdk-providers/subquadratic), [source](https://github.com/vercel/ai/tree/main/packages/subquadratic))<br>Extra keys under `providerOptions.subquadratic` "are forwarded to the request body unchanged", so `prompt_cache_key` passes through ([options source](https://github.com/vercel/ai/blob/main/packages/subquadratic/src/subquadratic-chat-language-model-options.ts))<br>`useChat` plus typed tool parts (`input-available` / `output-available`…) and `sendReasoning` ([chatbot](https://ai-sdk.dev/docs/ai-sdk-ui/chatbot), [tool usage](https://ai-sdk.dev/docs/ai-sdk-ui/chatbot-tool-usage)) | TypeScript only. The provider is young (first published 2026-11-30, two weeks ago) |
| AI SDK + `@ai-sdk/openai-compatible` 3.0.105 | Same | Generic: reads `delta.reasoning_content ?? delta.reasoning`, so SubQ's field works; `includeUsage`; `supportsStructuredOutputs`; `transformRequestBody` ([docs](https://ai-sdk.dev/providers/openai-compatible-providers), [source](https://github.com/vercel/ai/tree/main/packages/openai-compatible/src/chat)) | `supportsStructuredOutputs` defaults to `false`. It sends past reasoning back as `reasoning_content`, which SubQ accepted in my probe. Encrypted traces show up as gibberish "reasoning" text |
| OpenAI SDK, custom `baseURL` (`openai` npm 7.74.0, PyPI 3.69.0) | — | The path SubQ's own docs use ([Chat Completions](https://docs.subq.ai/endpoints/chat-completions-api/)) | You write the stream parsing, the tool loop and the UI protocol. `reasoning` is not in the SDK types and needs a cast ([same page](https://docs.subq.ai/endpoints/chat-completions-api/)) |
| Python (FastAPI + `openai` + Gradio) | — | Gradio's `ChatMessage(metadata={"title":…, "status":"pending"})` renders collapsible "thought"/tool sections ([Gradio agents guide](https://www.gradio.app/guides/agents-and-tool-usage)); same language as the eval harness | A Gradio UI looks generic; weaker for a polished demo |

**Vercel AI Gateway lists SubQ.**

- [Gateway models endpoint](https://ai-gateway.vercel.sh/v1/models) lists `subquadratic/subq-savant-1.4`: context 4,194,304; tags include `implicit-caching`, `reasoning`, `structured-output`, `tool-use`. It also lists `subquadratic/subq-snap-1.2`. Pricing is input $0.10 / M, cached read $0.01 / M, output $0.50 / M.
- SubQ's own cookbook confirms the slug and says "Only Savant is on the gateway" ([SubQ cookbook](https://docs.subq.ai/cookbook/integrations/vercel-ai-gateway/)).
- The gateway bills your Vercel account, while the direct API is currently listed as free ([Models](https://docs.subq.ai/using-the-api/models/)). For the competition, call SubQ directly.

### c.2 Streaming with reasoning deltas

- **Docs:** reasoning streams in `choices[0].delta.reasoning` *before* content ([Chat Completions](https://docs.subq.ai/endpoints/chat-completions-api/)).
- **Measured:**
  - A small prompt without tools streamed 43 readable reasoning deltas, then 35 content deltas, ending with `data: [DONE]`. `stream_options.include_usage` worked: usage arrived in the last chunk.
  - **With tools, or with an 851k-token context, reasoning came as an `rt1.0.…` encrypted blob.** It arrived in one burst right before the answer, so nothing streamed during the 16–35 s "thinking" phase.
- **UI implication:** don't build the UX around a live chain of thought. Show:
  - a "reading 2.1M tokens / reasoning…" state with elapsed time;
  - reasoning token count from `usage.completion_tokens_details.reasoning_tokens`;
  - the tool-call timeline.
- Render reasoning text only when it is readable. `@ai-sdk/subquadratic` already holds back `rt1.` prefixes and moves them into `providerMetadata.subquadratic.encryptedContent` ([provider source](https://github.com/vercel/ai/tree/main/packages/subquadratic)).
- Send `responseMessages` back unchanged so SubQ can decrypt earlier reasoning on the next turn ([provider doc](https://ai-sdk.dev/providers/ai-sdk-providers/subquadratic)).
- Treat a stream without `[DONE]` as failed ([Chat Completions](https://docs.subq.ai/endpoints/chat-completions-api/)).

### c.3 Agent tools

Constraints:

- No forced tool calls (`tool_choice` is `auto` / `none` only, [Function calling](https://docs.subq.ai/using-the-api/function-calling/)), so the system prompt must say when to call each tool. Verify that the call happened.
- No tools in a structured-output call ([provider doc](https://ai-sdk.dev/providers/ai-sdk-providers/subquadratic); measured).
- Use strict schemas (`additionalProperties: false`, all keys `required`, nullable for optional) ([Function calling](https://docs.subq.ai/using-the-api/function-calling/)).
- Keep the list small: SubQ's docs say "Fewer tools usually improve accuracy" (same page).

The whole repo and law are already in context, so the tools exist to **ground and render**, not to retrieve:

| Tool | Input | Returns | Why |
|---|---|---|---|
| `open_file` | `{path, start, end}` | Exact lines from the pack (same numbering as the manifest) | The UI opens a code pane, and the model quotes canonical text instead of paraphrasing |
| `show_law` | `{instrument, article, paragraph?, point?}` | Canonical text, version, official URL | Opens a law pane; validates that the ID exists (d.4) |
| `list_findings` / `get_finding` | Filters / `{id}` | Current audit JSON slice | Keeps answers consistent with the stored audit, not a re-derivation |
| `rerun_stage2` | `{profile_overrides: {...}, reason}` | `job_id`; later a diff of findings (`added` / `removed` / `changed`) | "What if we are B2B only?" Runs as a **background job** because it is a structured-output call without tools, and it competes for the 5M concurrent-input budget |
| `explain_dependency` | `{profile_field}` | Findings whose applicability step cites that field | Backs the graph "fan-out" view (e) |

### c.4 Latency and cost per turn

The Chat Completions API is stateless: every turn and every tool step resends the whole prefix. Each step is therefore one "warm" request ([generate text guide](https://docs.subq.ai/using-the-api/generate-text/)).

| Scenario | Measured / derived | Cost at list prices ($0.10 in / $0.01 cached / $0.50 out per M) | Cost on direct API today |
|---|---|---|---|
| Cold turn, 851k-token context | **TTFT 16–35 s**, measured | ≈ $0.085 input + output | Free (preview) |
| Warm turn, 851k (851,456 cached) | **TTFT 2.6–4.6 s**; content streamed at ≈ 58 tokens/s, measured | ≈ $0.0085 + output | Free |
| Warm turn, 3M-token context | TTFT unmeasured; a guess of 5–10 s if prefix reuse stays cheap | ≈ $0.03 input + ~2–5k output (≈ $0.001–0.0025) → **≈ $0.03 per model step** | Free |
| Cold full audit, 3M input, ~60k output incl. reasoning | Minutes (extrapolated) | ≈ $0.30 + $0.03 | Free |

Notes:

- A chat turn with two tool calls is three model steps, about $0.09 warm at 3M.
- Cache persistence is the biggest cost driver (a.4). With a fixed key, the prefix stayed warm across a 10-minute idle gap; longer gaps are untested. If the cache expires between turns, a turn costs about $0.30 and roughly 30–90 s at 3M. That figure is extrapolated, since cold TTFT was 16–35 s at 851k.
- A request body of 2–3M tokens is ~10–15 MB of JSON. SubQ states a 25 MiB whole-request limit only for file inputs ([Sending files](https://docs.subq.ai/using-the-api/file-inputs/)). My 3.6 MB request succeeded, and the 15 MB case is untested.
- An alternative is to upload the law corpus once via the Files API (50 MiB per file) and reference it by `file_id`. Whether cache hits still work then is undocumented.

### c.5 State and hosting

- **Chat Completions + client-held history** is the default: it works with `@ai-sdk/subquadratic` and with ZDR.
- The **Responses API** offers server-side history via `previous_response_id` / `conversation`, which means no resending of 10–15 MB per turn ([Responses](https://docs.subq.ai/endpoints/responses-api/)). But:
  - conversations are kept until deleted, and ZDR disables saved turns ([Data retention](https://docs.subq.ai/using-the-api/data-retention/));
  - `usage.input_tokens` still counts the full history each turn (same page);
  - reasoning is always encrypted there.
- **Hosting:** Vercel Functions default to 300 s. Pro/Enterprise can go to 800 s, or 1800 s in beta ([Vercel duration](https://vercel.com/docs/functions/configuring-functions/duration)). A chat turn fits; `rerun_stage2` should be a queued job (Vercel Workflow/Queue, or a plain Node worker) that streams progress.

---

## d) The eval system

### d.1 Data and leakage

- HireFlow ships in **variants**: a base repo plus seeded mutations. Each trap can be turned on or off, and **clean decoys** measure false alarms. Doc 01 recommends decoys and "contested" labels too ([01-landscape](./01-landscape-and-prior-art.md)).
- `answer_key.json` lives in the eval repo, not the audited tree. It carries a canary GUID, and a test asserts the GUID is absent from every logged prompt ([BIG-bench canary practice](https://github.com/google/BIG-bench)).
- Savant samples at temperature 1 only, and `seed` is "best-effort" ([Chat Completions](https://docs.subq.ai/endpoints/chat-completions-api/)). So run **≥3 epochs per variant** and report mean ± stderr. Inspect reduces epochs natively ([Inspect metrics](https://inspect.aisi.org.uk/metrics.html)).

### d.2 Matching predicted findings to expected ones

1. **Canonicalise.**
   - Provisions become IDs like `EU-2016/679:Art.22(1)`, `EU-2024/1689:Art.26(2)` or `DE-BDSG:§26`.
   - Locations become `{path, start, end}` in pack coordinates.
   - Severity is an ordinal (info < low < medium < high < critical).
2. **Pair similarity** *s(p, e)* ∈ [0, 1]:
   - **location:** 1 if any predicted range overlaps an expected range within ±3 lines; 0.5 for same file, no overlap; else 0.
   - **provision:** 1 for exact article and paragraph; 0.7 for the same article, different paragraph or point; 0.4 for a cross-referenced article the key lists as an acceptable alternative; else 0.
   - *s* = 0.5·loc + 0.5·prov. **Gate:** loc > 0 and prov > 0.
3. **One-to-one assignment** with the Hungarian / Jonker–Volgenant solver: `scipy.optimize.linear_sum_assignment`, which accepts rectangular cost matrices and `maximize=True` ([SciPy](https://docs.scipy.org/doc/scipy/reference/generated/scipy.optimize.linear_sum_assignment.html); [Crouse 2016](https://doi.org/10.1109/TAES.2016.140952)). Drop pairs below the gate.
   - Why one-to-one: a many-to-one match would let a single prediction claim several expected findings that share a provision, which is common here.
   - Why an optimal solver: greedy one-to-one matching can lock in a worse pairing.
4. **Metrics:**
   - TP = matched pairs, FP = unmatched predictions, FN = unmatched expected. Report precision, recall and F1, **micro** overall and **macro** per instrument (GDPR / AI Act / national) and per trap category.
   - Report **decoy false-alarm rate** separately.
   - Report **strict F1** (s = 1) and **lenient F1** (gate only), so partial credit stays visible.
   - **Severity** on matched pairs: exact accuracy plus quadratic-weighted Cohen's κ (`cohen_kappa_score(weights="quadratic")`, [scikit-learn](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.cohen_kappa_score.html)).

### d.3 Scoring the applicability profile field by field

| Field type | Example | Metric |
|---|---|---|
| Set | `countries: [NL, DE, BG]` | Set precision/recall/F1 (Jaccard as secondary) |
| Categorical | `market: B2B / B2C / both`, `gdpr_role: controller / processor / joint` | Accuracy; confusion matrix across variants |
| Boolean + "unknown" | `serves_minors` | Accuracy. "unknown" when the key says "not determinable" counts as correct; "unknown" when it is determinable counts as an abstention and is reported separately |
| Per-feature list | `features[i]: {ai_act_role, risk_class, annex_iii_point}` | Match features by `feature_id` (or Hungarian on name/path similarity), then per-attribute accuracy; risk-class errors weighted by ordinal distance |
| Evidence | `evidence[]: file:line + quote` for each field | Mechanical citation validity (d.4) and evidence recall vs the key's "signal locations" |

Report **one score per field** and a weighted overall score. The weights matter more than the overall number: a wrong `risk_class` invalidates every downstream AI Act finding, so also report "**conditional F1**", meaning findings F1 restricted to variants where stage 1 got the profile right. That separates stage-1 errors from stage-2 errors.

### d.4 Mechanical citation checks (no LLM)

| Check | Rule | Outcome labels |
|---|---|---|
| Code file exists | `path` in `manifest.json` (same commit) | `ok` / `wrong_file` / `fabricated_path` |
| Line range valid | `1 ≤ start ≤ end ≤ lines(path)` | `ok` / `out_of_range` |
| Evidence quote present | NFC-normalise, collapse whitespace, exact substring search in lines `[start−2, end+2]`; else `rapidfuzz.fuzz.partial_ratio ≥ 90` ([RapidFuzz](https://rapidfuzz.github.io/RapidFuzz/Usage/fuzz.html)); else search the whole file | `exact` / `fuzzy` / `off_by_k` (with k) / `not_found` |
| Provision exists | Parse the citation to a canonical ID (regex per instrument, including `§`, `чл.`, `Art.`, `artikel`); look it up in the corpus index | `ok` / `unknown_provision` / `wrong_instrument` |
| Law quote matches | NFC + whitespace normalisation, then exact substring of that article's text; else fuzzy ≥ 92 against the same article only; never cross-article | `exact` / `fuzzy` / `quote_from_other_article` / `not_found` |

- The law corpus keeps national texts in their original language: nl, bg, de, fr ([04-law-corpus-national](./04-law-corpus-national.md)). Normalisation must be Unicode-aware, and quotes must be compared in the source language.
- Report **citation precision** (valid citations / all citations) per system.
- *Support* is a separate question: does the cited text actually back the claim? ALCE split citation quality into recall and precision of support, judged automatically ([ALCE, Gao et al. 2023](https://arxiv.org/abs/2305.14627)). In our design the LLM judge (d.5) checks support, and the mechanical checks guarantee that the judge reads the real text.
- **Production use:** run the same checks inside the auditor and drop or flag failing findings before CI posts them (doc 01's first design implication).

### d.5 LLM-as-judge for reasoning quality

**Rubric.** Score each matched finding's chain on 1–4 anchored scales, one call per criterion or a form with separate fields. G-Eval's CoT plus form-filling improved human alignment ([G-Eval](https://arxiv.org/abs/2303.16634)), and Prometheus 2 showed that user-defined rubric criteria work with open evaluators ([Prometheus 2](https://arxiv.org/abs/2405.01535)). The criteria:

1. **Evidence relevance:** the quoted code actually shows the behaviour.
2. **Applicability correctness:** the conditions of the provision (territorial, personal, material scope; role; risk class) are established from the profile, not assumed.
3. **Provision fit:** the right article and paragraph; exceptions considered.
4. **Inference validity:** the finding follows from 1–3 with no leaps.
5. **Fix adequacy:** the fix would remove the non-compliance and is concrete.

**Reference-guided grading.** Give the judge:

- the answer-key rationale for that trap;
- the mechanically verified code lines and law text;
- the predicted chain.

Putting a reference answer in the judge prompt cut the judge's failure rate on math questions "from 70% to 15%" ([Zheng et al., MT-Bench paper](https://arxiv.org/html/2306.05685v4)). Our reference is human-written, which is stronger than their self-generated one. The judge then needs only ~10–30k tokens, so any model can serve.

**Known biases and mitigations:**

| Bias | Evidence | Mitigation |
|---|---|---|
| Position | Order swaps let Vicuna-13B "beat ChatGPT on 66 over 80" queries ([Wang et al. 2023](https://arxiv.org/abs/2305.17926)); position bias "is not due to random chance" and depends on the quality gap ([Shi et al. 2024](https://arxiv.org/abs/2406.07791)) | Prefer absolute scoring per chain. For pairwise auditor-vs-RAG, judge both orders and count only consistent wins (Balanced Position Calibration, Wang et al.) |
| Verbosity | "Verbosity bias is when an LLM judge favors longer, verbose responses". A "repetitive list" attack fooled Claude-v1 and GPT-3.5 91.3% of the time, and GPT-4 8.7% ([Zheng et al.](https://arxiv.org/html/2306.05685v4)) | Anchored rubric that rewards specificity, not length; truncate or normalise chain length; report length as a covariate |
| Self-preference | LLMs recognise their own outputs, and self-recognition correlates linearly with self-preference ([Panickssery et al. 2024](https://arxiv.org/abs/2404.13076)) | **Use a different model family as judge** for headline numbers. Both systems here are Savant outputs, so self-preference would inflate absolute scores more than it would skew auditor vs RAG; still avoid Savant-as-judge for reported results |
| Judge–human gap | Only the largest judges reach "reasonable alignment", and scores can differ by "up to 5 points" from humans ([Thakur et al. 2024](https://arxiv.org/abs/2406.12624)); survey in [Gu et al. 2024](https://arxiv.org/abs/2411.15594) | Calibrate (below) |

**Calibration against human labels.**

- Hand-label 40–60 chains (both systems, several variants) on the same rubric. Ideally use two labellers and report their inter-rater κ.
- Compute judge–human quadratic-weighted κ per criterion ([scikit-learn](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.cohen_kappa_score.html)). Iterate the rubric until κ stabilises, but expect **criteria drift**: grading outputs changes what the graders think the criteria should be ([Shankar et al. 2024](https://arxiv.org/abs/2404.12272)).
- Freeze the rubric before the final run.
- Report judge scores only for criteria with acceptable κ.
- DeepEval's G-Eval normalises scores with token probabilities ([DeepEval](https://deepeval.com/docs/metrics-llm-evals)). SubQ rejects `logprobs: true` ([Chat Completions](https://docs.subq.ai/endpoints/chat-completions-api/)), which is one more reason not to use Savant as judge.

### d.6 A fair RAG baseline

**Fairness rules:**

- same model (`subq-savant-1.4`), same reasoning effort, same system prompt, same two stages, **same JSON schemas**, same citation checker and judge;
- the only variable is context construction: retrieved chunks within a fixed budget (e.g. 64k and 128k tokens, both reported) vs the full corpus;
- same number of epochs.

Doc 01 lists the LC-vs-RAG literature, including Self-Route as an extra hybrid baseline ([01-landscape](./01-landscape-and-prior-art.md); [Self-Route paper](https://arxiv.org/abs/2407.16833)).

**Chunking:**

- **Code:** AST-aware chunks (functions and classes, sibling merging up to a size cap, e.g. ~400 tokens). In cAST this beat line-based chunking by 4.3 points Recall@5 on RepoEval ([cAST](https://arxiv.org/abs/2506.15655)). Each chunk keeps `path` and `start/end` lines so citations stay checkable. Prepend a header with the file path and enclosing symbol. `tree-sitter-language-pack` 2.2.0 ships pre-compiled grammars ([PyPI](https://pypi.org/project/tree-sitter-language-pack/)).
- **Law:** one chunk per article paragraph, with instrument, article number, heading and recital/definition cross-references in the chunk header. Also add "definitions" chunks (GDPR Art. 4, AI Act Art. 3) to *every* retrieval, otherwise RAG is handicapped on scope questions. Doc 01 notes these definitions are scattered.

**Retrieval (local, no paid API):**

- **BM25:** `bm25s` 0.3.17, pure NumPy and "orders of magnitude faster" than rank-bm25 ([bm25s](https://github.com/xhluca/bm25s), [paper](https://arxiv.org/abs/2407.03618); BM25 itself: [Robertson & Zaragoza 2009](https://doi.org/10.1561/1500000019)).
- **Embeddings:** `fastembed` 0.10.0 uses the ONNX Runtime; "We don't require a GPU and don't download GBs of PyTorch dependencies" ([fastembed](https://github.com/qdrant/fastembed)). Its registry includes `intfloat/multilingual-e5-large`, needed for the nl, bg, de and fr law texts, and `jinaai/jina-embeddings-v2-base-code` ([fastembed source](https://github.com/qdrant/fastembed/tree/main/fastembed/text)).
- **Fusion:** Reciprocal Rank Fusion of BM25 and dense rankings ([Cormack et al. 2009](https://doi.org/10.1145/1571941.1572114)).
- **Query generation:**
  - Stage 1 uses fixed queries per profile field (e.g. "locale", "age", "pricing", "consent", "model", "score").
  - Stage 2 uses one query set per *candidate provision* plus one per *AI feature from stage 1*.
  - Give the RAG system the same profile-override inputs.
- **Order-preserve chunks** (keep the original document order) when assembling the context. This helped RAG in OP-RAG ([Yu et al. 2024](https://arxiv.org/abs/2409.01666)).

**Report the honest result,** including where RAG ties or wins, and the cost per audit for both systems.

### d.7 Eval frameworks

| Framework | Status (2026-12-14) | Fit |
|---|---|---|
| **Inspect AI** (UK AISI), `inspect-ai` 0.3.297, MIT ([PyPI](https://pypi.org/project/inspect-ai/)) | Active | `openai-api/<provider>/<model>` with `<PROVIDER>_API_KEY` / `<PROVIDER>_BASE_URL` reaches SubQ directly ([providers](https://inspect.aisi.org.uk/providers.html)). Custom scorers, multiple scorers, epochs with reducers, `model_graded_qa` with a separate grader model and multi-model voting, re-scoring logs with `inspect score`, and a log viewer ([scorers](https://inspect.aisi.org.uk/scorers.html), [custom scorers](https://inspect.aisi.org.uk/custom-scorers.html), [metrics](https://inspect.aisi.org.uk/metrics.html), [model grading](https://inspect.aisi.org.uk/model-graded.html), [log viewer](https://inspect.aisi.org.uk/log-viewer.html)) |
| **promptfoo** 0.128.0 (npm) | OpenAI agreed to acquire it (announced 2026-03-09) and says it will stay open source ([OpenAI](https://openai.com/index/openai-to-acquire-promptfoo/), [promptfoo blog](https://www.promptfoo.dev/blog/promptfoo-joining-openai/)) | YAML matrix of prompts × providers; `openai:chat:<model>` with `apiBaseUrl` / `apiKeyEnvar` ([OpenAI provider](https://www.promptfoo.dev/docs/providers/openai/)); `llm-rubric` with a separate grader provider ([llm-rubric](https://www.promptfoo.dev/docs/configuration/expected-outputs/model-graded/llm-rubric/)); JS/Python assertions ([javascript](https://www.promptfoo.dev/docs/configuration/expected-outputs/javascript/)). Better at prompt comparisons than at a multi-stage pipeline |
| **OpenAI Evals** | OSS repo last pushed 2026-04-14 ([GitHub](https://github.com/openai/evals)); PyPI `evals` last released 2024-05. Hosted Evals live on the OpenAI platform ([guide](https://developers.openai.com/api/docs/guides/evals)) | Poor fit: tied to OpenAI's platform; little OSS activity |
| **DeepEval** 4.3.7, Apache-2.0 | Active | G-Eval, pytest-style tests; custom judges via `DeepEvalBaseLLM`; logprob normalisation where available ([docs](https://deepeval.com/docs/metrics-llm-evals)) |
| **Braintrust** `autoevals` 0.6.2, MIT ([GitHub](https://github.com/braintrustdata/autoevals)) | Active; platform is SaaS | LLM classifiers (Factuality etc.) against any OpenAI-compatible base URL via `OPENAI_BASE_URL` (same README). Use the library, not the platform |

**Recommendation: Inspect AI.** It has the primitives this task needs out of the box: per-sample epochs for a temperature-1 model, custom Python scorers (Hungarian matching, citation checks, profile fields), a separate grader model and a log viewer that judges can browse.

- The **solver** shells out to the TypeScript auditor CLI (`subq-audit run --json`) or to the RAG baseline. That keeps one implementation of the pipeline.
- Use **promptfoo** only if everything must be one language (TS). Its JS assertions can host the same scorers.

---

## e) Graph visualization

### e.1 Obsidian: how the graph view works, and a vault export

- In Obsidian's graph view, "Circles represent notes", and "Lines represent internal links between two nodes". Nodes grow with the number of notes that reference them. There is a global graph and a **local graph with a depth slider**. Filters cover search, tags, attachments, existing files only and orphans. **Groups** colour nodes by search query. The forces are center, repel, link force and link distance ([Graph view](https://obsidian.md/help/plugins/graph)).
- Links use `[[Note]]`, `[[Note#Heading]]`, `[[Note#^block-id]]` (block IDs are `^id` at line end) and `[[Note|display text]]`. Renames update links automatically ([Links](https://obsidian.md/help/links)).
- Frontmatter properties are YAML. Links in properties must be quoted (`"[[Link]]"`), and the docs don't say whether property links appear in the graph ([Properties](https://obsidian.md/help/properties)). So **put chain links in the note body.**

**Export layout** (one note per entity; the graph emerges from body links):

```
audit-2026-12-14/
  00 Audit.md                      # profile summary, links to every finding
  Profile/Serves minors.md         # value, confidence, evidence links
  Evidence/src-screening-autoReject.ts-L40-L58.md   # code excerpt + ^ev-1 block id
  Provisions/GDPR Art. 22(1).md    # verbatim text + official URL
  Findings/F-012 Automated rejection without human review.md
  Fixes/F-012 fix.md
  hireflow-audit.canvas            # JSON Canvas, see e.2
```

- A finding note's body reads: `Evidence: [[Evidence/…#^ev-1]] → Applicability: [[Profile/AI Act role]] → Provision: [[Provisions/GDPR Art. 22(1)]] → Fix: [[Fixes/F-012 fix]]`.
- Frontmatter carries `type`, `severity`, `status`, `instrument`, `tags: [severity/high, gdpr]`, so graph groups can colour by `tag:#severity/high` or `path:Provisions`.
- One provision note linked from many findings becomes a large hub node automatically, which is exactly the "cross-link" view.

### e.2 JSON Canvas (`.canvas`)

- The JSON Canvas 1.0 spec ([jsoncanvas.org](https://jsoncanvas.org/spec/1.0/), maintained in [obsidianmd/jsoncanvas](https://github.com/obsidianmd/jsoncanvas)) is a top-level object with optional `nodes[]` and `edges[]`.
- Every node has `id`, `type` (`text` | `file` | `link` | `group`), integer `x`, `y`, `width`, `height` and an optional `color`. Nodes listed later are drawn on top.
- Type-specific fields: `text` has Markdown; `file` has `file` plus an optional `subpath` starting with `#`, i.e. a heading or block; `link` has `url`; `group` has `label` / `background` / `backgroundStyle`.
- Edges have `id`, `fromNode`, `toNode`, optional `fromSide` / `toSide`, `fromEnd` (default `none`), `toEnd` (default `arrow`), `color` and `label`.
- Colours are hex or presets `"1"`–`"6"` (red … purple), and preset hex values are intentionally undefined.

**Layout for us:**

- Five **group** columns (Evidence | Applicability | Provision | Finding | Fix), computed by our exporter.
- `file` nodes point at the vault notes, with `subpath: "#^ev-1"` for evidence blocks.
- Edge labels: `shows`, `triggers`, `requires`, `violated by`, `remedied by`.
- Colour by severity.

Obsidian's graph view is force-directed, which the forces above imply, so it can't show the left-to-right chain. The canvas can, because positions are explicit.

### e.3 Web libraries for an in-app graph

| Library (npm, 2026-12-14) | Rendering | Layout for layered chains | Strengths | Weaknesses for us |
|---|---|---|---|---|
| **React Flow** `@xyflow/react` 13.1.0, MIT | DOM / React nodes | None built in ("We have not implemented our own layouting solution yet"). Recommends **dagre** for trees/DAGs and **elkjs** as most configurable, with sub-flows and edge routing ([layouting](https://reactflow.dev/learn/layouting/layouting)) | Nodes are React components (code snippet, article text, badges, buttons such as "open in pane" or "override this field") | Every node is a DOM element, so it suits hundreds of nodes, not tens of thousands (my judgement, not a documented limit). That is fine for one audit. `elkjs` 0.12.2 is **EPL-2.0 OR GPL-3.0** ([npm](https://registry.npmjs.org/elkjs)); `@dagrejs/dagre` 3.1.5 is MIT |
| **Cytoscape.js** 3.35.1, MIT | Canvas; WebGL renderer has been a **preview** since 3.31 with style limits ([blog](https://blog.js.cytoscape.org/2025/01/13/webgl-preview/)) | Built-in breadthfirst, plus dagre / ELK / klay / fCoSE extensions; **compound nodes** via `parent` ([js.cytoscape.org](https://js.cytoscape.org/)) | Graph algorithms (BFS → PageRank, Dijkstra); stylesheet selectors; compound nodes = "group by instrument" | Node content is styled boxes, not rich React |
| **react-force-graph** 1.48.4 (2D 1.29.3), MIT | 2D canvas, 3D ThreeJS/WebGL, VR, AR | `dagMode` `td` / `bu` / `lr` / `rl` / radial; "Only works correctly for DAG graph structures"; `onDagError` on cycles ([README](https://github.com/vasturiano/react-force-graph)) | Fastest way to an "Obsidian-like" force view; `nodeCanvasObject` for custom drawing | Weak at readable labels and rich node content; the 3D mode is eye candy |
| **Sigma.js** 4.1.1 + graphology, MIT | WebGL ([sigmajs.org](https://www.sigmajs.org/)) | Via the graphology layout library (force/ForceAtlas-style); no layered layout | Thousands of nodes; "Works with React" | Overkill for one audit; layered layout must be computed elsewhere |
| Others: **Reagraph** 4.32.0 (WebGL React, Apache-2.0, [GitHub](https://github.com/reaviz/reagraph)), **AntV G6** 5.1.1 ([site](https://g6.antv.antgroup.com/en)), **cosmos.gl** 3.6.1 (GPU force layout for very large graphs, [GitHub](https://github.com/cosmosgl/graph)) | | | | Not better than the above for a ~100–300-node layered DAG |

**Recommendation:** React Flow + dagre (MIT), layered left-to-right, with these interactions:

- **Collapse by default to the selected finding's chain.**
- Show provision and profile nodes as shared hubs, which makes one-to-many cross-links visible.
- Clicking a profile node highlights every dependent finding, using the `explain_dependency` tool.
- Switch to ELK only if edge crossings get bad, and check its licence first.
- Use react-force-graph only if you want a deliberately Obsidian-like "constellation" overview tab.

### e.4 Does a graph actually help here?

- The classic study (Ghoniem, Fekete & Castagliola, InfoVis 2004) found node-link diagrams beat matrices only for **small graphs (~20 nodes)** and for **path finding**. Matrix/tabular forms won most tasks on larger or denser graphs ([IEEE DOI](https://doi.org/10.1109/INFVIS.2004.1)).
- Our main user tasks:
  - **Triage:** which findings, how severe, where. A sortable table wins.
  - **Why does this finding apply?** That is path-following along one 5-node chain. A chain view (stepper or tree) or a small focused graph wins.
  - **What depends on this assumption or provision?** That is fan-out from a hub. A focused graph or a "dependents" list both work, and the graph is more striking.
- **Verdict:**
  - Make the **findings table** the primary view and a **per-finding chain view** (5-step vertical tree with expandable evidence) the secondary view.
  - Add a **"Dependencies" graph tab** limited to the selected finding or profile field (depth 1–2, like Obsidian's local graph). It is a strong demo for "originality" judging, because flipping `serves_minors` and seeing 9 findings light up shows the long-context reasoning structure.
  - The Obsidian vault + `.canvas` export costs about a day and is a nice extra. Don't build the whole UX around a global force-directed hairball.

---

## f) Recommended end-to-end architecture

### f.1 Recommended: TypeScript core + Next.js chat + Inspect AI eval

```
                ┌───────────── corpus/ (docs 03 EU + 04 national) ──────┐
                │ canonical article-level XML/MD, stable IDs, version   │
                └───────────────────────────┬───────────────────────────┘
repo ──► packer (TS) ──► pack.xml + manifest.json
                                            │
                     prompt builder: [system][law][repo][task]  key=sha256(law_v+commit+prompt_v)
                                            │
                     SubQ gateway module (single semaphore, retries, budget, usage log)
                                            │
        ┌──────────── auditor core (TS) ────┴──────────────────────────┐
        │ stage 1 (json_schema profile+evidence) → citation checks     │
        │ stage 2 (json_schema findings+chains)  → citation checks     │
        │ outputs: findings.json, results.sarif, summary.md,           │
        │          review.json, vault/, audit.canvas                   │
        └──────┬───────────────────────┬──────────────────────┬────────┘
               │                       │                      │
     GitHub Action (CLI)      Next.js app (AI SDK 7,      Inspect AI eval (Python)
     full / diff modes        @ai-sdk/subquadratic)       solver = CLI | RAG baseline
     SARIF, review, summary   table · chain · graph ·     scorers = matcher, profile,
     forks: workflow_run      code/law panes · tools      citations, judge (other model)
```

Components:

1. **Corpus build:** from [03-law-corpus-eu](./03-law-corpus-eu.md) and [04-law-corpus-national](./04-law-corpus-national.md). Article-level canonical text with IDs and official URLs; a version hash printed on every report.
2. **Packer:** deterministic order, `NNNN|` line numbers with no trimming, Repomix-seeded ignores plus linguist attributes, binary/secret filters, canary guard, manifest. Token estimate `o200k_base` × per-language factor (a.3).
3. **Prompt builder and cache key:** fixed section order (a.4). Prompt templates are versioned files.
4. **SubQ gateway module:**
   - `@ai-sdk/subquadratic` (or the OpenAI SDK);
   - one in-flight large request per key (5M concurrent-input limit), retries/backoff, `max_tokens` budgeting;
   - `[DONE]` / `finish_reason: length` / `content: null` handling;
   - usage logging (cached vs uncached tokens, latency).
5. **Auditor core:**
   - two structured-output calls (no tools), schema-validated;
   - mechanical citation checks with one "repair" retry, then drop or flag;
   - emitters for JSON, SARIF, Markdown, review comments, vault and canvas.
6. **CI action:** full mode on `main`, diff mode on PRs (b.4); same-repo PRs only by default; `workflow_run` split for forks; concurrency group; `timeout-minutes: 30`.
7. **Chat app:**
   - Next.js + `useChat`;
   - server route with `streamText` + 5 tools (c.3), sending `prompt_cache_key` via `providerOptions.subquadratic`;
   - `rerun_stage2` as a queued background job;
   - views: findings table, chain view, code/law panes, dependency graph (React Flow + dagre), vault download;
   - an Art. 50(1) "you are talking to an AI" notice (doc 01).
8. **Eval:**
   - HireFlow variants + decoys;
   - `answer_key.json` outside the tree, with a canary;
   - Inspect tasks for the auditor and the RAG baseline (bm25s + fastembed multilingual-e5 + RRF, same schemas);
   - scorers: Hungarian matcher (P/R/F1, strict/lenient, decoy FP), profile fields, citation validity, reference-guided judge on a non-SubQ model calibrated against 40–60 human labels;
   - ≥3 epochs.

### f.2 Alternative: Python monolith with server-side conversation state

- FastAPI + the `openai` Python SDK (base URL `https://api.subq.ai/v1`), reusing the same Inspect AI code for the auditor and the eval.
- Gradio `ChatInterface` with thought/tool accordions ([Gradio](https://www.gradio.app/guides/agents-and-tool-usage)).
- A composite GitHub Action running the Python CLI.
- Optionally the **Responses API** with `conversation` / `previous_response_id`, so 10–15 MB isn't resent each turn ([Responses](https://docs.subq.ai/endpoints/responses-api/)).

Pros: one language, faster to build solo, eval and pipeline share code.

Cons:

- a less polished UI;
- Responses conversations are stored until deleted and don't work with ZDR ([Data retention](https://docs.subq.ai/using-the-api/data-retention/));
- reasoning is always encrypted there;
- no first-party AI SDK provider benefits.

### f.3 Open questions for you

1. **Language:** are you comfortable with TS (core, CI, app) plus Python (eval), or should everything be one language? That decides f.1 vs f.2.
2. **Demo repo visibility:** is HireFlow public? If yes, SARIF code scanning is free. If private, it needs GitHub Code Security on a Team/Enterprise org, so we fall back to check runs and review comments.
3. **Fork PRs:** do they need to work in the demo, or is "same-repo PRs only" acceptable?
4. **Judge model:** OK to pay for a different-family judge (e.g. a Claude or GPT model) for headline numbers? If not, the options are a local open judge (Prometheus-2-class) or Savant-as-judge with the self-preference caveat.
5. **Gateway vs direct:** direct SubQ is "Free" right now. Do you want the Vercel AI Gateway path anyway (billed by Vercel) for observability?
6. **Hosting:** Vercel Pro (800 s functions, 1800 s beta) or a long-running Node server/container for background stage-2 re-runs?
7. **Graph scope:** in-app dependency graph tab, Obsidian/Canvas export only, or both?
8. **Human labels:** can you (or a lawyer friend) label ~40–60 reasoning chains for judge calibration, and settle the "contested" traps in the answer key?
9. **Corpus languages:** national laws are in nl, bg, de and fr (doc 04). Should findings quote the original language with an English gloss? That affects the quote checker and RAG embeddings.

---

## Could not verify

- **Cache TTL and key scoping.** SubQ documents neither. Measured: same-key hits survived a 10-minute idle gap, and other keys hit only sometimes. The upper bound on TTL, and behaviour at 3M tokens or under load, are unknown. They decide chat cost and whether CI re-runs and PR pushes are cheap.
- **Prefill latency and request-size limits above ~851k tokens.** Not measured; 2–4M-token latency is extrapolated. The 25 MiB limit is stated only for file inputs.
- **When Chat Completions reasoning is encrypted vs plain.** Observed both, and no documented rule.
- **Whether `file_id` inputs participate in prefix caching.**
- **Workflow-command annotation count limits.** The docs page states none.
- **Whether Obsidian property links are drawn in the graph view.** The docs are silent.
- **How SubQ tokenizes literal special-token strings** (`<|endoftext|>`).

---

## Appendix A: SubQ probes run on 2026-12-14

Direct `POST https://api.subq.ai/v1/chat/completions`, `model: subq-savant-1.4`, `reasoning_effort: low`. Local counts used `gpt-tokenizer` 4.1.2 (`o200k_base`, `cl100k_base`). Scripts were throwaway (session scratchpad).

| Probe | Input | Result |
|---|---|---|
| Overhead | "Reply with OK." | `prompt_tokens` 104 (a separate streamed one-line question: 40) |
| Tokenizer ratio, code | 40,000 chars of Repomix TS source; o200k 9,600 / cl100k 9,610 | `prompt_tokens` 10,354 → ≈1.07× o200k after overhead |
| Tokenizer ratio, prose | 40,000 chars of SubQ docs Markdown; o200k 10,101 / cl100k 10,193 | `prompt_tokens` 10,373 → ≈1.02× |
| Cache, small | Same 10k prompt twice, same key | 2nd call `cached_tokens` 10,240 (code) and 10,368 (prose) |
| Streaming | One-sentence question, `stream_options.include_usage: true` | 43 readable `delta.reasoning`, 35 `delta.content`, usage in final chunk, `[DONE]` |
| Tools | 1 strict tool, "open src/app.ts 10–20" | Tool call streamed; reasoning **encrypted** (`rt1.0.…`) |
| History with `reasoning_content` | Assistant turn carrying `reasoning_content` | Accepted (200) |
| Tools + json_schema | Same tool plus `response_format` | **No tool call**; returned schema JSON with an empty answer |
| Tokenizer ratio by language | First 60,000 chars of each corpus file + "Reply with OK." (`prompt_tokens` − 104 overhead) ÷ o200k | `gdpr.txt` 11,837 vs o200k 11,725 (1.00×); `fr-loi-78-17` 15,348 vs 13,655 (1.12×); `bg-zzld` 24,116 vs 21,701 (1.11×; chars/4 = 15,000); `de-bdsg` 16,195 vs 13,335 (1.21×); `nl-uavg` 17,223 vs 13,232 (1.29×) |
| Large cold | 3.6M chars of AI SDK docs → o200k 823,874 | `prompt_tokens` 851,505 (≈1.034×); TTFT **34.8 s**; reasoning 1,770 tokens, encrypted |
| Large warm, same key, new question | Same prefix | `cached_tokens` 851,456; TTFT **2.6 s** |
| Large, new key A, ~6 min later | Same prefix, long answer | `cached_tokens` 0; TTFT 25.3 s; 2,259 completion tokens (685 reasoning); content ≈58 tok/s |
| Large, new key B, ~10 s after A finished | Same prefix, "Reply with OK." | `cached_tokens` 0; total 18.0 s |
| Large, new key K (19:33:29 UTC), ~30 s after B | Identical prompt to B | `cached_tokens` **851,456** (hit B's entry); TTFT 4.5 s |
| Key K again, immediately | Same | 851,456 cached; TTFT 4.6 s |
| No key, immediately | Same | `cached_tokens` 0; TTFT 16.3 s |
| Key K after 5-min idle (19:38:55) | Same | 851,456 cached; TTFT 4.0 s |
| Key K after a further 10-min idle (19:48:59) | Same | 851,456 cached; TTFT 3.6 s |
