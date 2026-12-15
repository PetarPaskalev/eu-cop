// LLM-as-judge on SubQ. Default: SubQ Snap (a different SubQ model; calibrated score distributions) judging each
// finding against the cited code and the FULL text of every cited article, reference-guided by the answer key.
// Optional: Savant with the whole cached [LAW][REPO] context (flagged self_judge).
import { experimental_decide } from "ai";
import { createSubquadratic } from "@ai-sdk/subquadratic";
import { z } from "zod";
import type { Corpus } from "../corpus/load.ts";
import { getLaw } from "../corpus/load.ts";
import { findArticle } from "../corpus/articles.ts";
import type { Finding } from "../contract.ts";
import type { Gateway } from "../subq/gateway.ts";

export interface JudgeResult {
  scores: { evidence: number; applicability: number; provision_fit: number; fix: number };
  real_issue: number;
  rationale: string;
  model: string;
  self_judge: boolean;
}

export type DecideFn = (state: Record<string, unknown>, questions: Record<string, unknown>) => Promise<Record<string, { score?: number; probability?: number }>>;

const LEVELS = ["No / wrong", "Weak", "Partly", "Mostly", "Fully"];
export const RUBRIC = {
  evidence: { type: "score", instructions: "Does the cited code actually show the problem described in the finding?", criteria: LEVELS },
  applicability: { type: "score", instructions: "Given the stated facts (countries, business model, users, AI role), does the cited law really apply to this product, including its date of application?", criteria: LEVELS },
  provision_fit: { type: "score", instructions: "Does the full text of the cited provision(s) support the finding as stated (right article, right rule, right country)?", criteria: LEVELS },
  fix: { type: "score", instructions: "Would the proposed fix resolve the problem in this codebase?", criteria: LEVELS },
  real_issue: { type: "boolean", instructions: "Taking everything together, is this a real compliance problem in this code (not a false positive)? If a reference answer is given, compare with it." },
} as const;

export function snapDecide(apiKey: string, baseURL: string, model = "subq-snap-latest"): DecideFn {
  const sq = createSubquadratic({ apiKey, baseURL });
  return async (state, questions) => {
    const r = await experimental_decide({ model: sq.decisionModel(model), state: state as never, questions: questions as never });
    return r.answers as never;
  };
}

export async function judgeFinding(o: {
  finding: Finding;
  corpus: Corpus;
  codeLines: string[];
  reference: string | null;
  decide: DecideFn;
  model: string;
}): Promise<JudgeResult> {
  const f = o.finding;
  const provisions = f.chain.provisions.map((p) => {
    const law = getLaw(o.corpus, p.law_id);
    const art = law ? findArticle(law, p.article) : null;
    return { law_id: p.law_id, article: p.article, status: law?.meta.status ?? "unknown", text: art ? art.text.slice(0, 12000) : "(article not found in the corpus)" };
  });
  const state = {
    finding: { title: f.title, severity: f.severity, jurisdictions: f.jurisdictions, applies_because: f.applies_because, finding: f.chain.finding, why_it_applies: f.chain.applicability.explanation, fix: f.chain.fix.description },
    code: f.chain.evidence.map((e, i) => ({ file: e.file, lines: `${e.line_start}-${e.line_end}`, text: o.codeLines[i] ?? e.snippet })),
    law: provisions,
    reference_answer: o.reference ?? "none (no matching answer-key item)",
  };
  const a = await o.decide(state, RUBRIC as unknown as Record<string, unknown>);
  const s = (k: string) => Math.round(((a[k]?.score ?? 0) + 1) * 100) / 100; // 0–4 → 1–5
  return {
    scores: { evidence: s("evidence"), applicability: s("applicability"), provision_fit: s("provision_fit"), fix: s("fix") },
    real_issue: a.real_issue?.probability ?? 0,
    rationale: `Snap rubric over the finding, ${f.chain.evidence.length} code excerpt(s) and ${provisions.length} full article text(s)${o.reference ? ", reference-guided" : ""}.`,
    model: o.model,
    self_judge: o.model.startsWith("subq-savant"),
  };
}

const SavantVerdict = z.object({
  evidence: z.number().int().min(1).max(5), applicability: z.number().int().min(1).max(5),
  provision_fit: z.number().int().min(1).max(5), fix: z.number().int().min(1).max(5),
  real_issue: z.boolean(), rationale: z.string(),
});

/** Whole-context judge: Savant re-reads the full law + repo (cache hit on the audit prefix). Self-judged. */
export async function judgeWithSavant(o: {
  gateway: Gateway; finding: Finding; reference: string | null; system: string; prefix: string; cacheKey: string;
  estTokens: number; trace_id: string;
}): Promise<JudgeResult> {
  const r = await o.gateway.structured({
    schema: SavantVerdict, system: o.system, prefix: o.prefix, cacheKey: o.cacheKey, trace_id: o.trace_id, name: "judge-savant",
    effort: "low", estTokens: o.estTokens,
    task: `Act as a strict reviewer of another auditor's finding. Re-check it against the WHOLE repository and the WHOLE law in context. Score 1–5: evidence, applicability (incl. dates and national law), provision_fit, fix. real_issue: is it a real problem?\n\nReference answer: ${o.reference ?? "none"}\n\n<FINDING>\n${JSON.stringify(o.finding)}\n</FINDING>`,
  });
  const v = r.object;
  return { scores: { evidence: v.evidence, applicability: v.applicability, provision_fit: v.provision_fit, fix: v.fix }, real_issue: v.real_issue ? 1 : 0, rationale: v.rationale, model: o.gateway.modelId, self_judge: true };
}
