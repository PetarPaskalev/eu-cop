# EU Cop

EU Cop checks a code repository against EU and national law. It puts **the whole repo and the whole law (47 acts, 1.33M tokens as SubQ counts them) into one SubQ Savant context**, works out which laws apply, and reports findings whose citations are checked against the code and the law text.

> **Not legal advice.** EU Cop is an engineering aid; no findings does not mean compliant. Draft laws are always labelled as drafts.

Built for SubQ's Contextmaxxing Competition. Every model call runs on SubQ: Savant audits, Snap judges.

## How it works

1. **Which law applies.** Savant reads signals from anywhere in the repo, such as a `bg.json` locale, a `+359` phone check, EUR prices, an age gate at 14 or an emotion-analysis feature flag. From them it infers the countries, B2B or B2C, minors, the AI Act role and risk class, and the GDPR roles. Every conclusion cites `file:line`.
2. **Findings.** Each finding is a chain: code evidence → why it applies → the law, quoted verbatim (EU or national, in the original language) → fix.
3. **Verification, without an LLM.** Every cited line must contain the quoted code, and every quote must appear in the cited article. A law's status comes from the corpus, never from the model. Anything that still fails after one repair round is shown as unverified.

The prompt is `[system][LAW][REPO][task]`. The law block uses one SubQ cache key shared by every audit of every repo (cache-augmented generation). Stage 2, profile corrections ("we don't serve Bulgaria") and chat reuse the cached context.

## Use it

| | |
|---|---|
| **GitHub Action** | PR summary comment, inline comments on changed lines, and an `EU Cop` check run as the merge gate. See [action/README.md](action/README.md). |
| **CLI** | `eu-cop audit <path>`, full or `--diff <base>`. Writes SARIF, Markdown, an Obsidian vault and JSON Canvas. |
| **Web app + chat** | [`web/`](web/README.md): the profile with evidence, findings with code and law side by side, and eval dashboards. A chat agent only proposes changes, as approval cards. |
| **Eval** | Traces, scores, datasets, experiments, an LLM judge, an annotation queue and a RAG baseline. See [docs/eval.md](docs/eval.md). |

```bash
cd engine && npm ci                                # Node 26
echo "SUBQ_API_KEY=sk-..." >> ../.env.local        # gitignored, never commit it
node src/cli.ts audit ../demo/hireflow --dry-run   # size check, no API call
node src/cli.ts audit ../demo/hireflow --out ../out --format json,sarif,md,vault,canvas
npm run serve                                      # API on :8787 for the web app
```

Tests: `npm test` in `engine/`, with no network. To work offline at no SubQ cost, set `EUCOP_FAKE_GATEWAY=test/fixtures/fake-audit.json`.

### In CI

```yaml
- uses: actions/checkout@v7
  with:
    fetch-depth: 0
- uses: YOUR-ORG/eu-cop/action@v1
  with:
    subq-api-key: ${{ secrets.SUBQ_API_KEY }}
```

- **A push to main** runs a full audit and saves it as a baseline.
- **A PR** reuses that baseline. It skips the "which law applies" step and the coverage sweep and analyses only the PR's changes, with the whole repo still in context. Measured: **91 seconds and $0.02** instead of 35 minutes and $0.23 ([details](eval/results/2026-12-15/incremental/README.md)).
- **PRs from forks** get a safe two-workflow setup in [action/examples/](action/examples/).

## Results

Both demos were run on 2026-12-15: 5 test cases each, one run per case, judged by SubQ Snap. The RAG baseline uses the same model and prompts with ~200k retrieved tokens.

**Quillon**, the cross-file test: ~776k tokens of code and 17 planted problems, each spanning 2–4 folders, so recall here is cross-file recall. Full numbers are in [eval/results/2026-12-15-quillon-summary.md](eval/results/2026-12-15-quillon-summary.md).

