# Eval

Our own eval system, inspired by Langfuse. Code in `engine/src/eval/` and `engine/src/store/`.

| Part | What it does |
|---|---|
| Traces | Every audit, chat turn and experiment item is a trace, with spans for pack, stage 1, stage 2 and repair. Each SubQ call is recorded with prompt, cached, output and reasoning tokens, latency and cost. |
| Scores | Numeric, categorical or boolean, from `deterministic`, `llm_judge` or `human`, on a trace or a single finding. |
| Datasets and experiments | A dataset is a base repo plus flip variants (`eval/datasets/`). An experiment runs a target (`auditor` = full context, `rag` = baseline) over every item. Two experiments can be compared side by side. |
| Deterministic scoring | Findings are matched to the secret answer key (Hungarian matching), giving precision, recall, F1 (lenient and strict), cross-file recall, decoy false positives and key accuracy. Also profile accuracy per field, citation validity and flip consistency. |
| LLM judge | SubQ Snap scores evidence, applicability, provision fit and fix (1–5), plus the probability that the finding is real. It sees the cited code and the full cited articles. |
| Annotation queue | Contested and unmatched findings go to human review; judge–human agreement is Cohen's κ. |
| Prompt versions | Prompts are files in `engine/prompts/`; their hash is on every trace and experiment. |

**Answer keys never reach the model.** They live in `eval/answer-keys/` and carry a canary string; the packer refuses any file that contains it.

**RAG baseline.** Same model, prompts, schemas, verification and repair. Only the context differs: BM25 retrieval of about 100k tokens of code and 100k of law, with SubQ-written queries.

**Fair comparison.** A test case that fails on either side (SubQ error, timeout, cut-off output) is left out of both means. `scripts/merge-experiments.ts` merges a re-run of failed cases with the original run.

## Run it

```bash
cd engine
node scripts/e2e.ts --dataset hireflow            # auditor + RAG + flip explanations + summary
node scripts/e2e.ts --dataset quillon --only no-teen --rag-only no-teen --skip-flips
node scripts/merge-experiments.ts --dataset quillon --auditor <id>,<id> --rag <id>,<id>
```

Results are written to `eval/results/`.
