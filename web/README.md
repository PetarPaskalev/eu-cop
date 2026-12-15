# EU Cop web app

The frontend for EU Cop: the landing page and the app where you run audits, read findings, ask the agent and check the eval. It talks to the engine's HTTP API (`../engine`, port 8787).

> **Not legal advice.** EU Cop is an engineering aid; no findings does not mean compliant. Every screen says so, and any draft law is labelled as a draft.

## Run it

```bash
npm install

# Against the engine (start it first: cd ../engine && npm run serve)
NEXT_PUBLIC_USE_MOCKS=0 npm run dev

# On sample data, no engine needed (a banner says so on every screen)
npm run dev
```

Open http://localhost:3000. The landing page is `/`, the app starts at `/audits`.

For UI work with no SubQ spend, run the engine on its fake gateway:

```bash
cd ../engine
EUCOP_FAKE_GATEWAY=test/fixtures/fake-audit.json EUCOP_FAKE_DELAY_MS=6000 \
  ALLOWED_ROOTS=$PWD/test/fixtures npm run serve
```

`EUCOP_FAKE_DELAY_MS` slows every fake call, so the progress screen can be seen and filmed.

| Variable | Default | What it does |
|---|---|---|
| `NEXT_PUBLIC_ENGINE_URL` | `http://localhost:8787` | Where the engine runs |
| `NEXT_PUBLIC_USE_MOCKS` | on | Set to `0` to use the engine instead of sample data |

## What's in the app

| Page | What you do there |
|---|---|
| `/audits` | Paste a repo path or Git URL, choose **Full context** or **RAG**, optionally **Skip files** (globs), run. Tick two audits to compare them. A worked example is in [`docs/real-case.md`](../docs/real-case.md). |
| `/audits/:id` | Live progress while it runs: the code and law token split of the one SubQ Savant request, each stage with a clock. When done: the applicability profile (change a field and only stage 2 re-runs), findings, and each finding's chain from code to law to fix. Exports: SARIF, Obsidian vault and canvas, Markdown, JSON. |
| `/audits/compare?a=&b=` | **Full context vs RAG** on the same repo: tokens sent, findings, cost and time, then the findings matched (only full context / both / only RAG). With two full-context audits, e.g. a repo and a variant, **What changed**: Savant reads the law and both versions in one request and explains why the legal picture moved. |
| Agent (⌘K) | Chat over the audit's cached context. It shows which files and articles it looked at. It only proposes profile changes and exports, as cards you approve. Its first reply says it is an AI system (AI Act Art. 50(1)). |
| `/evals` | Experiments over the HireFlow dataset: full context vs the RAG baseline, F1, precision, recall, citation validity, cost. Tick two to compare. |
| `/evals/traces` | Every audit, chat turn and judge call as a trace: spans and SubQ generations with tokens, cached tokens, latency and cost. |
| `/evals/review` | Human review of findings, next to the judge's scores (SubQ Snap). Builds the judge-vs-human agreement. |

## How it is built

- Next.js 16 (App Router, Cache Components), React 19, Tailwind CSS 4, shadcn/ui on Base UI, Magic UI's animated beam, SWR, the AI SDK's `useChat`.
- `lib/contract.ts` (and the `lib/canary.ts` it imports) are verbatim copies of `engine/src/`, the API's source of truth. Re-copy them when the engine changes; don't import across folders. `allowImportingTsExtensions` is on so the copy stays verbatim.
- `lib/config.ts` decides which endpoints go to the engine and which use sample data (`lib/mock-data.ts`, which mirrors the engine's shapes).
- `lib/api.ts` has the fetchers, SWR hooks and actions. Audit progress follows the engine's server-sent events (`components/app/audit-progress.tsx`).
- The agent streams AI SDK UI messages. `data-action` parts become approval cards; nothing changes until you approve.

## Design

EU blue with gold, on a paper-white ground. EU Cop is not affiliated with the EU and doesn't use the EU emblem; the mark is a shield with one gold star.

| Token | Hex | Use |
|---|---|---|
| paper | `#F6F8FC` | page ground |
| ink | `#0E1B3D` | text |
| eu | `#003399` | primary, code tokens in the context meter |
| gold | `#FFCC00` | accent, law tokens in the context meter, draft warnings |
| violation | `#C8102E` | errors, removed code |
| rule | `#D8DEEA` | borders |
| quiet | `#56607A` | secondary text |

Type: Schibsted Grotesk for the UI, Source Serif 4 for quoted law (Latin and Cyrillic), JetBrains Mono for code, with ligatures off so `=>` stays `=>`.

## Checks

```bash
npx tsc --noEmit
npx eslint app components lib
npx next build
```
