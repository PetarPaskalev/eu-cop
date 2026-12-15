# CAG test: one identical request, cold vs cached (2026-12-15)

> Not legal advice. EU Cop is an engineering aid; no findings does not mean compliant.

One request (system prompt + the whole law + the whole quillon repo + a one-line task, effort low), sent 6 times to SubQ Savant (`subq-savant-1.4`).
A nonce at the start of the system prompt (`3e01b764`) made the content new to SubQ, so call 1 is cold. Calls 2–4 are byte-identical to it.
Tokens and cost are SubQ's own usage numbers; cost uses $0.10/M uncached, $0.01/M cached and $0.50/M output. Trace: `cag test` in the eval DB.

| # | call | in | from cache | time | first token | cost | same call uncached |
|---|---|---|---|---|---|---|---|
| 1 | quillon, cold (new content) | 2.08M | 0.00M (0%) | 56.4 s | 56.3 s | $0.208 | $0.208 |
| 2 | quillon, identical, 0 s after the previous call returned | 2.08M | 2.08M (100%) | 12.5 s | 12.2 s | $0.021 | $0.208 |
| 3 | quillon, identical, 10 s after the previous call returned | 2.08M | 2.08M (100%) | 11.3 s | 11.3 s | $0.021 | $0.208 |
| 4 | quillon, identical, 60 s after the previous call returned | 2.08M | 2.08M (100%) | 14.9 s | 14.9 s | $0.021 | $0.208 |
| 5 | hireflow on the same key: same system + law, different repo | 1.39M | 1.33M (95%) | 12.2 s | 12.2 s | $0.020 | $0.139 |
| 6 | quillon, identical content, different cache key | 2.08M | 0.00M (0%) | 48.7 s | 48.6 s | $0.208 | $0.208 |

## What it shows

- **Same request, cached:** 100% of the 2.08M tokens came from cache on call 2; it cost $0.021 against $0.208 cold (10× less) and took 12.5 s against 56.4 s.
- **How soon:** cached share by wait after the previous call: 0 s → 100%, 10 s → 100%, 60 s → 100%.
- **Across repos (hireflow, same key):** 1.33M of 1.39M from cache.
- **Different cache key, same content:** 0.00M of 2.08M from cache.

One run: each line is a single observation.

## Reading

- **Cache is a 10× price cut and a ~4.5× faster read.** The identical 2.08M-token request cost $0.021 instead of $0.208 and gave its first token after 12 s instead of 56 s.
- **It is usable at once.** A repeat sent 0 s after the first call returned read everything from cache. So the Quillon re-run's warm-up miss (`../../2026-12-15-quillon-summary.md`, Notes) was not a cache that had not been written yet. Its cause is still unknown.
- **The cache key decides.** The same content under a different `prompt_cache_key` read nothing. That is why EU Cop gives every repo the same key, based only on the law and the prompt version (`lawCacheKey`). With it, the HireFlow request read the 1.33M tokens of law that the Quillon request had cached (call 5). Before that change the key included the repo, and the law came from cache for about half of new repos.
- **What it saves in a real audit.** Calls after the first in one audit were already cached under one key. The shared key adds the first call: about $0.12 (1.33M × $0.09/M) and part of the ~44 s cold read. Stage 1 still takes minutes, because Savant reasons.
