// Starts the EU Cop API on :8787 (PORT). Chat and eval routes register through `extend`.
import { serve } from "@hono/node-server";
import { resolve } from "node:path";
import { loadEnv, REPO_ROOT } from "../env.ts";
import { openDb } from "../store/db.ts";
import { loadCorpus } from "../corpus/load.ts";
import { createGateway, MODEL_ID, type Gateway } from "../subq/gateway.ts";
import { createFakeGateway } from "../subq/fake.ts";
import { createRunner } from "./jobs.ts";
import { createAuditJob, recoverStuckAudits, sourceDir } from "./auditJob.ts";
import { createApp } from "./app.ts";
import { registerExtensions } from "./extensions.ts";

const env = loadEnv();
const db = openDb(env.DB_PATH);
const corpus = loadCorpus();
const gateway: Gateway = process.env.EUCOP_FAKE_GATEWAY
  ? createFakeGateway(process.env.EUCOP_FAKE_GATEWAY)
  : createGateway({ apiKey: env.SUBQ_API_KEY, baseURL: env.SUBQ_BASE_URL, db });
if (!process.env.EUCOP_FAKE_GATEWAY && !env.SUBQ_API_KEY) console.warn("warning: SUBQ_API_KEY is not set; audits will fail");
const recovered = recoverStuckAudits(db);
const runner = createRunner(createAuditJob({ db, corpus, gateway }));
const allowedRoots = (process.env.ALLOWED_ROOTS ?? resolve(REPO_ROOT, "demo")).split(":").filter(Boolean);
const app = createApp({
  db, corpus, runner, allowedRoots, webOrigin: env.WEB_ORIGIN, modelId: gateway.modelId ?? MODEL_ID, sourceDir,
  extend: (a) => registerExtensions(a, { db, corpus, gateway, runner, sourceDir }),
});
const port = Number(process.env.PORT ?? 8787);
const hostname = process.env.HOST ?? "127.0.0.1"; // local only by default: the API has no auth
serve({ fetch: app.fetch, port, hostname }, () => {
  console.log(`EU Cop API on http://${hostname}:${port} · ${corpus.laws.length} laws (corpus ${corpus.version}) · model ${gateway.modelId} · allowed roots: ${allowedRoots.join(", ")}${recovered ? ` · marked ${recovered} stuck audit(s) as error` : ""}`);
});
