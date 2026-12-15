import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parse } from "yaml";
import { REPO_ROOT } from "../src/env.ts";

const action = parse(readFileSync(resolve(REPO_ROOT, "action/action.yml"), "utf8"));
const demoWf = parse(readFileSync(resolve(REPO_ROOT, "demo/hireflow/.github/workflows/eu-cop.yml"), "utf8"));
const ciWf = parse(readFileSync(resolve(REPO_ROOT, ".github/workflows/engine-ci.yml"), "utf8"));

test("action: composite action with the documented inputs and outputs", () => {
  assert.equal(action.runs.using, "composite");
  assert.equal(action.inputs["subq-api-key"].required, true);
  for (const k of ["mode", "fail-on", "exclude", "path", "upload-sarif", "post-review"]) assert.ok(action.inputs[k], `input ${k}`);
  assert.equal(action.inputs["fail-on"].default, "high");
  assert.ok(action.outputs["findings-count"] && action.outputs["sarif-path"]);
  assert.match(action.description, /Not legal advice/);
});

test("action: uploads SARIF, posts a PR review, writes a job summary, and enforces fail-on last", () => {
  const steps = action.runs.steps as Array<{ uses?: string; run?: string; name?: string }>;
  assert.ok(steps.some((s) => s.uses?.startsWith("github/codeql-action/upload-sarif@")));
  assert.ok(steps.some((s) => s.uses?.startsWith("actions/github-script@")));
  assert.ok(steps.some((s) => s.run?.includes("GITHUB_STEP_SUMMARY")));
  assert.match(steps.at(-1)!.name ?? "", /fail the job/i);
});

