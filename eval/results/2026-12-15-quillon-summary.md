# EU Cop eval: quillon (2026-12-15)

> Not legal advice. EU Cop is an engineering aid; no findings does not mean compliant.

Auditor experiments: `848407bd-a0c7-409b-993a-88bda19ca3ba`, `53a0963b-4e1a-4448-bfef-ad48b7b2c4fa` · RAG experiments: `adfebe2f-00dd-4b93-8d6c-69aa0c19110d`, `cda5bbbe-adc8-4f8f-8ab6-84254ad992e4` (later runs re-ran items that failed earlier; prompts 11d1f64a9086, 114e061fac15)

Compared on the **5 test case(s) both finished**: base, workforce-affect-off, no-fr-market, eu-llm-region, no-teen.

## Whole-context auditor vs RAG baseline (mean over common test cases)

| metric | auditor (whole repo + whole law) | RAG (top-k excerpts) |
|---|---|---|
| f1 | 0.826 | 0.697 |
| precision | 0.785 | 0.865 |
| recall | 0.888 | 0.604 |
| recall_cross_file | 0.888 | 0.604 |
| f1_strict | 0.826 | 0.610 |
| key_accuracy | 0.871 | 0.612 |
| flip_consistency | 0.853 | 0.603 |
| decoy_fp | 0.400 | 0.000 |
| profile.overall | 0.997 | 0.973 |
| profile.jurisdictions | 1.000 | 1.000 |
| profile.business_model | 1.000 | 1.000 |
| profile.minors | 1.000 | 1.000 |
| profile.ai_features | 0.983 | 0.867 |
| citation.evidence_valid | 1.000 | 0.987 |
| citation.quote_validity | 0.981 | 0.987 |
| judge.provision_fit | 4.757 | 4.303 |
| judge.applicability | 4.712 | 4.599 |
| judge.real_issue | 0.999 | 0.992 |
| findings | 18.800 | 11.600 |
| usage.prompt_tokens | 7930900 | 655077 |
| usage.cached_tokens | 6615450 | 386406 |
| usage.cost_usd | 0.271 | 0.077 |
| usage.latency_ms | 1819879 | 2244253 |

## Per test case

Stage 1 from cache = tokens SubQ served from its prompt cache on the first call of the audit (CAG: the law is shared by every audit).

### Auditor

| variant | f1 | recall_cross_file | key_accuracy | profile | findings | cost $ | stage 1 from cache |
|---|---|---|---|---|---|---|---|
| base | 0.865 | 0.941 | 0.941 | 1.000 | 20.000 | 0.236 | 1.33M of 2.08M |
| workforce-affect-off | 0.737 | 0.875 | 0.824 | 1.000 | 22.000 | 0.322 | 0.00M of 2.08M |
| no-fr-market | 0.909 | 0.938 | 0.882 | 0.983 | 17.000 | 0.339 | 0.00M of 2.06M |
| eu-llm-region | 0.828 | 0.750 | 0.765 | 1.000 | 13.000 | 0.222 | 1.33M of 2.08M |
| no-teen | 0.789 | 0.938 | 0.941 | 1.000 | 22.000 | 0.235 | 1.33M of 2.08M |

### RAG

| variant | f1 | recall_cross_file | key_accuracy | profile | findings | cost $ | stage 1 from cache |
|---|---|---|---|---|---|---|---|
| base | 0.688 | 0.647 | 0.647 | 0.967 | 15.000 | 0.111 | 0.00M of 0.19M |
| no-fr-market | 0.667 | 0.563 | 0.588 | 0.967 | 11.000 | 0.053 | 0.00M of 0.19M |
| eu-llm-region | 0.545 | 0.375 | 0.412 | 0.967 | 6.000 | 0.051 | 0.00M of 0.19M |
| no-teen | 0.786 | 0.688 | 0.647 | 0.967 | 12.000 | 0.086 | 0.00M of 0.19M |
| workforce-affect-off | 0.800 | 0.750 | 0.765 | 1.000 | 14.000 | 0.085 | 0.00M of 0.19M |

## Flip test: one change, whole legal picture (Savant with law + both repos in one context)

### workforce-affect-off
The one-line change stops workforce from sending the staff side of call audio to the prosody model: `computeCoachingSignals` now writes only calls, handle time and hold time to `qa_handle_time_daily`, and the tone table, the diarisation and recording clients and the 'Stress in voice' metrics are deleted. The AI Act prohibits 'the use ... of AI systems to infer emotions of a natural person in the areas of workplace and education institutions' (Art. 5(1)(f)); with no emotion inference from staff voice, that prohibition has no object. The remaining affect use is text-only ticket triage, which is not emotion recognition because Art. 3(39) requires inference on the basis of biometric data. The base audit's critical finding therefore disappears, while employment-law and data-protection questions about monitoring staff handle time remain (for example BDSG § 26 and works-council consultation). Other differences between the two audit outputs are not consequences of this diff and are noted below.

_1 profile change(s) · 0 finding(s) added · 1 removed · ~2982k tokens in context_

## Notes

- **Prompt versions.** `11d1f64a9086` (first run) and `114e061fac15` (re-run) differ only by `engine/prompts/incremental.md`, added for PR audits and never read by a full audit. The stage 1, stage 2, sweep and repair prompts are byte-identical, so the merged runs are like-for-like.
- **Law cache (CAG).** The re-run started with a warm-up call that sent only the law (1,325,432 tokens, cold) and ended at 10:09:32.163. The first stage 1 started 0.4 s later and still read nothing from cache. The next two stage 1 calls (eu-llm-region, no-teen) read 1.33M of 2.08M tokens from cache, which is the whole law. A HireFlow audit at 10:35 with the same cache key read 1.33M as well, so the law was reused across repos. Why the call right after the warm-up missed is not known: it is one observation. It was not a cache that had not been written yet: a later same-request test read everything from cache 0 s after the first call returned (`2026-12-15/cag/README.md`).
- **Decoys.** `decoy_fp` counts findings on compliant decoy code per case: the auditor flagged 2 decoys across the 5 cases, RAG none.
- One run per case. The three auditor cases and one RAG case that failed in the first run were re-run once and merged; a case counts only if both sides finished it.
