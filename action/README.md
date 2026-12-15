# EU Cop GitHub Action

EU Cop reads your **whole repository and the full text of EU and national law** (GDPR, AI Act, consumer law, national implementation acts in their original languages) in one SubQ Savant context. It then:

1. works out which law applies (countries, B2B/B2C, minors, AI Act role and risk class, GDPR role), with file:line evidence;
2. reports findings with a reasoning chain: code evidence → why it applies → legal provision → finding → fix.

On a pull request:
- it keeps **one sticky summary comment**, edited in place: "reading…" while it runs, then new and resolved findings, with earlier ones folded;
- it adds **inline comments only for new findings on changed lines** (at most 20, most severe first);
- it replies "Addressed in `<sha>`" on threads whose finding is gone;
- it reports an **`EU Cop` check run** as the merge gate;
- it uploads **SARIF** to code scanning and writes a **job summary**.

On push it runs a full audit, without PR comments.

> **Not legal advice.** EU Cop is an engineering aid; no findings does not mean compliant.

## Usage

```yaml
name: EU Cop
on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read
  pull-requests: write      # sticky comment, inline comments, reactions
  security-events: write    # SARIF upload
  checks: write             # the "EU Cop" check run (merge gate)

concurrency:
  group: eu-cop-${{ github.ref }}
  cancel-in-progress: true

jobs:
  audit:
    if: github.event_name != 'pull_request' || github.event.pull_request.head.repo.full_name == github.repository
    runs-on: ubuntu-latest
    timeout-minutes: 60
    steps:
      - uses: actions/checkout@v7
        with:
          fetch-depth: 0
      - uses: YOUR-ORG/eu-cop/action@v1
        with:
          subq-api-key: ${{ secrets.SUBQ_API_KEY }}
```

Add a repository secret `SUBQ_API_KEY` (Settings → Secrets and variables → Actions) with a key from console.subq.ai.

## Inputs

