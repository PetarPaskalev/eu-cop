// Later modules (chat agent, eval API) add their routes here so main.ts stays a thin wiring file.
import type { Hono } from "hono";
import type { Db } from "../store/db.ts";
import type { Corpus } from "../corpus/load.ts";
import type { Gateway } from "../subq/gateway.ts";
import type { AuditRunner } from "./jobs.ts";
import type { AuditRecord } from "../contract.ts";
import { registerChatRoutes } from "../chat/routes.ts";
import { registerEvalRoutes } from "../eval/routes.ts";
import { registerFlipRoutes } from "../audit/flipRoutes.ts";
import { runExperiment, loadAnswerKey, loadDataset } from "../eval/experiment.ts";
import { auditorTarget, ragTarget, makeJudge, type JudgeMode } from "../eval/targets.ts";
import { loadPrompts } from "../audit/prompts.ts";
import { loadEnv } from "../env.ts";

export interface ExtensionDeps {
  db: Db;
  corpus: Corpus;
  gateway: Gateway;
  runner: AuditRunner;
  sourceDir: (a: AuditRecord) => string;
}

export function registerExtensions(app: Hono, deps: ExtensionDeps): void {
  registerChatRoutes(app, deps);
  registerFlipRoutes(app, deps);
  let chain: Promise<unknown> = Promise.resolve();
  const startExperiment = (o: { dataset_id: string; target: "auditor" | "rag"; judge: string }) => {
    chain = chain.then(async () => {
      const env = loadEnv();
      const prompts = loadPrompts();
      const t = { db: deps.db, corpus: deps.corpus, gateway: deps.gateway, prompts };
      await runExperiment({
        db: deps.db, corpus: deps.corpus, datasetId: o.dataset_id, items: loadDataset(deps.db, o.dataset_id), target: o.target,
        promptVersion: prompts.version, loadKey: loadAnswerKey,
        runTarget: o.target === "rag" ? await ragTarget(t) : auditorTarget(t),
        judge: makeJudge(o.judge as JudgeMode, { ...t, apiKey: env.SUBQ_API_KEY, baseURL: env.SUBQ_BASE_URL }),
        onProgress: (m) => console.log(`[experiment] ${m}`),
      });
    }).catch((e) => console.error(`[experiment] failed: ${(e as Error).message}`));
  };
  registerEvalRoutes(app, { ...deps, startExperiment });
}
