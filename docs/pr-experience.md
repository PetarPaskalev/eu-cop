# EU Cop on a pull request

How EU Cop should look and behave on GitHub PRs, modelled on CodeRabbit and Datadog (research: 2026-12-15, sources at the end). Implemented in `action/action.yml` and `engine/src/emit/review.ts`.

## Principles

1. **One summary comment, edited in place.** Never a new review per push. Find it by a hidden marker and update it.
2. **Only what this PR changes.** Inline comments only for findings on changed lines, each posted once. Known findings stay in their threads; fixed ones get "Addressed in `<sha>`".
3. **The merge gate is a check run, not the comment.** Serious findings on the changed lines fail the check, lower ones are neutral, and infra errors never block a merge.
4. **Show it's working.** A full audit takes 12–40 minutes; an incremental PR audit measured 14–91 seconds. Say so at once, then replace the placeholder with the result.
5. **No filler.** No poems, fortunes or tips. Every line is a finding, a number or an action.
6. **Lead with SubQ.** The summary's first line says how much was read in one request. That's the product and the competition story.

## 1. Summary comment (sticky)

The mockups below use example values, drawn from the HireFlow demo audit.

Marker: `<!-- eu-cop:summary -->`. Created when the run starts, edited when it ends and on every later push.

While running:

```markdown
<!-- eu-cop:summary -->
### EU Cop is reading this PR
SubQ Savant is reading ≈1.50M tokens in one request: ~0.07M of code (the whole repo at the base commit, plus this diff) and 1.43M of law (47 acts, EU + NL, DE, BE, BG, FR). This takes a few minutes.
```

Done, with findings:

```markdown
<!-- eu-cop:summary -->
### EU Cop: 2 new findings, 1 resolved
Read **1.50M tokens** (0.07M code + 1.43M law) in one SubQ Savant request · $0.04 · 5 min · commit a1b2c3d

| | Finding | Law | Where |
|---|---|---|---|
| 🔴 Critical | Public profile endpoint exposes the Bulgarian EGN | GDPR Art. 25(2) | `lib/candidates/serialize.ts:3` |
| 🟠 Medium | Mila chatbot is not disclosed as an AI system | AI Act Art. 50(1) | `components/AssistantWidget.tsx:42` |
| ✅ Resolved | Age gate below the Dutch age of consent | UAVG Art. 5(1) | `lib/age.ts:5` |

<details><summary>Which laws apply to this repo (unchanged)</summary>

Countries NL 0.96, BG 0.90 · Customers: both · AI features: Match Score ranking (high-risk), Mila assistant (transparency) · GDPR: controller for candidate data
</details>

<details><summary>11 earlier findings, unchanged</summary>
...
</details>

Not legal advice. EU Cop is an engineering aid; no findings does not mean compliant. [Open the full audit](https://…) · [How EU Cop works](https://…)
<sub>Updated automatically on every push.</sub>
```

Clean:

```markdown
### EU Cop: no new findings
Read 1.50M tokens (0.07M code + 1.43M law) in one SubQ Savant request · commit a1b2c3d
11 earlier findings unchanged. Not legal advice; no findings does not mean compliant.
```

The token counts in these mockups are the engine's estimates, the numbers the comment shows; SubQ itself counts the law at 1.33M tokens. Cost and time are illustrative: a measured full PR audit took 35 min and $0.23, an incremental one 91 s and $0.024.

## 2. Inline comment (one per new finding on a changed line)

```markdown
🔴 **Critical** · GDPR Art. 25(2) · NL, BG

**Public profile endpoint exposes the Bulgarian EGN**

`toPublicProfile` strips phone, postcode and birth year but not `egn`, so the unauthenticated `/api/public/profile/[handle]` route returns it to anyone.

> … such measures shall ensure that by default personal data are not made accessible without the individual's intervention to an indefinite number of natural persons.
> GDPR Art. 25(2), [EUR-Lex](https://eur-lex.europa.eu/eli/reg/2016/679/oj)

Applies because: Bulgarian applicants give their EGN (`prisma/schema.prisma:133`), and the profile route is public (`app/api/public/profile/[handle]/route.ts:5`).

```suggestion
type Hidden = "userId" | "talentPoolConsent" | "consentBasis" | "consentAt" | "phone" | "postcode" | "birthYear" | "egn";
```

<details><summary>Prompt for an AI agent</summary>
In lib/candidates/serialize.ts around line 3, add "egn" to the stripped fields, or better, replace the blacklist with an allowlist of public fields …
</details>

Quote and lines verified against the law text and the code. [View in EU Cop](https://…) · Reply `@eu-cop false positive` to dismiss
```

- Severity scale, fixed: 🔴 Critical, 🔴 High, 🟠 Medium, 🟡 Low. Draft-law findings get an extra 🟨 **Draft law** label and never fail the check.
- Cap: 20 inline comments, highest severity first. The rest go in the summary table.
- Lines outside the diff go in the summary only, never as fake inline comments.

## 3. Check run: the merge gate

- Name: `EU Cop`. In progress while it runs, with the same one-line summary as the comment.
- It judges the findings whose evidence touches the PR's changed lines, again on every push. Re-pushing doesn't turn a live violation green, and existing findings elsewhere in the repo never block the PR; they are listed in the summary.
- Conclusion:
  - **failure** when a finding on the changed lines is at or above `fail-on` (default `high`);
  - **neutral** for lower findings and for draft-law findings;
  - **success** when no finding touches the changed lines;
  - **neutral** with "SubQ didn't answer; nothing was checked" on any infra error. Never failure.
- "New since the last push" only decides which inline comments get posted, so nothing is commented twice. It doesn't affect the gate.
- It blocks only if branch protection requires it. The README says to start non-blocking.

## 4. Reactions

👀 on the PR description while running, then 👍 when there are no new findings. Cheap and quiet, as Datadog does it.

## 5. Commands and config (later)

- `@eu-cop review` re-runs; `@eu-cop false positive` dismisses a finding with a note, which is stored as a human annotation for the eval; `@eu-cop pause` and `@eu-cop resume`.
- `.eucop.yaml`: `fail_on`, `exclude`, `countries` (override the profile), `paths` to watch, `label` (run only with a label, for cost control on public repos).

## Don't

- Post "0 findings" reviews on every push (CodeRabbit did this four times on one PR).
- Re-post known findings as duplicates.
- Fail a PR because SubQ was slow.

## Sources

- CodeRabbit summaries, walkthroughs, status check, pre-merge checks: docs.coderabbit.ai/pr-reviews/{summaries, walkthroughs, status-check, pre-merge-checks}. Example PRs: wailsapp/wails#4472, NVIDIA/cudf#26106, MesilimLLC/Trackdub#771.
- Datadog PR comments and gates: docs.datadoghq.com/source_code/pr-comments, …/security/code_security/dev_tool_int/pull_request_comments, …/pr_gates/setup. Example: GroepOnline/opencodex#472.
- The noise to avoid: softhsm/SoftHSMv2#805.
