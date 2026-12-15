// Live audit of a local path: node scripts/audit-live.ts <path> [out.json]
import { writeFileSync } from "node:fs";
import { loadEnv } from "../src/env.ts";
import { openDb } from "../src/store/db.ts";
import { createGateway } from "../src/subq/gateway.ts";
import { loadCorpus } from "../src/corpus/load.ts";
import { packRepo } from "../src/pack/pack.ts";
import { runAudit } from "../src/audit/pipeline.ts";

const env = loadEnv();
const db = openDb(process.env.DB_PATH ?? ":memory:");
const gateway = createGateway({ apiKey: env.SUBQ_API_KEY, baseURL: env.SUBQ_BASE_URL, db });
const t0 = Date.now();
const res = await runAudit({
  gateway, db, corpus: loadCorpus(), pack: packRepo(process.argv[2]),
  onEvent: (e) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s]`, e.type, e.type === "stage" ? e.stage : e.type === "finding" ? `${e.finding.id} ${e.finding.severity} ${e.finding.title} ev=${e.finding.citation_check.evidence_ok} q=${e.finding.citation_check.quotes_ok}` : e.type === "usage" ? JSON.stringify(e.usage) : (e as { message?: string }).message),
});
console.log("jurisdictions:", res.profile.jurisdictions.map((j) => `${j.code}(${j.confidence})`).join(", "), "| model:", res.profile.business_model.value, "| minors:", res.profile.minors.value, "| est_tokens:", res.estTokens);
if (process.argv[3]) writeFileSync(process.argv[3], JSON.stringify(res, null, 2));
