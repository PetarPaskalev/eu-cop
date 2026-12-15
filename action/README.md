# EU Cop GitHub Action

EU Cop reads your **whole repository and the full text of EU and national law** (GDPR, AI Act, consumer law, national implementation acts in their original languages) in one SubQ Savant context. It then:

1. works out which law applies (countries, B2B/B2C, minors, AI Act role and risk class, GDPR role), with file:line evidence;
2. reports findings with a reasoning chain: code evidence → why it applies → legal provision → finding → fix.

On a pull request it posts **one review** with comments on new findings in changed files, uploads **SARIF** to code scanning, and writes a **job summary**.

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
  pull-requests: write      # PR review
  security-events: write    # SARIF upload

concurrency:
  group: eu-cop-${{ github.ref }}
  cancel-in-progress: true

jobs:
  audit:
    if: github.event_name != 'pull_request' || github.event.pull_request.head.repo.full_name == github.repository
    runs-on: ubuntu-latest
    timeout-minutes: 30
    steps:
      - uses: actions/checkout@v4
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
| `fail-on` | `high` | `critical`, `high` or `never`. The job fails after the review and SARIF are posted. |
| `exclude` | empty | Newline-separated globs to leave out (generated, vendored, fixtures). Use them if the repo plus law exceeds the 3.5M-token budget; the error lists the largest directories. |
| `path` | `.` | Directory to audit. |
| `upload-sarif` | `true` | Upload to code scanning. This is free for public repos; private repos need GitHub Code Security. |
| `post-review` | `true` | Post the PR review. |

Outputs: `findings-count`, `sarif-path`.

## What it costs and how long it takes

The law corpus is about 1.4M tokens. A typical web repo adds 0.2–1.5M. SubQ caches the prefix (law, then repo), so stage 2 and re-runs on the same commit are mostly cached:

- A cold run takes about 4–8 minutes and costs about $0.15–$0.30 at list price ($0.10 per M input tokens, $0.01 per M cached, $0.50 per M output).

## Forks

Pull requests from forks get no secrets. To audit them safely, split the workflow:

1. A `pull_request` workflow without secrets uploads the PR number and diff as an artifact.
2. A `workflow_run` workflow (it has secrets and runs the base branch's workflow file) downloads the artifact, runs `eu-cop audit --diff`, and posts the review.

Never check out and execute fork code in the `workflow_run` job. EU Cop only reads files and does not run them.

## Privacy

The repository's source files (minus secrets, lockfiles, binaries and your excludes) are sent to the SubQ API for analysis. `.env*` files (except `.env.example`), keys and certificates are never packed.