| Input | Default | Meaning |
|---|---|---|
| `subq-api-key` | — (required) | SubQ API key. |
| `mode` | `diff` on pull_request, else `full` | `diff`: the whole **base** repo is in context plus the PR's unified diff; findings focus on what the PR introduces. `full`: audit the checked-out tree. |
| `fail-on` | `high` | `critical`, `high`, `medium` or `never`. Sets the **EU Cop check run** conclusion, on every push. **Failure** if a finding whose evidence touches the PR's changed lines is at or above this level (a full audit judges every finding). **Neutral** for lower or draft-law-only findings. **Success** if none. Debt elsewhere in the repo never blocks a PR, and a re-push never turns a live violation green. SubQ, infra or budget errors are always **neutral** ("nothing was checked"), never failure. |
| `fail-job` | `false` | Also fail the workflow job when the gate fails. Prefer requiring the `EU Cop` check in branch protection, and start non-blocking. |
| `audit-url` | empty | Link to the full audit in the EU Cop web app. |
| `exclude` | empty | Newline-separated globs to leave out (generated, vendored, fixtures). Use them if the repo plus law exceeds the 3.5M-token budget; the error lists the largest directories. |
| `path` | `.` | Directory to audit. |
| `upload-sarif` | `true` | Upload to code scanning. This is free for public repos; private repos need GitHub Code Security. |
| `post-review` | `true` | Post the PR review. |
| `incremental` | `true` | Pushes save their full audit as a baseline; PRs reuse it (see below). Set `false` to run a full PR audit every time. |
| `pr-number`, `base-sha`, `head-sha` | empty | Only for fork PRs called from a `workflow_run` workflow (see [Forks](#forks)). Leave empty on `pull_request` and `push`. |

Outputs: `status` (`ok` or `error`), `conclusion`, `findings-count`, `sarif-path`.

## Incremental PRs

A full audit reads the whole repo, works out which laws apply (stage 1), lists findings (stage 2) and runs a coverage sweep. Repeating all of that on every PR is wasted work, so:

1. **A push to the default branch** runs the full audit and saves its `findings.json` (profile + findings) in the Actions cache, keyed by commit.
2. **A PR** restores the baseline for its base commit (or the latest one there is), skips stage 1 and the sweep, and asks Savant only for problems on the lines the PR adds or changes, or problems it makes worse. The whole repo and the law are still in context, so it can follow a change across files. Known findings are not repeated.
3. The PR comment says so: `Incremental: built on the full audit of abc1234 (N known findings)`.

Measured on HireFlow (1.5M tokens): a PR that turns on emotion analysis got a verified 🔴 Critical finding in **91 s for $0.024**. A changelog-only PR came back clean in 14 s. The full PR audit took 35 min and $0.23. See [eval/results/2026-12-15/incremental](../eval/results/2026-12-15/incremental/README.md).

There is no baseline until the first push to the default branch (or a manual `workflow_dispatch` there) finishes. Until then PRs fall back to a full PR audit. If the restored baseline comes from an older commit than the PR's base, changes made in between are not re-checked until the next push audit.

## Spend control on busy or public repos

Every run reads the whole repo plus about 1.4M tokens of law. To run only when it matters:

```yaml
on:
  pull_request:
    types: [opened, synchronize, labeled]
    paths: ["src/**", "app/**", "supabase/**", "locales/**", "!**/*.test.*"]
jobs:
  audit:
    # run only on PRs labelled "eu-cop" (or drop this line to run on every PR)
    if: contains(github.event.pull_request.labels.*.name, 'eu-cop')
```

## What it costs and how long it takes

The law corpus is about 1.4M tokens. A typical web repo adds 0.2–1.5M. Measured on 15 Dec 2026 over 20 full audits of two test apps (1.4M and 2.1M tokens in context):

- **Time:** a full audit took 12–40 minutes, about 24 typically. Stage 1 took 4–13 minutes, stage 2 took 4–20, and the coverage sweep took 6–13. Most of that is Savant reasoning, not reading: a RAG run that sends only 0.2M tokens took about as long. The job timeout in the examples is 60 minutes for that reason.
- **Cost:** about $0.20–$0.35 per full audit at list price ($0.10 per M input tokens, $0.01 per M cached, $0.50 per M output).
- **Cache:** every audit asks SubQ for the same cached law, whatever the repo, and stage 2 reuses stage 1's prefix (over 90% cached). The PR comment shows the share of input read from cache.
- **Incremental PRs** skip stage 1 and the sweep (see above): 14–91 s and about $0.02 in our measurements.

## Forks

Pull requests from forks get no secrets, so the usual workflow skips them. To audit them safely, copy the two ready-made workflows in [`examples/`](examples/) to `.github/workflows/`:

1. **[`fork-pr-trigger.yml`](examples/fork-pr-trigger.yml)** runs on `pull_request` in the fork's context with no permissions and no secrets. It only has to finish.
2. **[`fork-pr-audit.yml`](examples/fork-pr-audit.yml)** starts on `workflow_run`. It always runs the default branch's copy of the file, with your `SUBQ_API_KEY`. It:
   - looks the PR up through the GitHub API by the run's head commit, so nothing the fork produced is trusted (no artifacts);
   - checks out the fork's code as data with no stored credentials. EU Cop only reads files, and the job has no shell step;
   - runs the published action with `pr-number`, `base-sha` and `head-sha` (validated: a number and full SHAs), which gives the same sticky comment, inline comments and `EU Cop` check run as a normal PR;
   - by default audits only PRs a maintainer has labelled `eu-cop`, because forks can't add labels. Anyone can open a fork PR, and each audit spends your SubQ credit. Set `LABEL` to `""` in the file to audit every fork PR.

Never use `pull_request_target` with a checkout of the fork, and never point `uses:` at the fork's checkout (`./...`).

## Privacy

The repository's source files (minus secrets, lockfiles, binaries and your excludes) are sent to the SubQ API for analysis. `.env*` files (except `.env.example`), keys and certificates are never packed.
