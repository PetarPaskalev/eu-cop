# EU Cop

**Whole repo + whole law, one context.** EU Cop audits a code repository against EU and national law (GDPR, AI Act, consumer law, employment and national implementation acts) by loading **all of the code and all of the legal text** into a single SubQ Savant context of up to 4M tokens. It first works out **which law applies**, from evidence scattered across the repo, and then audits against exactly that law. Every citation is checked mechanically against the code and the law text.

> **Not legal advice.** EU Cop is an engineering aid; no findings does not mean compliant. Draft laws are always labelled as drafts.

Built for SubQ's Contextmaxxing Competition. Every model call runs on SubQ: **Savant** for auditing, repair, chat and the flip explanation; **Snap** for judging.

---

## Why it needs the whole context

Whether a rule applies is rarely visible in one file. It depends on many signals spread across the repo:
- a `bg.json` locale and a `+359` phone validator;
- EUR prices;
- a terms page that says "business use only" while a consumer signup exists;
- an age gate set at 14;
- a feature flag that turns on emotion analysis.

Applying the law then means reading the **national** text that exercises an EU option. The Dutch UAVG, the Bulgarian ЗЗЛД (чл. 25в: 14, not 16) and the Belgian law (art. 7: 13) are all in their original languages, next to the EU text, together with the dates on which each obligation starts to apply.

EU Cop does this in two stages over **one cached prefix** (`[system][LAW][REPO]`):

1. **Stage 1: applicability profile.** From the code, EU Cop infers:
   - the target countries;
   - B2B / B2C;
   - whether minors are involved, and the age gates;
   - the AI Act role and risk class of each feature;
   - the GDPR role of each data flow;
   - any conflicting signals.

   Every conclusion carries `file:line` evidence and a confidence.
2. **Stage 2: findings.** Each finding is a chain: **code evidence → why it applies → provision (EU or national, quoted verbatim) → finding → fix**. For example: "Applies because: BG users (locales/bg.json:1) + consent signup (app/signup/page.tsx:42)".

Then a **mechanical verifier** runs, with no LLM:
- every cited file and line exists and contains the quoted snippet;
- every quote is found in the cited article of the cited law (Unicode-normalised, so Bulgarian, German and Dutch text match);
- the law's status (in force / draft / repealed) comes from the corpus, never from the model.

Failures get one repair round. What still fails is shown as **unverified**, never as fact.

You can **correct the profile** ("we don't serve Bulgaria"). Only stage 2 re-runs, on the same cached context, which takes seconds of prefill instead of minutes.

## What you can do with it

| Surface | What it does |
|---|---|
| **Web app** (`web/`, separate) | Shows the applicability profile with evidence, findings with their chains, code and law panes, and a dependency graph. Includes the chat agent with approval cards, the eval dashboards and exports. |
| **Chat agent** | `POST /api/audits/:id/chat`. Same cached law+repo prefix, so turns are cache hits. It can open files and articles. It only **proposes** changes (profile overrides, exports) as Approve cards and never acts by itself. |
| **CLI** | `eu-cop audit <path>`: full or PR-diff mode. Writes SARIF, Markdown, PR-review JSON, an Obsidian vault and JSON Canvas. Can exit non-zero on high findings. |
| **GitHub Action** | [`action/`](action/README.md): PR review comments on new findings, SARIF to code scanning, job summary, `fail-on`. |
| **Flip explain** | `POST /api/flip`: Savant gets **the law plus both versions of the repo** in one context, along with the diff and both audits, and explains why one small change moved the legal picture. |
| **Eval** | Our own, Langfuse-inspired (see below): datasets, experiments, traces, scores, an LLM judge on SubQ Snap, an annotation queue, and a RAG baseline. |
| **Obsidian** | `vault.zip`: one note per finding, provision, law, jurisdiction and file, joined by `[[wikilinks]]`, so Obsidian's graph view shows how code, applicability and law connect. Plus an `audit.canvas`. |

## Quick start

Requires Node 26 and a SubQ API key.

```bash
cd engine
npm ci
echo "SUBQ_API_KEY=sk-..." >> ../.env.local    # never commit this file

# size check only, no API call:
node src/cli.ts audit ../demo/hireflow --dry-run

# audit the HireFlow demo (≈1.5M tokens: ~70k of code + ~1.43M of law):
node src/cli.ts audit ../demo/hireflow --out ../out --format json,sarif,md,vault,canvas

# API for the web app on :8787 (WEB_ORIGIN defaults to http://localhost:3000):
npm run serve

# eval: whole-context auditor vs RAG baseline over the HireFlow dataset, judged by SubQ Snap:
node src/cli.ts eval run --dataset hireflow --target auditor --judge snap
node src/cli.ts eval run --dataset hireflow --target rag --judge snap
node src/cli.ts eval compare <auditor-experiment-id> <rag-experiment-id>
```

Offline mode, with no SubQ spend (for UI work and tests): `EUCOP_FAKE_GATEWAY=test/fixtures/fake-audit.json`, plus optionally `EUCOP_FAKE_DELAY_MS=20000`.

### Web app

```bash
cd web && npm install
NEXT_PUBLIC_USE_MOCKS=0 npm run dev   # talks to the engine on :8787
npm run dev                           # sample data only, no engine needed
```

See [`web/README.md`](web/README.md).

Tests: `cd engine && npm test` (node:test; no network).

## The eval system (ours, inspired by Langfuse)

