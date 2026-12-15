# Demo apps

Both are realistic codebases with planted problems, compliant decoys and flip variants (one change each). The answer keys in `eval/answer-keys/` say exactly which findings must appear or disappear. The keys never enter the model context.

## HireFlow ([`demo/hireflow`](../demo/hireflow))

An AI hiring platform (Next.js) for the Netherlands and Bulgaria. It is both B2B (employers buy seats) and B2C-like (candidates sign up; paid "Premium candidate" plan). About 70k tokens of code.

Planted problems include:
- student signup on consent from 14 (NL requires 16);
- CV "Match Score" ranking (AI Act Annex III) that uses graduation year as an age proxy;
- auto-reject without human review (GDPR Art. 22);
- a chatbot that never says it is an AI (Art. 50);
- the Bulgarian personal number (ЕГН) exposed through a public API;
- 24-month retention of rejected candidates;
- Premium with no withdrawal button, a fake countdown and a pre-ticked renewal;
- charging job seekers at all (Waadi art. 3, ЗНЗ чл. 28);
- a LinkedIn pixel that loads before consent;
- salary-history questions;
- CVs sent to a US LLM.

Flip variants: `no-consumer-plan`, `no-bg-locale`, `no-student-jobs`, `emotion-flag-on`.

HireFlow is small enough that the RAG baseline (up to 100k tokens of code) sees most of it, so it mainly tests whole law against retrieved law.

## Quillon ([`demo/quillon`](../demo/quillon))

An AI-agent consumer-finance app for Germany, France and the Netherlands. About 776k tokens of code in 1,575 files. Its 17 planted problems each have evidence spread over 2–4 folders, and there are 10 decoys. It is the cross-file test: retrieval sees only a slice of it.

Flip variants: `no-fr-market`, `workforce-affect-off`, `eu-llm-region`, `no-teen`.
