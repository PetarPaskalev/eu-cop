# Real case: AI_Agent_Logistics

EU Cop ran on a real codebase, not only on HireFlow, the demo app with planted problems. AI_Agent_Logistics is an AI agent that reads a moving company's customer mail and completes its orders. It is a private repo; its code is quoted here with the owner's permission.

The repo was audited twice with the same model, prompts, schemas and verifier. The only difference was the context:

- **Full context:** the whole repo plus the whole law corpus in one SubQ Savant request.
- **RAG baseline:** BM25 retrieval over code chunks and law articles, about 100k + 100k tokens.

One repo is an example, not a benchmark. The scored comparison over HireFlow's answer key is in the eval (see the root README).

## Results

| | Full context | RAG baseline |
|---|---|---|
| One request, SubQ's count | 2,721,845 tokens (the engine estimated 2,870,891: code 1,440,444 + law 1,430,447) | 191,102 tokens (estimated 200,760) |
| Findings, all passing the citation checks | 3 | 3 |
| Found by both | 2 | 2 |
| Found only by this run | 1 | 1 |
| Cost | $0.23 | $0.04 |
| Time | 11 min 15 s | 6 min 26 s |

The full-context run read 8,172,419 prompt tokens across all its calls; 83% came from SubQ's cache. SubQ counted its first request at 2,721,845 tokens (the law is 1.33M by SubQ's count), and 1,325,312 of them were already cached, because the law corpus was cached from an earlier audit of a different repo.

**Found by both:**

- No processor agreement with the client (GDPR Art. 28(3)).
- Customer mail sent to AI providers outside the EU without documented safeguards (GDPR Art. 44, 46(1)).

**Only RAG found:** evaluation traces built from real customer data are kept where erasure requests can't reach them (GDPR Art. 28, 24).

**Only full context found:** the operator handling-time metric monitors named employees without a documented basis (low severity, confidence 0.4). This finding needs three things read together:

| Evidence | Why it matters |
|---|---|
| `CLAUDE.md:270`, "about 131 a working day (Genk 61%, Novara 26%, Duisburg 7%, Istanbul 6%)" | a German office, so German law applies |
| `supabase/functions/review-timing-metrics/aggregate.ts:6` | the function times each operator's handling |
| `supabase/functions/review-timing-metrics/index.ts:163`, `.select("operator_id, decision, opened_at, decided_at")` | per named operator |

The law it cites is GDPR Art. 88(1), which lets member states set rules for employee data, and BDSG § 26 Abs. 1, the German rule that employee data may be processed only where needed for the employment relationship. The project note, the code in another folder and the national law sit far apart, and the RAG run didn't make this finding.

The RAG run's company profile also missed one AI feature, the Auto-Approve gate, which the full-context run listed.

## What we got wrong

The full-context finding's `applies_because` cited `CLAUDE.md:269`; the Duisburg line is 270. The verifier checked evidence lines and law quotes, but not references written inside the reasoning. It now checks that every file:line written there exists in the repo (`citation_check.refs_ok`, shown in the app as "References exist in the code", with a "Check refs" chip when one doesn't). That catches invented files and out-of-range lines. A reference to a real neighbouring line, as here, still needs a human eye.

## Reproduce it

Excluded paths for both runs: `tests/**`, `**/*.test.*`, `**/*.spec.*`, `notebooks/**`, `docs/history/**`, `samples/**`, `**/*.p8`, `**/*.env`.

Full context, from `engine/`:

```bash
node src/cli.ts audit <path-to-repo> --format json,md \
  --exclude 'tests/**' --exclude '**/*.test.*' --exclude '**/*.spec.*' \
  --exclude 'notebooks/**' --exclude 'docs/history/**' --exclude 'samples/**' \
  --exclude '**/*.p8' --exclude '**/*.env'
```

RAG baseline: start the API from `engine/` with `ALLOWED_ROOTS=<path-to-repo> npm run serve`. In the web app, choose **RAG** on the Audits page and paste the globs above under **Skip files**, or call the API:

```bash
curl -X POST localhost:8787/api/audits -H 'content-type: application/json' -d '{
  "source": {"kind": "path", "value": "<path-to-repo>"},
  "options": {"target": "rag", "exclude": ["tests/**", "**/*.test.*", "**/*.spec.*",
    "notebooks/**", "docs/history/**", "samples/**", "**/*.p8", "**/*.env"]}
}'
```

Pick both audits on the Audits page and press **Compare** to see the matched findings side by side.

EU Cop is an AI system. Its findings are not legal advice.
