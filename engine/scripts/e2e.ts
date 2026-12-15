// Live end-to-end run on SubQ: auditor vs RAG experiments over the HireFlow dataset (Snap judge), flip explanations
// for every variant, base-audit exports, and a summary. Writes eval/results/<date>/ and the shared DB.
// Usage: node scripts/e2e.ts [--only base,no-bg-locale] [--judge snap|savant|both|none] [--skip-rag]
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { parseArgs } from "node:util";
import { loadEnv, REPO_ROOT } from "../src/env.ts";
import { openDb } from "../src/store/db.ts";
import { getExperiment } from "../src/store/eval.ts";
import { createGateway } from "../src/subq/gateway.ts";
import { loadCorpus } from "../src/corpus/load.ts";
import { loadPrompts } from "../src/audit/prompts.ts";
import { packRepo } from "../src/pack/pack.ts";
import { runExperiment, loadDataset, loadAnswerKey, materializeItem } from "../src/eval/experiment.ts";
import { auditorTarget, ragTarget, makeJudge, type JudgeMode } from "../src/eval/targets.ts";
import { explainFlip } from "../src/audit/flip.ts";
import { warmLawCache } from "../src/audit/warm.ts";
import { toSarif } from "../src/emit/sarif.ts";
import { toMarkdown } from "../src/emit/markdown.ts";
import { toVault } from "../src/emit/vault.ts";
import { toCanvas } from "../src/emit/canvas.ts";
import { DISCLAIMER, type ApplicabilityProfile, type Finding } from "../src/contract.ts";

const { values } = parseArgs({ options: { dataset: { type: "string", default: "hireflow" }, only: { type: "string" }, judge: { type: "string", default: "snap" }, "skip-rag": { type: "boolean", default: false }, "skip-flips": { type: "boolean", default: false }, "rag-only": { type: "string" }, concurrency: { type: "string", default: "2" } } });
const datasetId = values.dataset!;
const env = loadEnv();
const db = openDb(env.DB_PATH);
const gateway = createGateway({ apiKey: env.SUBQ_API_KEY, baseURL: env.SUBQ_BASE_URL, db });
const corpus = loadCorpus();
const prompts = loadPrompts();
let items = loadDataset(db, datasetId);
if (values.only) items = items.filter((i) => values.only!.split(",").includes(i.variant));
// --rag-only: a different variant list for the RAG side (e.g. re-run only the cases that failed there)
const ragItems = values["rag-only"] ? loadDataset(db, datasetId).filter((i) => values["rag-only"]!.split(",").includes(i.variant)) : items;
const deps = { db, corpus, gateway, prompts };
const judge = makeJudge(values.judge as JudgeMode, { ...deps, apiKey: env.SUBQ_API_KEY, baseURL: env.SUBQ_BASE_URL });
const today = new Date().toISOString().slice(0, 10);
const out = resolve(REPO_ROOT, "eval/results", today, datasetId);
mkdirSync(out, { recursive: true });
const t0 = Date.now();
const log = (m: string) => console.log(`[${((Date.now() - t0) / 60000).toFixed(1)} min] ${m}`);

log(`dataset ${datasetId}: ${items.map((i) => i.variant).join(", ")} · corpus ${corpus.laws.length} laws · prompts ${prompts.version}`);
const common = { db, corpus, datasetId, items, promptVersion: prompts.version, loadKey: loadAnswerKey, judge, onProgress: log };
// auditor (≈1.5M tokens per item, N at a time) and RAG (≈0.2M) share the gateway's 4.5M in-flight budget
const [aud, rag] = await Promise.all([
  // CAG: preload the law into SubQ's cache once, so every item's ~1.4M law tokens are cache reads
  runExperiment({ ...common, target: "auditor", runTarget: auditorTarget(deps), concurrency: Number(values.concurrency), warm: () => warmLawCache({ db, corpus, gateway, promptVersion: prompts.version }) }).then((x) => { log(`auditor experiment ${x.id} done`); return x; }),
  values["skip-rag"] ? Promise.resolve(null) : ragTarget(deps).then((rt) => runExperiment({ ...common, items: ragItems, target: "rag", runTarget: rt })).then((x) => { log(`rag experiment ${x.id} done`); return x; }),
]);

type Out = { profile: ApplicabilityProfile; findings: Finding[] };
const audEx = getExperiment(db, aud.id)!;
const outputs = new Map(audEx.items.map((i) => [i.item_id, i.output as Out]));
const baseItem = items.find((i) => i.variant === "base");
const baseOut = baseItem ? outputs.get(baseItem.id) : undefined;