test("action: inputs never reach a shell script by ${{ }} interpolation (script-injection safe)", () => {
  for (const s of action.runs.steps as Array<{ run?: string; with?: { script?: string } }>) {
    assert.ok(!/\$\{\{\s*(inputs|github\.event)\./.test(s.run ?? ""), `run step interpolates untrusted context:\n${s.run}`);
    assert.ok(!/\$\{\{\s*(inputs|github\.event)\./.test(s.with?.script ?? ""), "github-script interpolates untrusted context");
  }
});

test("demo workflow: PR trigger, least-privilege permissions, concurrency, timeout, same-repo PRs only", () => {
  assert.ok(demoWf.on.pull_request !== undefined);
  assert.deepEqual(demoWf.permissions, { contents: "read", "pull-requests": "write", "security-events": "write", checks: "write" });
  assert.ok(demoWf.concurrency);
  const job = demoWf.jobs.audit;
  assert.ok(job["timeout-minutes"] <= 30);
  assert.match(job.if, /head\.repo\.full_name == github\.repository/);
  assert.ok(job.steps.some((s: { with?: Record<string, string> }) => s.with?.["subq-api-key"] === "${{ secrets.SUBQ_API_KEY }}"));
});

test("engine CI: runs the engine test suite on Node 26", () => {
  const steps = JSON.stringify(ciWf.jobs);
  assert.match(steps, /node-version.*26/);
  assert.match(steps, /npm test/);
});

test("action: CodeRabbit-style flow — sticky comment at start and end, dedupe against posted fingerprints, cached deps, neutral on infra errors", () => {
  const steps = action.runs.steps as Array<{ uses?: string; run?: string; name?: string; if?: string; with?: Record<string, string>; id?: string }>;
  const text = JSON.stringify(steps);
  assert.match(text, /eu-cop:summary/, "sticky comment marker");
  assert.ok(steps.filter((s) => s.uses?.startsWith("actions/github-script@") && /eu-cop:summary/.test(s.with?.script ?? "")).length >= 2, "start + final sticky updates");
  assert.match(text, /eu-cop:fp=/, "existing fingerprints are collected for dedupe");
  assert.ok(steps.some((s) => s.uses?.startsWith("actions/cache@")), "engine deps cached");
  assert.ok(steps.some((s) => (s.if ?? "").includes("cache-hit")), "npm ci only on cache miss");
  const enforce = steps.at(-1)!;
  assert.match(enforce.if ?? "", /status == 'ok'/, "fail-on only judges real results, never infra errors");
});

test("action v2: EU Cop check run is the gate, reactions, previous state from the sticky comment, Addressed-in replies", () => {
  const steps = action.runs.steps as Array<{ uses?: string; run?: string; name?: string; if?: string; with?: Record<string, string> }>;
  const scripts = steps.map((s) => s.with?.script ?? "").join("\n");
  assert.match(scripts, /checks\.create\(/, "check run created");
  assert.match(scripts, /name: "EU Cop"/);
  assert.match(scripts, /checks\.update\(/, "check run completed");
  assert.match(scripts, /conclusion: "neutral"/, "neutral on infra errors");
  assert.match(scripts, /reactions\.createForIssue\(/);
  assert.match(scripts, /content: "eyes"/);
  assert.match(scripts, /content: "\+1"/);
  assert.match(scripts, /eu-cop:state/, "previous state read from the sticky comment");
  assert.match(scripts, /createReplyForReviewComment\(/, "Addressed in <sha> replies");
  assert.ok(action.inputs["fail-job"], "optional legacy job failure");
  assert.match(steps.at(-1)!.if ?? "", /fail-job == 'true'/);
  assert.equal(demoWf.permissions.checks, "write");
});

test("dogfood: EU Cop audits its own repo with the local action, excluding corpus, answer keys and fixtures", () => {
  const wf = parse(readFileSync(resolve(REPO_ROOT, ".github/workflows/eu-cop.yml"), "utf8"));
  const step = wf.jobs.audit.steps.find((s: { uses?: string }) => s.uses === "./action");
  assert.ok(step, "uses ./action");
  for (const g of ["corpus/**", "eval/**", "demo/**", "engine/test/**", "docs/superpowers/**"]) assert.match(step.with.exclude, new RegExp(g.replace(/\*/g, "\\*")));
  assert.equal(wf.permissions.checks, "write");
  assert.match(wf.jobs.audit.if, /head\.repo\.full_name == github\.repository/);
});

test("action: run steps behave as GitHub runs them (bash -e): no API key → neutral status, never a red step", async () => {
  const { spawnSync } = await import("node:child_process");
  const { mkdtempSync, writeFileSync, readFileSync: rf } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const steps = action.runs.steps as Array<{ id?: string; run?: string; env?: Record<string, string> }>;
  const tmp = mkdtempSync(join(tmpdir(), "eucop-action-"));
  const out = join(tmp, "out.txt");
  const summary = join(tmp, "summary.md");
  writeFileSync(out, "");
  writeFileSync(summary, "");
  const env = {
    ...process.env, SUBQ_API_KEY: "", DB_PATH: join(tmp, "db.sqlite"), RUNNER_TEMP: tmp, GITHUB_OUTPUT: out, GITHUB_STEP_SUMMARY: summary,
    ENGINE_DIR: resolve(REPO_ROOT, "engine"), EUCOP_PATH: resolve(REPO_ROOT, "engine/test/fixtures/mini-repo"), EUCOP_EXCLUDE: "", EUCOP_MODE: "full",
    EVENT_NAME: "push", BASE_SHA: "", HEAD_SHA: "", GITHUB_SHA: "abc1234", FAIL_ON: "high",
  };
  for (const id of ["size", "audit"]) {
    const step = steps.find((s) => s.id === id)!;
    const r = spawnSync("bash", ["--noprofile", "--norc", "-e", "-o", "pipefail", "-c", step.run!], { env, encoding: "utf8", timeout: 60_000 });
    assert.equal(r.status, 0, `step ${id} must not fail the job:\n${r.stdout}\n${r.stderr}`);
  }
  const outputs = rf(out, "utf8");
  assert.match(outputs, /status=error/);
  assert.match(outputs, /error-message=.*SUBQ_API_KEY/);
  assert.match(rf(summary, "utf8"), /could not complete/);
});

test("hireflow workflow: audits only demo/hireflow on PRs that touch it, with the local action", () => {
  const wf = parse(readFileSync(resolve(REPO_ROOT, ".github/workflows/hireflow.yml"), "utf8"));
  assert.deepEqual(wf.on.pull_request.paths, ["demo/hireflow/**"]);
  const step = wf.jobs.audit.steps.find((s: { uses?: string }) => s.uses === "./action");
  assert.equal(step.with.path, "demo/hireflow");
  assert.equal(wf.permissions.checks, "write");
  assert.match(wf.jobs.audit.if, /head\.repo\.full_name == github\.repository/);
  const dogfood = parse(readFileSync(resolve(REPO_ROOT, ".github/workflows/eu-cop.yml"), "utf8"));
  assert.ok(!dogfood.on.pull_request.paths.some((p: string) => p.startsWith("demo/")), "the dogfood check does not also fire on HireFlow PRs");
});

test("action: SARIF is uploaded on pushes by default, not on PRs (avoids duplicate code-scanning threads)", () => {
  assert.equal(action.inputs["upload-sarif"].default, "auto");
  const step = (action.runs.steps as Array<{ uses?: string; if?: string }>).find((s) => s.uses?.startsWith("github/codeql-action/upload-sarif@"))!;
  assert.match(step.if!, /upload-sarif == 'auto' && github\.event_name != 'pull_request'/);
  assert.match(step.if!, /upload-sarif == 'true'/);
});

test("action: incremental CI — pushes save a baseline audit, PRs restore it and pass --baseline", () => {
  const a = parse(readFileSync(resolve(REPO_ROOT, "action/action.yml"), "utf8"));
  assert.equal(a.inputs.incremental.default, "true");
  const steps = a.runs.steps as Array<{ id?: string; uses?: string; if?: string; with?: Record<string, string>; run?: string }>;
  const restore = steps.find((s) => s.uses?.startsWith("actions/cache/restore@"))!;
  assert.match(restore.if!, /pull_request/);
  assert.match(restore.with!.key, /eu-cop-baseline-.*github\.event\.pull_request\.base\.sha/);
  assert.match(restore.with!["restore-keys"], /eu-cop-baseline-/);
  const save = steps.find((s) => s.uses?.startsWith("actions/cache/save@"))!;
  assert.match(save.if!, /github\.event_name != 'pull_request'/);
  assert.match(save.with!.key, /github\.sha/);
  const audit = steps.find((s) => s.id === "audit")!;
  assert.match(audit.run!, /--baseline/);
  const hf = parse(readFileSync(resolve(REPO_ROOT, ".github/workflows/hireflow.yml"), "utf8"));
  assert.deepEqual(hf.on.push.paths, ["demo/hireflow/**"], "main-branch pushes create HireFlow's baseline");
});
