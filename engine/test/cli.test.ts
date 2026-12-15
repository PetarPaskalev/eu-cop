import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { ENGINE_ROOT } from "../src/env.ts";

const CLI = resolve(ENGINE_ROOT, "src/cli.ts");
const MINI = resolve(ENGINE_ROOT, "test/fixtures/mini-repo");

function cli(args: string[], env: Record<string, string> = {}) {
  const r = spawnSync(process.execPath, [CLI, ...args], {
    encoding: "utf8",
    env: { ...process.env, SUBQ_API_KEY: "", DB_PATH: ":memory:", ...env },
    timeout: 60_000,
  });
  return { code: r.status, out: r.stdout + r.stderr };
}

test("cli: audit --dry-run prints pack stats and the cache key without calling SubQ", () => {
  const r = cli(["audit", MINI, "--dry-run"]);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /files: 2/);
  assert.match(r.out, /est_tokens: \d+/);
  assert.match(r.out, /cache_key: [0-9a-f]{32}/);
});

test("cli: a prompt over budget exits 2 with the BudgetError message", () => {
  const r = cli(["audit", MINI, "--dry-run"], { EUCOP_PROMPT_BUDGET: "1000" });
  assert.equal(r.code, 2, r.out);
  assert.match(r.out, /--exclude/);
});

test("cli: audit with a fake gateway writes the requested formats and exits 1 on a high finding", () => {
  const out = mkdtempSync(join(tmpdir(), "eucop-cli-"));
  const r = cli(["audit", MINI, "--out", out, "--format", "json,sarif,md,review,vault,canvas"], {
    EUCOP_FAKE_GATEWAY: resolve(ENGINE_ROOT, "test/fixtures/fake-audit.json"),
  });
  assert.equal(r.code, 1, r.out);
  for (const f of ["findings.json", "results.sarif", "summary.md", "review.json", "vault.zip", "audit.canvas"]) {
    assert.ok(existsSync(join(out, f)), `${f} written`);
  }
  const json = JSON.parse(readFileSync(join(out, "findings.json"), "utf8"));
  assert.equal(json.findings[0].citation_check.quotes_ok, true);
  assert.match(readFileSync(join(out, "summary.md"), "utf8"), /Not legal advice/);
});

test("cli: --fail-on never exits 0 even with high findings", () => {
  const out = mkdtempSync(join(tmpdir(), "eucop-cli-"));
  const r = cli(["audit", MINI, "--out", out, "--format", "json", "--fail-on", "never"], {
    EUCOP_FAKE_GATEWAY: resolve(ENGINE_ROOT, "test/fixtures/fake-audit.json"),
  });
  assert.equal(r.code, 0, r.out);
});

test("cli: an unknown command prints usage and exits 2", () => {
  const r = cli(["frobnicate"]);
  assert.equal(r.code, 2);
  assert.match(r.out, /Usage: eu-cop/);
});

test("cli: a real audit without an API key fails with a clear message, exit 2", () => {
  const r = cli(["audit", MINI]);
  assert.equal(r.code, 2);
  assert.match(r.out, /SUBQ_API_KEY/);
});

test("cli: eval run over a fixture dataset with the fake gateway, then eval report", () => {
  const db = join(mkdtempSync(join(tmpdir(), "eucop-evalcli-")), "e.db");
  const env = { EUCOP_FAKE_GATEWAY: resolve(ENGINE_ROOT, "test/fixtures/fake-audit.json"), DB_PATH: db };
  const r = cli(["eval", "run", "--dataset-file", resolve(ENGINE_ROOT, "test/fixtures/datasets/mini.json"), "--target", "auditor", "--judge", "none"], env);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /f1\s+1\.000/);
  const id = /experiment ([0-9a-f-]{36})/.exec(r.out)![1];
  const rep = cli(["eval", "report", id], env);
  assert.equal(rep.code, 0, rep.out);
  assert.match(rep.out, /profile\.overall/);
});

test("cli: --diff on a git repo packs the base, reviews only changed files", () => {
  const repo = mkdtempSync(join(tmpdir(), "eucop-git-"));
  const g = (...a: string[]) => spawnSync("git", ["-C", repo, ...a], { encoding: "utf8" });
  g("init", "-q", "-b", "main");
  g("config", "user.email", "t@example.com");
  g("config", "user.name", "t");
  spawnSync("cp", ["-R", `${MINI}/.`, repo]);
  g("add", "-A");
  g("commit", "-q", "-m", "base");
  const base = g("rev-parse", "HEAD").stdout.trim();
  writeFileSync(join(repo, "app/signup/page.tsx"), readFileSync(join(repo, "app/signup/page.tsx"), "utf8").replace("const minAge = 13;", "const minAge = 13; // PR touched this line"));
  const out = mkdtempSync(join(tmpdir(), "eucop-diffout-"));
  const r = cli(["audit", repo, "--diff", base, "--out", out, "--format", "json,sarif,review", "--fail-on", "never", "--commit", "abcdef1234567"], { EUCOP_FAKE_GATEWAY: resolve(ENGINE_ROOT, "test/fixtures/fake-audit.json") });
  assert.equal(r.code, 0, r.out);
  const review = JSON.parse(readFileSync(join(out, "review.json"), "utf8")) as { comments: Array<{ path: string; line: number }>; check: { conclusion: string }; body: string };
  assert.deepEqual(review.comments.map((c) => [c.path, c.line]), [["app/signup/page.tsx", 2]]);
  assert.equal(review.check.conclusion, "failure", "a new high finding fails the gate");
  assert.match(review.body, /commit [0-9a-f]{7}/);
  assert.match(review.body, /ЗЗЛД чл\. 25в|ZZLD чл\. 25в|bg-zzld чл\. 25в/);
  assert.ok(existsSync(join(out, "results.sarif")));
});

