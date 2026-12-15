// Experiment targets (what gets evaluated) and the judge factory. Everything runs on SubQ models.
import type { Db } from "../store/db.ts";
import { addScore } from "../store/traces.ts";
import type { Corpus } from "../corpus/load.ts";
import type { Prompts } from "../audit/prompts.ts";
import { runAudit } from "../audit/pipeline.ts";
import { buildPrefix } from "../prompt/build.ts";
import type { Gateway } from "../subq/gateway.ts";
import type { RunExperimentOptions } from "./experiment.ts";
import { judgeFinding, judgeWithSavant, snapDecide } from "./judge.ts";

export interface TargetDeps {
  db: Db;
  corpus: Corpus;
  gateway: Gateway;
  prompts: Prompts;
}

export function auditorTarget(d: TargetDeps): RunExperimentOptions["runTarget"] {
  return async ({ pack, trace_id }) => {
    const r = await runAudit({ gateway: d.gateway, db: d.db, corpus: d.corpus, pack, prompts: d.prompts, trace_id });
    return { profile: r.profile, findings: r.findings, trace_id };
  };
}

export async function ragTarget(d: TargetDeps): Promise<RunExperimentOptions["runTarget"]> {
  const { runRagAudit } = await import("../rag/baseline.ts");
  return async ({ pack, trace_id }) => {
    const r = await runRagAudit({ gateway: d.gateway, db: d.db, corpus: d.corpus, pack, prompts: d.prompts, trace_id });
    return { profile: r.profile, findings: r.findings, trace_id };
  };
}

export type JudgeMode = "snap" | "savant" | "both" | "none";

export function makeJudge(mode: JudgeMode, d: TargetDeps & { apiKey: string; baseURL: string; snapModel?: string }): RunExperimentOptions["judge"] {
  if (mode === "none") return undefined;
  const snapModel = d.snapModel ?? "subq-snap-latest";
  const decide = snapDecide(d.apiKey, d.baseURL, snapModel);
  const savant: NonNullable<RunExperimentOptions["judge"]> = async ({ finding, reference, pack, trace_id }) => {
    const pre = buildPrefix(d.corpus, pack, d.prompts.version);
    return judgeWithSavant({ gateway: d.gateway, finding, reference, system: pre.system, prefix: pre.prefix, cacheKey: pre.cacheKey, estTokens: pre.estTokens, trace_id });
  };
  const snap: NonNullable<RunExperimentOptions["judge"]> = ({ finding, codeLines, reference }) =>
    judgeFinding({ finding, corpus: d.corpus, codeLines, reference, decide, model: snapModel });
  if (mode === "snap") return snap;
  if (mode === "savant") return savant;
  return async (o) => {
    const primary = await snap(o);
    try {
      const second = await savant(o);
      for (const [k, v] of Object.entries(second.scores)) addScore(d.db, { trace_id: o.trace_id, finding_id: o.finding.id, name: `judge_savant.${k}`, value: v, data_type: "numeric", source: "llm_judge", comment: "whole-context Savant judge (self-judged)" });
      addScore(d.db, { trace_id: o.trace_id, finding_id: o.finding.id, name: "judge_savant.real_issue", value: second.real_issue, data_type: "numeric", source: "llm_judge", comment: second.rationale });
    } catch {
      /* the second opinion is optional */
    }
    return primary;
  };
}
