# Match Score (ranker v3)

The Match Score is a number from 0 to 100 that estimates how well an application fits a job. It is the default sort order in the employer's candidate list and the input to auto-screening rules.

## Inputs

1. The CV, parsed into structured data by Lexiq (`lib/ai/cv-parser.ts`).
2. The job's requirements: required skills, minimum years of experience, required languages.

## Features and weights

| Feature | Weight | Notes |
|---|---|---|
| skills | 0.40 | share of required skills found in the CV |
| experience | 0.22 | years of experience / required years, capped at 1 |
| languages | 0.10 | share of required languages |
| stability | 0.12 | penalises gaps of 1+ year between jobs and stints under 1 year |
| education | 0.08 | 1 if any education is listed, else 0.4 |
| recency | 0.08 | years since most recent graduation: ≤10 → 1, ≤20 → 0.6, else 0.3 (HF-1290) |

Weights were fitted on HR-Bench 2024 plus 40k synthetic CVs (logistic regression on "advanced to interview").

## Auto-screening

If a job has auto-screening on (default) and the score is below the threshold (default 45), the application is rejected and the candidate gets the rejection email immediately. Auto-rejected applications appear in a separate tab in the candidate list.

## Known limitations

- Parsing errors on scanned PDFs lower the score (no skills found).
- The stability feature penalises career breaks regardless of reason.
- No per-market calibration yet (NL and BG share one model).

## Evaluation

Offline: AUC 0.81 on the held-out HR-Bench split. No online evaluation against recruiter decisions yet.