| Mean over 5 cases | Full context | RAG |
|---|---|---|
| F1 vs answer key | **0.83** | 0.70 |
| Precision / recall | 0.79 / **0.89** | **0.87** / 0.60 |
| Flip consistency | **0.85** | 0.60 |
| Law quotes verified | 98.1% | **98.7%** |
| Cost / time per case | $0.27 / 30.3 min | $0.08 / 37.4 min |

- **Full context leads on Quillon.** It has the higher F1 in 4 of the 5 cases. RAG missed 40% of the problems and full context 11%. The cost is precision: full context flagged 2 compliant decoys and RAG none.
- **The law came from SubQ's cache.** In 3 of the 5 cases, the first call read the whole law (1.33M tokens) from cache. A warm-up call just before did not help the call right after it ([notes](eval/results/2026-12-15-quillon-summary.md#notes)).
- **The cache, tested on one identical request** ([details](eval/results/2026-12-15/cag/README.md)): from cache it cost $0.021 instead of $0.208 and answered in 12 s instead of 56 s. Every repo uses the same cache key, so a HireFlow request read the 1.33M tokens of law a Quillon request had cached. Under a different key, the same content read nothing.

**HireFlow**: a small repo. Full numbers are in [eval/results/2026-12-15-summary.md](eval/results/2026-12-15-summary.md).

| Mean over 5 cases | Full context | RAG |
|---|---|---|
| F1 vs answer key | 0.68 | **0.75** |
| Precision / recall | **0.82** / 0.71 | 0.79 / **0.74** |
| Flip consistency | 0.63 | **0.74** |
| Law quotes verified | **100%** | 98.3% |
| Cost / time per case | $0.23 / 28.5 min | $0.07 / 21.8 min |

- **RAG leads on HireFlow.** One full-context case is an outlier: Savant returned only 2 findings. Without it, full context averages 0.80 against RAG's 0.77.
- **HireFlow is small** (~70k tokens of code), so RAG sees most of it.
- **Incremental PR check:** turning on interview emotion analysis was caught in **91 seconds** as 🔴 Critical (AI Act Art. 5(1)(f)). The evidence ran across 5 files and every citation was verified. The law was read from SubQ's cache, which audits of another repo had filled.
- **On a real PR** ([#2](https://github.com/PetarPaskalev/eu-cop/pull/2)), enabling interview emotion analysis failed the check with a 🔴 Critical finding (AI Act Art. 5(1)(f)). Its evidence ran through four files, `feature-flags.ts → affect.ts → insights.ts → InterviewInsightsPanel.tsx`.
- **On a private codebase** ([docs/real-case.md](docs/real-case.md)), only full context found a German employee-monitoring issue that needed a project note, code in another folder and the BDSG read together.

## Law and demos

- **Law:** 47 acts from official sources, in their original languages. EU (AI Act, GDPR, consumer law, ePrivacy, DSA, Data Act, accessibility, CRA, NIS2, employment) plus national law for NL, BG, DE, FR and BE. Drafts are labelled. Details and licences: [docs/SOURCES.md](docs/SOURCES.md).
- **Demos:** [HireFlow](demo/hireflow) (AI hiring, NL + BG) and [Quillon](demo/quillon) (AI-agent finance, DE/FR/NL). Both have planted problems, compliant decoys and flip variants. See [docs/demos.md](docs/demos.md).

## Layout

```
engine/   audit engine: corpus, packer, SubQ gateway, pipeline, verifier, API, chat, eval, CLI
corpus/   law texts with status, dates and licence metadata
demo/     HireFlow and Quillon
eval/     datasets, secret answer keys, results
action/   GitHub Action and fork-PR workflows
web/      web app
docs/     sources, eval, demos, design spec
```

## Limits

- **Not legal advice.** The corpus covers the acts above in five member states. Other laws, sector rules, case law and guidance are out of scope.
- Savant can be wrong. Citations are verified mechanically; legal interpretation is not.
- Measured: a full audit takes 12–40 minutes and costs about $0.20–$0.35.
