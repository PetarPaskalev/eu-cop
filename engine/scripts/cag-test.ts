// CAG test on one identical request: does SubQ serve the law (and repo) from its prompt cache, how soon after the
// first call, across repos, and does the prompt_cache_key matter? A nonce at the start of the system prompt makes the
// content new to SubQ, so call 1 is cold; every later call is byte-identical (or differs only where stated).
// The task is tiny and effort low, so reasoning does not blur time or cost. Writes eval/results/<date>/cag/.
//   node scripts/cag-test.ts [--repo ../demo/quillon] [--other ../demo/hireflow] [--delays 0,10,60]
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve, join, basename } from "node:path";
import { randomUUID, createHash } from "node:crypto";
import { parseArgs } from "node:util";
import { z } from "zod";
import { loadEnv, REPO_ROOT } from "../src/env.ts";
import { openDb } from "../src/store/db.ts";
import { startTrace, endTrace, costUsd } from "../src/store/traces.ts";
import { createGateway } from "../src/subq/gateway.ts";
import { loadCorpus } from "../src/corpus/load.ts";
import { loadPrompts } from "../src/audit/prompts.ts";
import { packRepo, type Pack } from "../src/pack/pack.ts";
import { corpusEstimate, lawCacheKey, lawPrefix, systemPrompt } from "../src/prompt/build.ts";
import { estimateTokens } from "../src/prompt/tokens.ts";
import { DISCLAIMER } from "../src/contract.ts";

const { values } = parseArgs({
  options: {
    repo: { type: "string", default: resolve(REPO_ROOT, "demo/quillon") },
    other: { type: "string", default: resolve(REPO_ROOT, "demo/hireflow") },
    delays: { type: "string", default: "0,10,60" },
    date: { type: "string", default: new Date().toISOString().slice(0, 10) },
  },
});

const env = loadEnv();
const db = openDb(env.DB_PATH);
const gateway = createGateway({ apiKey: env.SUBQ_API_KEY, baseURL: env.SUBQ_BASE_URL, db });
const corpus = loadCorpus();
const prompts = loadPrompts();
const nonce = randomUUID();
const system = `Run ${nonce}.\n\n${systemPrompt()}`;
const key = lawCacheKey(corpus, prompts.version) + "-cag-" + nonce.slice(0, 8);
const otherKey = createHash("sha256").update(`other|${nonce}`).digest("hex").slice(0, 32);
const Ack = z.object({ ok: z.boolean() });
const trace = startTrace(db, { name: "cag test", kind: "audit", metadata: { mode: "cag-test", nonce } });

const main = packRepo(resolve(values.repo!));
const other = packRepo(resolve(values.other!));
const prefixFor = (p: Pack) =>
  `${lawPrefix(corpus)}\n\n<REPO name="${basename(p.root)}" hash="${p.hash}" files="${p.files.length}">\n${p.text}\n</REPO>`;

interface Row { step: string; what: string; wait_s: number; prompt_tokens: number; cached_tokens: number; cached_pct: number; latency_s: number; ttft_s: number | null; cost_usd: number; cold_cost_usd: number }
const rows: Row[] = [];
const sleep = (s: number) => new Promise((r) => setTimeout(r, s * 1000));

async function call(step: string, what: string, pack: Pack, cacheKey: string, wait_s: number): Promise<Row> {
  if (wait_s) await sleep(wait_s);
  const r = await gateway.structured({
    schema: Ack, system, prefix: prefixFor(pack), task: 'Reply with {"ok": true}.', cacheKey, trace_id: trace.id,
    name: `cag-${step}`, effort: "low", maxOutputTokens: 16_000, promptVersion: prompts.version,
    estTokens: estimateTokens(system, "en") + corpusEstimate(corpus) + pack.manifest.est_tokens,
  });
  const u = r.usage;
  const row: Row = {
    step, what, wait_s, prompt_tokens: u.prompt_tokens, cached_tokens: u.cached_tokens,
    cached_pct: Math.round((100 * u.cached_tokens) / u.prompt_tokens), latency_s: r.latency_ms / 1000,
    ttft_s: r.ttft_ms == null ? null : r.ttft_ms / 1000, cost_usd: costUsd(u), cold_cost_usd: costUsd({ ...u, cached_tokens: 0 }),
  };
  rows.push(row);
  console.log(`[${step}] ${what}: ${(u.cached_tokens / 1e6).toFixed(2)}M of ${(u.prompt_tokens / 1e6).toFixed(2)}M cached · ${row.latency_s.toFixed(1)} s · $${row.cost_usd.toFixed(3)}`);
  return row;
}

