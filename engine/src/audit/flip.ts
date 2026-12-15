// "Flip explain": Savant gets the whole law corpus AND both versions of the repo in one context, plus the exact diff
// and both audit results, and explains why a tiny change moved the legal picture. Pure long-context reasoning.
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { createHash } from "node:crypto";
import { z } from "zod";
import type { Db } from "../store/db.ts";
import { startTrace, endTrace } from "../store/traces.ts";
import type { Corpus } from "../corpus/load.ts";
import { renderCorpus } from "../corpus/render.ts";
import type { Pack } from "../pack/pack.ts";
import { systemPrompt, PROMPT_BUDGET, BudgetError } from "../prompt/build.ts";
import { estimateTokens, langOf } from "../prompt/tokens.ts";
import { loadPrompts, type Prompts } from "./prompts.ts";
import type { Gateway } from "../subq/gateway.ts";
import type { ApplicabilityProfile, Finding } from "../contract.ts";

export const FlipExplanation = z.object({
  changed_signals: z.array(z.object({ file: z.string(), line: z.number().int(), before: z.string(), after: z.string(), why_it_matters: z.string() })),
  profile_changes: z.array(z.object({ field: z.string(), before: z.string(), after: z.string(), reasoning: z.string() })),
  findings_added: z.array(z.object({ title: z.string(), provisions: z.array(z.string()), why: z.string() })),
  findings_removed: z.array(z.object({ title: z.string(), provisions: z.array(z.string()), why: z.string() })),
  narrative: z.string(),
});
export type FlipExplanation = z.infer<typeof FlipExplanation>;

function materialize(pack: Pack): string {
  const dir = mkdtempSync(join(tmpdir(), "eucop-diff-"));
  for (const f of pack.files) {
    const p = join(dir, f.path);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, f.lines.join("\n") + "\n");
  }
  return dir;
}

/** Unified diff between two packed trees (only what the model saw), with repo-relative paths. */
export function unifiedDiff(base: Pack, variant: Pack): string {
  const a = materialize(base);
  const b = materialize(variant);
  const r = spawnSync("git", ["diff", "--no-index", "--no-color", "--src-prefix=base/", "--dst-prefix=variant/", a, b], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  return (r.stdout ?? "").split(a).join("").split(b).join("");
}

const brief = (x: { profile: ApplicabilityProfile | null; findings: Finding[] }) =>
  JSON.stringify({
    profile: x.profile,
    findings: x.findings.map((f) => ({ id: f.id, title: f.title, severity: f.severity, jurisdictions: f.jurisdictions, provisions: f.chain.provisions.map((p) => `${p.law_id} ${p.article}`), applies_because: f.applies_because })),
  });

export async function explainFlip(o: {
  gateway: Gateway; db: Db; corpus: Corpus; basePack: Pack; variantPack: Pack;
  base: { profile: ApplicabilityProfile | null; findings: Finding[] };
  variant: { profile: ApplicabilityProfile | null; findings: Finding[] };
  prompts?: Prompts; today?: string; trace_id?: string;
}): Promise<{ explanation: FlipExplanation; estTokens: number; trace_id: string; diff: string }> {
  const prompts = o.prompts ?? loadPrompts();
  const system = systemPrompt();
  const law = `<LAW corpus_version="${o.corpus.version}">\n${renderCorpus(o.corpus)}\n</LAW>`;
  const prefix = `${law}\n\n<REPO name="base" hash="${o.basePack.hash}" files="${o.basePack.files.length}">\n${o.basePack.text}\n</REPO>\n\n<REPO name="variant" hash="${o.variantPack.hash}" files="${o.variantPack.files.length}">\n${o.variantPack.text}\n</REPO>`;
  const lawTokens = o.corpus.laws.reduce((s, l) => s + estimateTokens(l.text, langOf(l.meta.language)), 0);
  const estTokens = estimateTokens(system, "en") + lawTokens + o.basePack.manifest.est_tokens + o.variantPack.manifest.est_tokens;
  if (estTokens > (Number(process.env.EUCOP_PROMPT_BUDGET) || PROMPT_BUDGET)) throw new BudgetError(estTokens, [["base repo", o.basePack.manifest.est_tokens], ["variant repo", o.variantPack.manifest.est_tokens]]);
  const diff = unifiedDiff(o.basePack, o.variantPack);
  const trace_id = o.trace_id ?? startTrace(o.db, { name: "flip explain", kind: "audit", metadata: { mode: "flip", base: o.basePack.hash, variant: o.variantPack.hash, est_tokens: estTokens } }).id;
  const cacheKey = createHash("sha256").update(`flip|${o.corpus.version}|${o.basePack.hash}|${o.variantPack.hash}|${prompts.version}`).digest("hex").slice(0, 32);
  try {
    const r = await o.gateway.structured({
      schema: FlipExplanation, system, prefix, cacheKey, trace_id, name: "flip-explain", effort: "high", estTokens, promptVersion: prompts.version,
      maxOutputTokens: 32_000,
      task: prompts.render("flip", { today: o.today ?? new Date().toISOString().slice(0, 10), diff: diff.slice(0, 200_000), base_json: brief(o.base), variant_json: brief(o.variant) }),
    });
    return { explanation: r.object, estTokens, trace_id, diff };
  } finally {
    if (!o.trace_id) endTrace(o.db, trace_id);
  }
}
