#!/usr/bin/env node
// eu-cop CLI: audit a repo (full or PR-diff mode), serve the API, run evals. Not legal advice.
import { parseArgs } from "node:util";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, basename } from "node:path";
import { loadEnv } from "./env.ts";
import { openDb } from "./store/db.ts";
import { createAudit, updateAudit } from "./store/audits.ts";
import { loadCorpus } from "./corpus/load.ts";
import { packRepo, filterPatch, type Pack } from "./pack/pack.ts";
import { buildPrefix, BudgetError } from "./prompt/build.ts";
import { loadPrompts } from "./audit/prompts.ts";
import { runAudit } from "./audit/pipeline.ts";
import { createGateway, type Gateway } from "./subq/gateway.ts";
import { createFakeGateway } from "./subq/fake.ts";
import { toSarif } from "./emit/sarif.ts";
import { toMarkdown } from "./emit/markdown.ts";
import { toReview, changedLinesFromPatch, type ReviewState } from "./emit/review.ts";
import { toVault } from "./emit/vault.ts";
import { toCanvas } from "./emit/canvas.ts";
import type { AuditOutput } from "./emit/types.ts";
import { DISCLAIMER, type Finding, type ApplicabilityProfile } from "./contract.ts";

const USAGE = `Usage: eu-cop <command> [options]

  audit <path>   Audit a repository against EU + national law with SubQ Savant
      --out <dir>            output directory (default: ./eu-cop-out)
      --format <list>        json,sarif,md,review,vault,canvas (default: json,sarif,md)
      --diff <base-ref>      PR mode: base branch/commit; whole base repo in context + the diff
      --exclude <glob>       exclude paths (repeatable)
      --previous <file>      JSON array of fingerprints already reported (review format)
      --baseline <file>      PR mode: findings.json of a full audit of the base branch (skip stage 1 + sweep)
      --fail-on <level>      critical | high | never (default: high)
      --dry-run              pack and estimate only; no SubQ call
  serve          Start the HTTP API on :8787
  eval run --dataset <id> --target auditor|rag [--judge]
  eval report <experiment_id>

${DISCLAIMER}`;

class UsageError extends Error {}

function git(cwd: string, args: string[], input?: Buffer): Buffer {
  const r = spawnSync("git", ["-C", cwd, ...args], { maxBuffer: 512 * 1024 * 1024, input });
  if (r.status !== 0) throw new UsageError(`git ${args.join(" ")} failed: ${r.stderr?.toString().trim()}`);
  return r.stdout;
}

/** Path of `repo` inside its git work tree ("demo/hireflow/"), or "" at the root or outside git. */
function gitPrefix(repo: string): string {
  const r = spawnSync("git", ["-C", repo, "rev-parse", "--show-prefix"], { encoding: "utf8" });
  return r.status === 0 ? r.stdout.trim() : "";
}

/** Snapshot of the base ref (only the audited subfolder), the patch from base to the working tree, and the changed
 * files — all with paths relative to the audited folder (git prints repo-root paths unless told otherwise). */
function diffContext(repo: string, baseRef: string): { base: string; patch: string; changed: string[] } {
  const dir = mkdtempSync(join(tmpdir(), "eucop-base-"));
  // Run from the repo root: inside a subfolder git would resolve `<ref>:<prefix>` relative to that subfolder (empty).
  const top = git(repo, ["rev-parse", "--show-toplevel"]).toString().trim();
  const prefix = gitPrefix(repo).replace(/\/$/, "");
  const tar = git(top, ["archive", "--format=tar", prefix ? `${baseRef}:${prefix}` : baseRef]);
  const t = spawnSync("tar", ["-x", "-C", dir], { input: tar });
  if (t.status !== 0) throw new UsageError(`could not extract ${baseRef}`);
  const patch = git(repo, ["diff", "--no-color", "--no-ext-diff", "--relative", "--src-prefix=a/", "--dst-prefix=b/", baseRef]).toString();
  const changed = git(repo, ["diff", "--name-only", "--relative", baseRef]).toString().split("\n").filter(Boolean);
  return { base: dir, patch, changed };
}