const repoName = basename(main.root), otherName = basename(other.root);
const delays = values.delays!.split(",").map(Number);
try {
  await call("1", `${repoName}, cold (new content)`, main, key, 0);
  let n = 2;
  for (const d of delays) await call(String(n++), `${repoName}, identical, ${d} s after the previous call returned`, main, key, d);
  await call(String(n++), `${otherName} on the same key: same system + law, different repo`, other, key, 0);
  await call(String(n++), `${repoName}, identical content, different cache key`, main, otherKey, 0);
} finally {
  endTrace(db, trace.id);
}

const pct = (a: number, b: number) => `${Math.round((100 * a) / b)}%`;
const m = (t: number) => `${(t / 1e6).toFixed(2)}M`;
const cold = rows[0];
const warm = rows.slice(1, 1 + delays.length);
const firstHit = warm.find((r) => r.cached_pct >= 50);
const md = [
  `# CAG test: one identical request, cold vs cached (${values.date})`,
  "",
  `> ${DISCLAIMER}`,
  "",
  `One request (system prompt + the whole law + the whole ${repoName} repo + a one-line task, effort low), sent ${rows.length} times to SubQ Savant (\`${gateway.modelId}\`).`,
  `A nonce at the start of the system prompt (\`${nonce.slice(0, 8)}\`) made the content new to SubQ, so call 1 is cold. Calls ${2}–${1 + delays.length} are byte-identical to it.`,
  "Tokens and cost are SubQ's own usage numbers; cost uses $0.10/M uncached, $0.01/M cached and $0.50/M output. Trace: `cag test` in the eval DB.",
  "",
  "| # | call | in | from cache | time | first token | cost | same call uncached |",
  "|---|---|---|---|---|---|---|---|",
  ...rows.map((r) => `| ${r.step} | ${r.what} | ${m(r.prompt_tokens)} | ${m(r.cached_tokens)} (${r.cached_pct}%) | ${r.latency_s.toFixed(1)} s | ${r.ttft_s == null ? "–" : r.ttft_s.toFixed(1) + " s"} | $${r.cost_usd.toFixed(3)} | $${r.cold_cost_usd.toFixed(3)} |`),
  "",
  "## What it shows",
  "",
  firstHit
    ? `- **Same request, cached:** ${pct(firstHit.cached_tokens, firstHit.prompt_tokens)} of the ${m(firstHit.prompt_tokens)} tokens came from cache on call ${firstHit.step}; it cost $${firstHit.cost_usd.toFixed(3)} against $${cold.cost_usd.toFixed(3)} cold (${Math.round(cold.cost_usd / firstHit.cost_usd)}× less) and took ${firstHit.latency_s.toFixed(1)} s against ${cold.latency_s.toFixed(1)} s.`
    : `- **Same request:** no repeat came from cache (${warm.map((r) => `${r.cached_pct}%`).join(", ")}).`,
  `- **How soon:** cached share by wait after the previous call: ${warm.map((r) => `${r.wait_s} s → ${r.cached_pct}%`).join(", ")}.`,
  `- **Across repos (${otherName}, same key):** ${m(rows[1 + delays.length].cached_tokens)} of ${m(rows[1 + delays.length].prompt_tokens)} from cache.`,
  `- **Different cache key, same content:** ${m(rows[2 + delays.length].cached_tokens)} of ${m(rows[2 + delays.length].prompt_tokens)} from cache.`,
  "",
  "One run: each line is a single observation.",
  "",
].join("\n");

const dir = join(REPO_ROOT, "eval/results", values.date!, "cag");
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, "results.json"), JSON.stringify({ date: values.date, model: gateway.modelId, nonce, prompt_version: prompts.version, corpus_version: corpus.version, repo: repoName, other: otherName, rows }, null, 2) + "\n");
writeFileSync(join(dir, "README.md"), md);
console.log(`→ ${join(dir, "README.md")}`);