| Idea | In EU Cop |
|---|---|
| Traces / observations | Every audit, chat turn and experiment item is a trace. Spans cover pack, stage1, stage2 and repair. Each SubQ call is a generation with prompt / **cached** / output / reasoning tokens, latency and cost. |
| Scores | Each score is numeric, categorical or boolean, with source `deterministic`, `llm_judge` or `human`, attached to a trace or a finding. |
| Datasets / experiments | `eval/datasets/hireflow.json`: base plus four flip variants. Experiments run a target (`auditor`, `rag`) over every item and aggregate the scores. Two experiments can be compared side by side. |
| Deterministic scorers | Hungarian matching of findings to the **secret answer key**, giving precision / recall / F1 (lenient and strict), decoy false positives and key accuracy. Also profile accuracy by field, citation validity and flip consistency. |
| LLM-as-judge | **SubQ Snap** scores each finding's evidence, applicability, provision fit and fix on a calibrated 5-level scale, plus the probability that it is a real issue. It sees the cited code and the **full text** of each cited article, guided by the answer key. Optional second opinion: Savant re-reads the whole context (flagged self-judged). |
| Annotation queue | Contested and unmatched findings go to human review. Judge-human agreement is reported as Cohen's κ. |
| Prompt management | Prompts are versioned files (`engine/prompts/*.md`). The version hash is on every trace and experiment. |

**Leakage guard:** answer keys live in `eval/answer-keys/` and carry a canary string. The packer refuses any file containing it, so keys can never enter the model context.

**A real codebase (an example, not a benchmark):** [`docs/real-case.md`](docs/real-case.md) compares full context and RAG on a private logistics-agent repo, with the owner's permission. Both runs found three verified findings, two of them shared; full context also found a German employee-monitoring issue that needed a project note, code in another folder and the BDSG read together.

**RAG baseline:** same model, prompts, schemas, verification and repair. The only difference is the context: BM25 retrieval over code chunks and law articles, about 100k + 100k tokens, using SubQ-generated queries.

### Results

_Pending: filled in from `eval/results/` after the live run._

## The law corpus

47 acts, about 1.43M tokens, all from official sources. Drafts are labelled. Full list with licences: [`docs/SOURCES.md`](docs/SOURCES.md).

- **EU:**
  - AI Act (consolidated with Reg. 2026/1744, the Digital Omnibus on AI) and GDPR;
  - consumer law: UCPD, CRD incl. the withdrawal button, the Digital Content Directive, the Unfair Contract Terms Directive, PLD 2024/2853, the old PLD (transitional);
  - ePrivacy, DSA, Data Act, Accessibility Act, Cyber Resilience Act, NIS2, e-commerce, price indication, geo-blocking;
  - employment: the three equality directives, Pay Transparency, Platform Work;
  - drafts: the Digital Omnibus (data/GDPR) and the Digital Fairness Act.
- **National (original languages):**
  - NL: UAVG, Telecommunicatiewet 11.7a, AWGB, WGBL, BW 6 (consumer), Waadi; drafts: AI Act implementation bill, pay transparency bill.
  - BG: ЗЗЛД, ЗЕТ, ЗЗДискр, ЗЗП, ЗНЗ.
  - DE: BDSG, KI-MIG, TDDDG, AGG.
  - FR: Loi 78-17, Code du travail excerpts.
  - BE: the law of 30 July 2018, WEC, Antidiscriminatiewet.

## The HireFlow demo

[`demo/hireflow`](demo/hireflow) is a realistic AI hiring platform (Next.js), used for the demo and the eval:
- it is **both** B2B (employers buy seats) and B2C-like (candidates sign up; paid "Premium candidate" plan);
- it targets the **Netherlands and Bulgaria**.

Planted problems:
- student signup on consent from 14 (NL needs 16);
- CV "Match Score" ranking (AI Act Annex III), using graduation year as an age proxy;
- auto-reject without human review (GDPR Art. 22);
- a chatbot that never says it is an AI (Art. 50);
- ЕГН exposed through a public API (ЗЗЛД чл. 25ж);
- 24-month retention of rejected candidates (чл. 25к);
- Premium with no withdrawal button, a fake countdown and a pre-ticked renewal;
- **charging job seekers at all** (Waadi art. 3, ЗНЗ чл. 28);
- a LinkedIn pixel that loads before consent;
- asking for salary history;
- an incomplete DPA;
- CVs sent to a US LLM.

There are also **decoys** that look bad but are compliant.

**Flip variants** change one thing each: `no-consumer-plan`, `no-bg-locale`, `no-student-jobs`, `emotion-flag-on`. The answer keys say exactly which findings must appear or disappear.

## Repository layout

```
engine/        TypeScript engine: corpus, packer, SubQ gateway, audit pipeline, verifier, emitters, API, chat, eval, RAG, CLI
  prompts/     versioned prompt files
corpus/        law texts (+ .meta.json: status, dates, licence, attribution); _raw/ (downloads) is not committed
demo/          HireFlow + flip patches
eval/          datasets, secret answer keys, results
action/        GitHub Action
docs/          design spec, implementation plan, sources, demo script
research/      background research (landscape, architecture, law corpus)
web/           frontend (separate project)
```

## Limits

- **Not legal advice.** The corpus covers the acts listed and five member states. Other laws, sector rules, case law and guidance are out of scope.
- Savant can be wrong. Citations are verified mechanically, but legal interpretation is not. Contested answer-key items go to human review.
- Bulgarian consolidated texts are reconstructions (see SOURCES).
- Cost: a cold audit of a ~1.5M-token context costs about $0.15–$0.20 at list price. Re-runs, overrides, chat and judging reuse the cache.
