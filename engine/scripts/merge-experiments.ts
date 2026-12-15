// Merge experiment runs into one summary, comparing auditor vs RAG only on the items both finished.
// Usage: node scripts/merge-experiments.ts --dataset quillon --auditor <id>,<id> --rag <id>,<id> [--date 2026-12-15]
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { loadEnv, REPO_ROOT } from "../src/env.ts";
import { openDb } from "../src/store/db.ts";
import { getExperiment } from "../src/store/eval.ts";
import { loadDataset } from "../src/eval/experiment.ts";
import { latestOk, compareOnCommon, type RunItem } from "../src/eval/merge.ts";
import { DISCLAIMER } from "../src/contract.ts";

const { values } = parseArgs({ options: { dataset: { type: "string" }, auditor: { type: "string" }, rag: { type: "string" }, date: { type: "string" } } });
if (!values.dataset || !values.auditor || !values.rag) throw new Error("usage: --dataset <id> --auditor <id,id> --rag <id,id> [--date YYYY-MM-DD]");
const db = openDb(loadEnv().DB_PATH);
const date = values.date ?? new Date().toISOString().slice(0, 10);
const variant = new Map(loadDataset(db, values.dataset).map((i) => [i.id, i.variant]));
const load = (ids: string) => ids.split(",").map((id) => {
  const ex = getExperiment(db, id);
  if (!ex) throw new Error(`experiment ${id} not found`);
  return ex;
});
const audRuns = load(values.auditor), ragRuns = load(values.rag);
const aud = latestOk(audRuns.map((e) => e.items as RunItem[]));
const rag = latestOk(ragRuns.map((e) => e.items as RunItem[]));
const c = compareOnCommon(aud, rag, (id) => variant.get(id) === "base");
const traceOf = new Map([...audRuns, ...ragRuns].flatMap((e) => e.items.map((i) => [`${e.id}:${i.item_id}`, i.trace_id] as const)));
const stage1 = (target: "auditor" | "rag", id: string) => {
  const runs = target === "auditor" ? audRuns : ragRuns;
  const ex = [...runs].reverse().find((e) => e.items.some((i) => i.item_id === id && !i.scores.error));
  const t = ex ? traceOf.get(`${ex.id}:${id}`) : null;
  const r = t ? (db.prepare("select usage from observations where trace_id=? and name='stage1' and type='generation' and usage is not null order by started_at desc limit 1").get(t) as { usage: string } | undefined) : undefined;
  const u = r ? JSON.parse(r.usage) : null;
  return u?.prompt_tokens ? `${(u.cached_tokens / 1e6).toFixed(2)}M of ${(u.prompt_tokens / 1e6).toFixed(2)}M` : "—";
};
const failedEverywhere = (runs: typeof audRuns, ok: Map<string, RunItem>) =>
  [...new Set(runs.flatMap((e) => e.items.map((i) => i.item_id)))].filter((id) => !ok.has(id)).map((id) => variant.get(id) ?? id);

const fmt = (v: number | undefined) => (v === undefined || v === null || Number.isNaN(v) ? "—" : Math.abs(v) >= 100 ? v.toFixed(0) : v.toFixed(3));
const keys = ["f1", "precision", "recall", "recall_cross_file", "f1_strict", "key_accuracy", "flip_consistency", "decoy_fp", "profile.overall", "profile.jurisdictions", "profile.business_model", "profile.minors", "profile.ai_features", "citation.evidence_valid", "citation.quote_validity", "judge.provision_fit", "judge.applicability", "judge.real_issue", "findings", "usage.prompt_tokens", "usage.cached_tokens", "usage.cost_usd", "usage.latency_ms"];
const row = (target: "auditor" | "rag", id: string, i: RunItem) =>
  `| ${variant.get(id) ?? id} | ${fmt(i.scores.f1)} | ${fmt(i.scores.recall_cross_file)} | ${fmt(i.scores.key_accuracy)} | ${fmt(i.scores["profile.overall"])} | ${fmt(i.scores.findings)} | ${fmt(i.scores["usage.cost_usd"])} | ${stage1(target, id)} |`;
const out = resolve(REPO_ROOT, "eval/results", date, values.dataset);
const flips = existsSync(out) ? readdirSync(out).filter((f) => /^flip-.*\.json$/.test(f)).map((f) => ({ variant: f.slice(5, -5), ...JSON.parse(readFileSync(join(out, f), "utf8")) })) : [];
const audFailed = failedEverywhere(audRuns, aud), ragFailed = failedEverywhere(ragRuns, rag);

const md = [
  `# EU Cop eval: ${values.dataset} (${date})`, "", `> ${DISCLAIMER}`, "",
  `Auditor experiments: ${audRuns.map((e) => `\`${e.id}\``).join(", ")} · RAG experiments: ${ragRuns.map((e) => `\`${e.id}\``).join(", ")} (later runs re-ran items that failed earlier; prompts ${[...new Set([...audRuns, ...ragRuns].map((e) => e.prompt_version))].join(", ")})`, "",
  `Compared on the **${c.common.length} test case(s) both finished**: ${c.common.map((id) => variant.get(id) ?? id).join(", ")}.` +
    (audFailed.length ? ` Auditor failed on: ${audFailed.join(", ")}.` : "") + (ragFailed.length ? ` RAG failed on: ${ragFailed.join(", ")}.` : ""), "",
  "## Whole-context auditor vs RAG baseline (mean over common test cases)", "",
  "| metric | auditor (whole repo + whole law) | RAG (top-k excerpts) |", "|---|---|---|",
  ...keys.map((k) => `| ${k} | ${fmt(c.a[k])} | ${fmt(c.b[k])} |`), "",
  "## Per test case", "",
  "Stage 1 from cache = tokens SubQ served from its prompt cache on the first call of the audit (CAG: the law is shared by every audit).", "",
  "### Auditor", "", "| variant | f1 | recall_cross_file | key_accuracy | profile | findings | cost $ | stage 1 from cache |", "|---|---|---|---|---|---|---|---|",
  ...[...aud].map(([id, i]) => row("auditor", id, i)), "",
  "### RAG", "", "| variant | f1 | recall_cross_file | key_accuracy | profile | findings | cost $ | stage 1 from cache |", "|---|---|---|---|---|---|---|---|",
  ...[...rag].map(([id, i]) => row("rag", id, i)), "",
  ...(flips.length ? ["## Flip test: one change, whole legal picture (Savant with law + both repos in one context)", "",
    ...flips.map((f) => `### ${f.variant}\n${f.narrative}\n\n_${f.profile_changes?.length ?? 0} profile change(s) · ${f.findings_added?.length ?? 0} finding(s) added · ${f.findings_removed?.length ?? 0} removed · ~${Math.round((f.est_tokens ?? 0) / 1000)}k tokens in context_\n`)] : []),
].join("\n");
const file = resolve(REPO_ROOT, "eval/results", `${date}-${values.dataset}-summary.md`);
writeFileSync(file, md);
console.log(`compared on ${c.common.length} common case(s) → ${file}`);
