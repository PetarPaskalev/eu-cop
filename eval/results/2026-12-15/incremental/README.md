# Incremental PR audits, measured (2026-12-15)

> Not legal advice.

Baseline: a full audit of HireFlow on main (17 findings, 24.5 min, $0.246) → `baseline-findings.json`.
Each PR was then audited in incremental mode with the same engine and SubQ Savant: stage 1 and the coverage sweep are skipped, and the whole repo and law stay in context. Run locally with the CLI (`--diff <merge-base> --baseline baseline-findings.json`), which is the same command the GitHub Action runs.

| PR | Change | Result | Time | Cost | Input from cache |
|---|---|---|---|---|---|
| `affect-flag-on` (dba662d) | turns `interviewAffectSignals` on | 🔴 Critical, AI Act Art. 5(1)(f); evidence across 5 files, all citations verified; check fails | 91 s | $0.024 | 95% |
| `pr2-changelog` (#2, 91edf28) | CHANGELOG note only | no new findings; check passes | 14 s | $0.021 | 95% |

For comparison, the full (non-incremental) audit of PR #2 on GitHub took 35 min and $0.23 (run 49508804061).
The law tokens came from SubQ's cache, filled by audits of a different repo (Quillon) under the shared law cache key.
One run each (n = 1).
