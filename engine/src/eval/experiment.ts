// Experiments (Langfuse "dataset runs", our own): run a target (auditor or RAG baseline) over every dataset item,
// score each item against its secret answer key, judge each finding with SubQ, and aggregate.
import { cpSync, mkdtempSync, existsSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import type { Db } from "../store/db.ts";
import { startTrace, endTrace, addScore, traceUsage } from "../store/traces.ts";
import { createExperiment, addExperimentItem, finishExperiment, enqueueAnnotation, upsertDataset } from "../store/eval.ts";
import type { Corpus } from "../corpus/load.ts";
import { packRepo, readLines, type Pack } from "../pack/pack.ts";
import { AnswerKey, DatasetItem, type ApplicabilityProfile, type Experiment, type Finding } from "../contract.ts";
import { matchFindings } from "./matcher.ts";
import { scoreProfile, scoreCitations } from "./scorers.ts";
import type { JudgeResult } from "./judge.ts";
import { REPO_ROOT } from "../env.ts";
import { z } from "zod";

export interface TargetOutput {
  profile: ApplicabilityProfile;
  findings: Finding[];
  trace_id: string;
}

export interface RunExperimentOptions {
  db: Db;
  corpus: Corpus;
  datasetId: string;
  items: DatasetItem[];
  target: Experiment["target"];
  promptVersion: string;
  loadKey: (item: DatasetItem) => AnswerKey;
  runTarget: (o: { item: DatasetItem; pack: Pack; trace_id: string }) => Promise<TargetOutput>;
  judge?: (o: { finding: Finding; codeLines: string[]; reference: string | null; pack: Pack; trace_id: string }) => Promise<JudgeResult>;
  materialize?: (item: DatasetItem) => string;
  onProgress?: (msg: string) => void;
  /** Items run in parallel (bounded by the gateway's token budget). Default 1. */
  concurrency?: number;
  /** Runs once before the first item (CAG: preload the law into SubQ's cache). A failure is logged, not fatal. */
  warm?: () => Promise<unknown>;
}

/** Copy the item's repo to a temp dir (stable basename so repeated runs share SubQ's cache) and apply its patch. */
export function materializeItem(item: DatasetItem): string {
  const src = resolve(REPO_ROOT, item.input.repo_path);
  const dir = join(mkdtempSync(join(tmpdir(), "eucop-exp-")), basename(src));
  cpSync(src, dir, { recursive: true });
  if (item.input.patch) {
    const r = spawnSync("git", ["apply", "--whitespace=nowarn", resolve(REPO_ROOT, item.input.patch)], { cwd: dir, encoding: "utf8" });
    if (r.status !== 0) throw new Error(`patch ${item.input.patch} does not apply: ${r.stderr.trim()}`);
  }
  return dir;
}

export function loadAnswerKey(item: DatasetItem): AnswerKey {
  return AnswerKey.parse(JSON.parse(readFileSync(resolve(REPO_ROOT, item.expected_ref), "utf8")));
}

export function loadDataset(db: Db, id: string): DatasetItem[] {
  const file = resolve(REPO_ROOT, "eval/datasets", `${id}.json`);
  if (!existsSync(file)) throw new Error(`dataset ${id} not found at ${file}`);
  const items = z.array(DatasetItem).parse(JSON.parse(readFileSync(file, "utf8")));
  upsertDataset(db, { id, name: id, items });
  return items;
}

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

export async function runExperiment(o: RunExperimentOptions): Promise<Experiment> {
  const ex = createExperiment(o.db, { dataset_id: o.datasetId, target: o.target, prompt_version: o.promptVersion });
  const perItem: Array<{ variant: string; scores: Record<string, number> }> = [];
  const runItem = async (item: DatasetItem): Promise<void> => {
    o.onProgress?.(`${o.target} · ${item.variant}: running`);
    const trace = startTrace(o.db, { name: `${o.target} · ${item.variant}`, kind: "experiment_item", metadata: { experiment_id: ex.id, item_id: item.id, variant: item.variant, target: o.target } });
    try {
      const dir = (o.materialize ?? materializeItem)(item);
      const pack = packRepo(dir);
      const out = await o.runTarget({ item, pack, trace_id: trace.id });
      const key = o.loadKey(item);
      const m = matchFindings(out.findings, key.expected_findings, key.decoys);
      const ms = matchFindings(out.findings, key.expected_findings, key.decoys, { strict: true });
      const prof = scoreProfile(out.profile, key.expected_profile);
      const cit = scoreCitations(out.findings);
      const scores: Record<string, number> = {
        precision: m.precision, recall: m.recall, f1: m.f1, tp: m.tp, fp: m.fp, fn: m.fn, decoy_fp: m.decoy_fp,
        f1_strict: ms.f1, precision_strict: ms.precision, recall_strict: ms.recall,
        ...(m.cross_file_total ? { recall_cross_file: m.recall_cross_file, cross_file_total: m.cross_file_total } : {}),
        key_accuracy: m.key_accuracy, findings: out.findings.length, "profile.overall": prof.overall,
        ...Object.fromEntries(Object.entries(prof.field_accuracy).map(([k, v]) => [`profile.${k}`, v])),
        "citation.evidence_valid": cit.evidence_valid, "citation.quote_validity": cit.quotes_valid,
      };
      for (const [name, value] of Object.entries(scores)) addScore(o.db, { trace_id: trace.id, name, value, data_type: "numeric", source: "deterministic" });

      const matchedTo = new Map(m.pairs.map(([i, j]) => [i, key.expected_findings[j]]));
      if (o.judge) {
        const judged: JudgeResult[] = [];
        for (const [i, f] of out.findings.entries()) {
          const codeLines = f.chain.evidence.map((e) => (readLines(pack, e.file, Math.max(1, e.line_start - 3), e.line_end + 3) ?? readLines(pack, e.file, e.line_start, e.line_end) ?? [e.snippet]).join("\n"));
          const ref = matchedTo.get(i);
          try {
            const j = await o.judge({ finding: f, codeLines, reference: ref ? `${ref.title}: ${ref.rationale}` : null, pack, trace_id: trace.id });
            judged.push(j);
            for (const [k, v] of Object.entries(j.scores)) addScore(o.db, { trace_id: trace.id, finding_id: f.id, name: `judge.${k}`, value: v, data_type: "numeric", source: "llm_judge", comment: `${j.model}${j.self_judge ? " (self-judged)" : ""}` });
            addScore(o.db, { trace_id: trace.id, finding_id: f.id, name: "judge.real_issue", value: j.real_issue, data_type: "numeric", source: "llm_judge", comment: j.rationale });
            if (ref?.contested || !ref) enqueueAnnotation(o.db, { experiment_id: ex.id, trace_id: trace.id, finding_id: f.id, finding: { finding: f, judge: { ...j.scores, real_issue: j.real_issue, comment: j.rationale, self_judge: j.self_judge, model: j.model }, audit_id: null, variant: item.variant, expected: ref ?? null } });
          } catch (e) {
            addScore(o.db, { trace_id: trace.id, finding_id: f.id, name: "judge.error", value: 1, data_type: "numeric", source: "llm_judge", comment: String((e as Error).message) });
          }
        }
        for (const k of ["evidence", "applicability", "provision_fit", "fix"] as const) scores[`judge.${k}`] = mean(judged.map((j) => j.scores[k]));
        scores["judge.real_issue"] = mean(judged.map((j) => j.real_issue));
      } else {
        for (const [i, f] of out.findings.entries()) {
          const ref = matchedTo.get(i);
          if (ref?.contested || !ref) enqueueAnnotation(o.db, { experiment_id: ex.id, trace_id: trace.id, finding_id: f.id, finding: { finding: f, judge: null, audit_id: null, variant: item.variant, expected: ref ?? null } });
        }
      }
      const u = traceUsage(o.db, trace.id);
      Object.assign(scores, { "usage.prompt_tokens": u.prompt_tokens, "usage.cached_tokens": u.cached_tokens, "usage.completion_tokens": u.completion_tokens, "usage.cost_usd": u.cost_usd, "usage.latency_ms": u.latency_ms });
      addExperimentItem(o.db, { experiment_id: ex.id, item_id: item.id, trace_id: trace.id, output: { profile: out.profile, findings: out.findings, matches: m.pairs }, scores });
      perItem.push({ variant: item.variant, scores });
      o.onProgress?.(`${o.target} · ${item.variant}: f1 ${m.f1.toFixed(2)} · profile ${prof.overall.toFixed(2)} · ${out.findings.length} findings`);
    } catch (e) {
      addScore(o.db, { trace_id: trace.id, name: "error", value: 1, data_type: "numeric", source: "deterministic", comment: String((e as Error).message) });
      addExperimentItem(o.db, { experiment_id: ex.id, item_id: item.id, trace_id: trace.id, output: { error: String((e as Error).message) }, scores: { error: 1 } });
      o.onProgress?.(`${o.target} · ${item.variant}: ERROR ${(e as Error).message}`);
    } finally {
      endTrace(o.db, trace.id);
    }
  };
  if (o.warm) {
    try {
      const w = await o.warm();
      o.onProgress?.(`warm-up done${w ? ` ${JSON.stringify(w)}` : ""}`);
    } catch (e) {
      o.onProgress?.(`warm-up failed: ${(e as Error).message}; continuing without it`);
    }
  }
  const queue = [...o.items];
  const workers = Array.from({ length: Math.max(1, Math.min(o.concurrency ?? 1, queue.length)) }, async () => {
    for (let item = queue.shift(); item; item = queue.shift()) await runItem(item);
  });
  await Promise.all(workers);
  const names = new Set(perItem.flatMap((p) => Object.keys(p.scores)));
  const aggregate: Record<string, number> = {};
  for (const n of names) aggregate[n] = mean(perItem.map((p) => p.scores[n]).filter((v) => typeof v === "number"));
  const flips = perItem.filter((p) => p.variant !== "base");
  if (flips.length) aggregate.flip_consistency = mean(flips.map((p) => p.scores.key_accuracy));
  aggregate.items_ok = perItem.length;
  aggregate.items_failed = o.items.length - perItem.length;
  finishExperiment(o.db, ex.id, aggregate, perItem.length ? "done" : "error");
  return { ...ex, status: perItem.length ? "done" : "error", aggregate };
}