test("cli: --diff on a SUBFOLDER of a git repo — changed lines match, comments and SARIF use repo-root paths", () => {
  const repo = mkdtempSync(join(tmpdir(), "eucop-mono-"));
  const g = (...a: string[]) => spawnSync("git", ["-C", repo, ...a], { encoding: "utf8" });
  g("init", "-q", "-b", "main");
  g("config", "user.email", "t@example.com");
  g("config", "user.name", "t");
  spawnSync("mkdir", ["-p", join(repo, "demo/app")]);
  spawnSync("cp", ["-R", `${MINI}/.`, join(repo, "demo/app")]);
  writeFileSync(join(repo, "README.md"), "monorepo\n");
  g("add", "-A");
  g("commit", "-q", "-m", "base");
  const base = g("rev-parse", "HEAD").stdout.trim();
  const page = join(repo, "demo/app/app/signup/page.tsx");
  writeFileSync(page, readFileSync(page, "utf8").replace("const minAge = 13;", "const minAge = 13; // PR touched this line"));
  const out = mkdtempSync(join(tmpdir(), "eucop-monoout-"));
  const r = cli(["audit", join(repo, "demo/app"), "--diff", base, "--out", out, "--format", "json,sarif,review", "--fail-on", "never"],
    { EUCOP_FAKE_GATEWAY: resolve(ENGINE_ROOT, "test/fixtures/fake-audit.json") });
  assert.equal(r.code, 0, r.out);
  const review = JSON.parse(readFileSync(join(out, "review.json"), "utf8")) as { comments: Array<{ path: string; line: number }>; check: { conclusion: string } };
  assert.deepEqual(review.comments.map((c) => [c.path, c.line]), [["demo/app/app/signup/page.tsx", 2]], "repo-root path on the changed line");
  assert.equal(review.check.conclusion, "failure", "the changed-lines gate matched");
  const sarif = JSON.parse(readFileSync(join(out, "results.sarif"), "utf8"));
  assert.equal(sarif.runs[0].results[0].locations[0].physicalLocation.artifactLocation.uri, "demo/app/app/signup/page.tsx");
  const findings = JSON.parse(readFileSync(join(out, "findings.json"), "utf8"));
  assert.equal(findings.findings[0].chain.evidence[0].file, "app/signup/page.tsx", "findings stay path-relative for the app");
  assert.ok(findings.meta.context.code > 0, "the whole BASE repo is in context in PR mode (not just the diff)");
});

test("cli: incremental PR — a full run's findings.json is the baseline; --baseline reuses it and says so", () => {
  const repo = mkdtempSync(join(tmpdir(), "eucop-inc-"));
  const g = (...a: string[]) => spawnSync("git", ["-C", repo, ...a], { encoding: "utf8" });
  g("init", "-q", "-b", "main"); g("config", "user.email", "t@example.com"); g("config", "user.name", "t");
  spawnSync("cp", ["-R", `${MINI}/.`, repo]);
  g("add", "-A"); g("commit", "-q", "-m", "base");
  const base = g("rev-parse", "HEAD").stdout.trim();
  const env = { EUCOP_FAKE_GATEWAY: resolve(ENGINE_ROOT, "test/fixtures/fake-audit.json") };
  const full = mkdtempSync(join(tmpdir(), "eucop-full-"));
  assert.equal(cli(["audit", repo, "--out", full, "--format", "json", "--fail-on", "never", "--commit", base], env).code, 0);
  const baseline = JSON.parse(readFileSync(join(full, "findings.json"), "utf8"));
  assert.equal(baseline.meta.commit, base, "the baseline records its commit");
  const page = join(repo, "app/signup/page.tsx");
  writeFileSync(page, readFileSync(page, "utf8").replace("const minAge = 13;", "const minAge = 13; // PR"));
  const out = mkdtempSync(join(tmpdir(), "eucop-incout-"));
  const r = cli(["audit", repo, "--diff", base, "--baseline", join(full, "findings.json"), "--out", out, "--format", "json,review", "--fail-on", "never"], env);
  assert.equal(r.code, 0, r.out);
  const review = JSON.parse(readFileSync(join(out, "review.json"), "utf8")) as { body: string };
  assert.match(review.body, new RegExp(`Incremental: built on the full audit of \`${base.slice(0, 7)}\` \\(1 known finding\\)`));
  const json = JSON.parse(readFileSync(join(out, "findings.json"), "utf8"));
  assert.equal(json.meta.baseline.commit, base);
});
