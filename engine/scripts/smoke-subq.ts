// Live check: same ~200k-token prefix twice with one cache key → second call should report cached_tokens > 0.
// Usage: node scripts/smoke-subq.ts
import { z } from "zod";
import { loadEnv } from "../src/env.ts";
import { openDb } from "../src/store/db.ts";
import { startTrace } from "../src/store/traces.ts";
import { createGateway } from "../src/subq/gateway.ts";
import { loadCorpus } from "../src/corpus/load.ts";
import { renderCorpus } from "../src/corpus/render.ts";
import { estimateTokens } from "../src/prompt/tokens.ts";

const env = loadEnv();
if (!env.SUBQ_API_KEY) throw new Error("SUBQ_API_KEY missing (.env.local)");
const db = openDb(":memory:");
const gw = createGateway({ apiKey: env.SUBQ_API_KEY, baseURL: env.SUBQ_BASE_URL, db });
const corpus = loadCorpus();
const subset = { ...corpus, laws: corpus.laws.filter((l) => ["gdpr", "bg-zzld", "nl-uavg", "ucpd"].includes(l.id)) };
const prefix = `<LAW>\n${renderCorpus(subset)}\n</LAW>`;
const est = estimateTokens(prefix, "en");
const Answer = z.object({ law_id: z.string(), article: z.string(), quote: z.string(), age: z.number().int() });
const key = `smoke-${Date.now()}`;
const trace = startTrace(db, { name: "smoke", kind: "audit" });

for (const [i, task] of [
  "What is the age of digital consent for Bulgarian users? Cite the Bulgarian provision and quote it verbatim.",
  "What is the age of digital consent for Dutch users? Cite the Dutch provision (or GDPR default) and quote it verbatim.",
].entries()) {
  const r = await gw.structured({
    schema: Answer, system: "Answer only from the law texts in context. Quote verbatim in the original language.",
    prefix, task, cacheKey: key, trace_id: trace.id, name: `smoke-${i + 1}`, effort: "low", estTokens: est,
  });
  console.log(JSON.stringify({ call: i + 1, est_tokens: est, ...r.usage, ttft_ms: r.ttft_ms, latency_ms: r.latency_ms, answer: r.object }));
}