function gatewayFor(db: ReturnType<typeof openDb>): Gateway {
  if (process.env.EUCOP_FAKE_GATEWAY) return createFakeGateway(process.env.EUCOP_FAKE_GATEWAY);
  const env = loadEnv();
  if (!env.SUBQ_API_KEY) throw new UsageError("SUBQ_API_KEY is not set (put it in .env.local or the environment).");
  return createGateway({ apiKey: env.SUBQ_API_KEY, baseURL: env.SUBQ_BASE_URL, db });
}

const RANK = { critical: 3, high: 2, medium: 1, low: 0 } as const;

async function audit(argv: string[]): Promise<number> {
  const { values, positionals } = parseArgs({
    args: argv, allowPositionals: true,
    options: {
      out: { type: "string", default: "eu-cop-out" },
      format: { type: "string", default: "json,sarif,md" },
      diff: { type: "string" },
      exclude: { type: "string", multiple: true, default: [] },
      previous: { type: "string" },
      baseline: { type: "string" },
      commit: { type: "string" },
      "gate-on": { type: "string" },
      "fail-on": { type: "string", default: "high" },
      "dry-run": { type: "boolean", default: false },
    },
  });
  const path = positionals[0];
  if (!path) throw new UsageError("audit needs a <path>");
  const repo = resolve(path);
  const env = loadEnv();
  const pack = packRepo(repo, { exclude: values.exclude });
  const corpus = loadCorpus();
  const prompts = loadPrompts();
  let diff: { base: Pack; patch: string } | undefined;
  let changed: string[] = [];
  let changedLines: Map<string, Set<number>> | undefined;
  if (values.diff) {
    const d = diffContext(repo, values.diff);
    const filtered = filterPatch(d.patch, { exclude: values.exclude });
    if (filtered.dropped.length) console.log(`diff: left out ${filtered.dropped.length} file(s) (secrets, lockfiles, binaries, excluded)`);
    diff = { base: packRepo(d.base, { exclude: values.exclude }), patch: filtered.patch };
    changed = d.changed;
    changedLines = changedLinesFromPatch(filtered.patch);
  }
  let baseline: { profile: ApplicabilityProfile; findings: Finding[]; commit: string | null } | null = null;
  if (values.baseline && diff) {
    if (!existsSync(values.baseline)) throw new UsageError(`baseline ${values.baseline} not found`);
    const b = JSON.parse(readFileSync(values.baseline, "utf8")) as { profile?: ApplicabilityProfile; findings?: Finding[]; meta?: { commit?: string } };
    if (b.profile && Array.isArray(b.findings)) baseline = { profile: b.profile, findings: b.findings, commit: b.meta?.commit ?? null };
  }
  const pre = buildPrefix(corpus, diff?.base ?? pack, prompts.version);
  console.log(`EU Cop · ${basename(repo)} · files: ${pack.files.length} · laws: ${corpus.laws.length} · est_tokens: ${pre.estTokens} · cache_key: ${pre.cacheKey}`);
  if (values["dry-run"]) return 0;

  const db = openDb(env.DB_PATH);
  const gateway = gatewayFor(db);
  const rec = createAudit(db, { kind: "path", value: repo });
  updateAudit(db, rec.id, { status: "stage1", stage: "stage1", corpus_version: corpus.version, prompt_version: prompts.version, cache_key: pre.cacheKey });
  const t0 = Date.now();
  let res;
  try {
    res = await runAudit({
      gateway, db, corpus, pack, prompts, diff, baseline, audit_id: rec.id,
      onEvent: (e) => {
        const ts = `[${((Date.now() - t0) / 1000).toFixed(1)}s]`;
        if (e.type === "stage") { console.log(ts, e.stage); updateAudit(db, rec.id, { stage: e.stage, status: e.stage === "stage2" || e.stage === "verify2" ? "stage2" : e.stage === "done" ? "done" : "stage1" }); }
        if (e.type === "finding") console.log(ts, `${e.finding.id} [${e.finding.severity}] ${e.finding.title}${e.finding.citation_check.quotes_ok ? "" : " (quote unverified)"}`);
        if (e.type === "usage") console.log(ts, `tokens: ${e.usage.prompt_tokens} in (${e.usage.cached_tokens} cached), ${e.usage.completion_tokens} out, $${e.usage.cost_usd.toFixed(4)}`);
      },
    });
  } catch (e) {
    updateAudit(db, rec.id, { status: "error", error: String((e as Error).message) });
    throw e;
  }
  updateAudit(db, rec.id, { status: "done", stage: "done", profile: res.profile, findings: res.findings, usage: res.usage });

  const output: AuditOutput = {
    profile: res.profile, findings: res.findings,
    meta: {
      repo: basename(repo), corpus_version: res.corpusVersion, prompt_version: res.promptVersion, model: gateway.modelId, cache_key: res.cacheKey,
      est_tokens: res.estTokens, usage: res.usage,
      context: { code: (diff?.base ?? pack).manifest.est_tokens, law: Math.max(0, res.estTokens - (diff?.base ?? pack).manifest.est_tokens), total: res.estTokens },
      commit: values.commit ?? null,
      baseline: baseline ? { commit: baseline.commit, findings: baseline.findings.length } : null,
      law_names: Object.fromEntries(corpus.laws.map((l) => [l.id, String(l.meta.short_name ?? /\(([^()]+)\)\s*$/.exec(String(l.meta.title_en ?? ""))?.[1] ?? l.id).replace(/\s*-\s*DRAFT$/i, "")])),
    },
  };
  const out = resolve(values.out!);
  mkdirSync(out, { recursive: true });
  const formats = new Set(values.format!.split(",").map((s) => s.trim()));
  if (formats.has("json")) writeFileSync(join(out, "findings.json"), JSON.stringify({ ...output, audit_id: rec.id, trace_id: res.trace_id, disclaimer: DISCLAIMER }, null, 2));
  const pathPrefix = gitPrefix(repo); // GitHub wants repo-root paths in SARIF and PR comments
  if (formats.has("sarif")) writeFileSync(join(out, "results.sarif"), JSON.stringify(toSarif(output, { pathPrefix }), null, 2));
  if (formats.has("md")) writeFileSync(join(out, "summary.md"), toMarkdown(output));
  if (formats.has("review")) {
    const prevRaw: unknown = values.previous && existsSync(values.previous) ? JSON.parse(readFileSync(values.previous, "utf8")) : [];
    const previousFingerprints = Array.isArray(prevRaw) ? (prevRaw as string[]) : [];
    const previous = !Array.isArray(prevRaw) && prevRaw && typeof prevRaw === "object" ? (prevRaw as ReviewState) : null;
    const changedFiles = values.diff ? changed : pack.files.map((f) => f.path);
    const gateOn = (values["gate-on"] ?? (values["fail-on"] === "never" ? "high" : values["fail-on"])) as "critical" | "high" | "medium" | "never";
    writeFileSync(join(out, "review.json"), JSON.stringify(toReview(output, {
      changedFiles, changedLines, previousFingerprints, previous, commit: values.commit, minutes: (Date.now() - t0) / 60000, gateOn, pathPrefix,
    }), null, 2));
  }
  if (formats.has("vault")) writeFileSync(join(out, "vault.zip"), toVault(output));
  if (formats.has("canvas")) writeFileSync(join(out, "audit.canvas"), JSON.stringify(toCanvas(output), null, 2));
  console.log(`wrote ${[...formats].join(", ")} to ${out}`);

  const failOn = values["fail-on"];
  if (failOn === "never") return 0;
  const threshold = failOn === "critical" ? RANK.critical : RANK.high;
  return res.findings.some((f: Finding) => RANK[f.severity] >= threshold) ? 1 : 0;
}

async function main(argv: string[]): Promise<number> {
  const [cmd, ...rest] = argv;
  if (cmd === "audit") return audit(rest);
  if (cmd === "serve") {
    await import("./server/main.ts");
    return -1; // keep running
  }
  if (cmd === "eval") {
    const { evalCommand } = await import("./eval/cli.ts");
    return evalCommand(rest);
  }
  if (cmd === "-h" || cmd === "--help" || cmd === "help") {
    console.log(USAGE);
    return 0;
  }
  throw new UsageError(cmd ? `unknown command "${cmd}"` : "no command");
}

main(process.argv.slice(2)).then(
  (code) => {
    if (code >= 0) process.exit(code);
  },
  (e: unknown) => {
    if (e instanceof UsageError || e instanceof BudgetError) {
      console.error(`eu-cop: ${(e as Error).message}\n`);
      if (e instanceof UsageError) console.error(USAGE);
      process.exit(2);
    }
    console.error(`eu-cop: ${(e as Error).stack ?? e}`);
    process.exit(3);
  },
);
