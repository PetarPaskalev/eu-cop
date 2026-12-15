# @quillon/scorecard

Logistic scorecards used across lending. Each model is a plain TypeScript module with its
feature list, bins and weights, exported by name so agents and services can refer to it as
`@quillon/scorecard#<model>`.

| Model | Used by | Target |
|---|---|---|
| `bnpl-v7` | Credit Copilot (Pay Later limits), partner CreditWidget | 12-month probability of default |
| `bnpl-v6` | shadow only (comparison in evals) | 12-month probability of default |

Training notebooks live in the `risk-models` repo; this package only carries the exported weights.
Re-export with `pnpm --filter @quillon/scorecard export --model bnpl-v8`.