if (baseItem && baseOut?.profile) {
  const meta = { repo: datasetId, corpus_version: corpus.version, prompt_version: prompts.version, model: gateway.modelId };
  const o = { profile: baseOut.profile, findings: baseOut.findings, meta };
  const dir = join(out, "base");
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "findings.json"), JSON.stringify({ ...o, disclaimer: DISCLAIMER }, null, 2));
  writeFileSync(join(dir, "results.sarif"), JSON.stringify(toSarif(o), null, 2));
  writeFileSync(join(dir, "summary.md"), toMarkdown(o));
  writeFileSync(join(dir, "vault.zip"), toVault(o));
  writeFileSync(join(dir, "audit.canvas"), JSON.stringify(toCanvas(o), null, 2));
  log("base exports written");
}

const flips: Array<{ variant: string; narrative: string; profile_changes: number; added: number; removed: number; est_tokens: number }> = [];
if (baseItem && baseOut?.profile && !values["skip-flips"]) {
  const basePack = packRepo(materializeItem(baseItem));
  for (const item of items.filter((i) => i.variant !== "base")) {
    const v = outputs.get(item.id);
    if (!v?.profile) continue;
    try {
      log(`flip explain: base → ${item.variant}`);
      const r = await explainFlip({ gateway, db, corpus, basePack, variantPack: packRepo(materializeItem(item)), base: baseOut, variant: v });
      writeFileSync(join(out, `flip-${item.variant}.json`), JSON.stringify({ ...r.explanation, est_tokens: r.estTokens, trace_id: r.trace_id, diff: r.diff }, null, 2));
      flips.push({ variant: item.variant, narrative: r.explanation.narrative, profile_changes: r.explanation.profile_changes.length, added: r.explanation.findings_added.length, removed: r.explanation.findings_removed.length, est_tokens: r.estTokens });
    } catch (e) {
      log(`flip ${item.variant} failed: ${(e as Error).message}`);
    }
  }
}

const fmt = (v: number | undefined) => (v === undefined || v === null ? "—" : Math.abs(v) >= 100 ? v.toFixed(0) : v.toFixed(3));
const keys = ["f1", "precision", "recall", "recall_cross_file", "f1_strict", "key_accuracy", "flip_consistency", "decoy_fp", "profile.overall", "profile.jurisdictions", "profile.business_model", "profile.minors", "profile.ai_features", "citation.evidence_valid", "citation.quote_validity", "judge.provision_fit", "judge.applicability", "judge.real_issue", "findings", "usage.prompt_tokens", "usage.cached_tokens", "usage.cost_usd", "usage.latency_ms"];
const ragEx = rag ? getExperiment(db, rag.id)! : null;
const md = [
  `# EU Cop eval: ${datasetId} (${today})`, "", `> ${DISCLAIMER}`, "",
  `Model: ${gateway.modelId} · judge: ${values.judge} (SubQ Snap unless noted) · corpus ${corpus.version} (${corpus.laws.length} laws) · prompts ${prompts.version}`,
  `Auditor experiment: \`${aud.id}\`${rag ? ` · RAG experiment: \`${rag.id}\`` : ""}`, "",
  "## Whole-context auditor vs RAG baseline (mean over variants)", "",
  `| metric | auditor (whole repo + whole law) | RAG (top-k excerpts) |`, "|---|---|---|",
  ...keys.map((k) => `| ${k} | ${fmt(audEx.aggregate[k])} | ${fmt(ragEx?.aggregate[k])} |`), "",
  "## Per variant (auditor)", "", "| variant | f1 | key_accuracy | profile | findings | cost $ |", "|---|---|---|---|---|---|",
  ...audEx.items.map((i) => `| ${i.item_id} | ${fmt(i.scores.f1)} | ${fmt(i.scores.key_accuracy)} | ${fmt(i.scores["profile.overall"])} | ${fmt(i.scores.findings)} | ${fmt(i.scores["usage.cost_usd"])} |`), "",
  ...(ragEx ? ["## Per variant (RAG)", "", "| variant | f1 | key_accuracy | profile | findings |", "|---|---|---|---|---|",
    ...ragEx.items.map((i) => `| ${i.item_id} | ${fmt(i.scores.f1)} | ${fmt(i.scores.key_accuracy)} | ${fmt(i.scores["profile.overall"])} | ${fmt(i.scores.findings)} |`), ""] : []),
  "## Flip test: one change, whole legal picture (Savant with law + both repos in one context)", "",
  ...flips.map((f) => `### ${f.variant}\n${f.narrative}\n\n_${f.profile_changes} profile change(s) · ${f.added} finding(s) added · ${f.removed} removed · ~${Math.round(f.est_tokens / 1000)}k tokens in context_\n`),
].join("\n");
writeFileSync(resolve(REPO_ROOT, "eval/results", `${today}-${datasetId}-summary.md`), md);
log(`summary → eval/results/${today}-${datasetId}-summary.md`);
