import { test } from "node:test";
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { BM25, type Chunk } from "../src/rag/bm25.ts";
import { chunkPack, chunkCorpus } from "../src/rag/chunk.ts";
import { runRagAudit } from "../src/rag/baseline.ts";
import { loadCorpus } from "../src/corpus/load.ts";
import { packRepo } from "../src/pack/pack.ts";
import { openDb } from "../src/store/db.ts";
import { estimateTokens } from "../src/prompt/tokens.ts";
import { ENGINE_ROOT } from "../src/env.ts";
import type { Gateway, StructuredCall, StructuredResult } from "../src/subq/gateway.ts";
import { readFileSync } from "node:fs";

const corpus = loadCorpus();
const pack = packRepo(resolve(ENGINE_ROOT, "test/fixtures/mini-repo"));
const fake = JSON.parse(readFileSync(resolve(ENGINE_ROOT, "test/fixtures/fake-audit.json"), "utf8"));

const ch = (id: string, text: string): Chunk => ({ id, kind: "law", ref: id, text, tokens: 10 });

test("bm25: a chunk containing both query terms ranks first", () => {
  const idx = new BM25([ch("a", "consent is required"), ch("b", "the age of the child"), ch("c", "consent age of digital consent"), ch("d", "nothing relevant here")]);
  assert.equal(idx.search("consent age", 2)[0].id, "c");
});

test("bm25: a Bulgarian query finds чл. 25в among the top 3 Bulgarian articles", () => {
  const bg = chunkCorpus({ ...corpus, laws: corpus.laws.filter((l) => l.id === "bg-zzld") });
  const top = new BM25(bg).search("съгласие ненавършило 14 години родител", 3).map((c) => c.ref);
  assert.ok(top.some((r) => r.includes("25в")), top.join(" | "));
});

test("chunks: code chunks keep NNNN| prefixes and file paths; law chunks carry law id, article and status", () => {
  const code = chunkPack(pack, { lines: 60, overlap: 10 });
  assert.ok(code.length >= 2);
  assert.ok(code.every((c) => c.kind === "code" && /\n0001\| /.test(c.text) && c.text.startsWith("<file path=")));
  const law = chunkCorpus(corpus);
  const a50 = law.find((c) => c.ref === "ai-act Article 50")!;
  assert.ok(a50, "AI Act Art. 50 is a chunk");
  assert.match(a50.text, /<law id="ai-act" status="in_force"/);
});

test("rag: the context sent to SubQ is retrieved excerpts under 200k tokens, never the whole repo or corpus", async () => {
  const calls: Array<StructuredCall<unknown>> = [];
  const gateway: Gateway = {
    modelId: "fake",
    async structured<T>(c: StructuredCall<T>): Promise<StructuredResult<T>> {
      calls.push(c as StructuredCall<unknown>);
      const object = (c.name === "rag-queries" ? { queries: ["age consent child", "Bulgarian locale"] } : c.name === "stage1" ? fake.profile : { findings: fake.findings }) as T;
      return { object, usage: { prompt_tokens: 1, cached_tokens: 0, completion_tokens: 1, reasoning_tokens: 0 }, finishReason: "stop", latency_ms: 1, ttft_ms: 1 };
    },
    chatModel: () => { throw new Error("n/a"); },
  };
  const events: Array<{ type: string; stage?: string; tokens?: { code: number; law: number; total: number } }> = [];
  const r = await runRagAudit({ gateway, db: openDb(":memory:"), corpus, pack, k: 40, onEvent: (e) => events.push(e as never) });
  const packEv = events.find((e) => e.stage === "pack")!;
  assert.ok(packEv.tokens!.law > 0 && packEv.tokens!.code > 0 && packEv.tokens!.total < 200_000, JSON.stringify(packEv.tokens));
  const stage1 = calls.find((c) => c.name === "stage1")!;
  assert.ok(estimateTokens(stage1.prefix, "en") < 200_000);
  assert.ok(!stage1.prefix.includes("<REPO name="), "no whole-repo block");
  assert.match(stage1.prefix, /<REPO excerpts=/);
  assert.match(stage1.prefix, /<LAW excerpts=/);
  assert.equal(r.findings.length, 1);
  assert.equal(r.findings[0].citation_check.quotes_ok, true, "same mechanical verification as the auditor");
  assert.notEqual(stage1.cacheKey, "", "has a cache key of its own");
});

test("fake gateway: EUCOP_FAKE_DELAY_MS slows calls; rag-queries gets queries; chat model proposes an action", async () => {
  const { createFakeGateway } = await import("../src/subq/fake.ts");
  process.env.EUCOP_FAKE_DELAY_MS = "40";
  try {
    const gw = createFakeGateway(resolve(ENGINE_ROOT, "test/fixtures/fake-audit.json"));
    const t0 = Date.now();
    const q = await gw.structured({ schema: {} as never, system: "", prefix: "", task: "", cacheKey: "k", trace_id: "t", name: "rag-queries", effort: "low", estTokens: 1 });
    assert.ok(Date.now() - t0 >= 35);
    assert.ok(Array.isArray((q.object as { queries: string[] }).queries));
  } finally {
    delete process.env.EUCOP_FAKE_DELAY_MS;
  }
  const { handleChat } = await import("../src/chat/agent.ts");
  const { createAudit, updateAudit, getAudit } = await import("../src/store/audits.ts");
  const { loadPrompts } = await import("../src/audit/prompts.ts");
  const { createRunner } = await import("../src/server/jobs.ts");
  const db = openDb(":memory:");
  const a = createAudit(db, { kind: "path", value: resolve(ENGINE_ROOT, "test/fixtures/mini-repo") });
  updateAudit(db, a.id, { status: "done", profile: fake.profile, findings: [], cache_key: "ck" });
  const gw = createFakeGateway(resolve(ENGINE_ROOT, "test/fixtures/fake-audit.json"));
  const res = await handleChat({ messages: [{ id: "u1", role: "user", parts: [{ type: "text", text: "we don't serve Bulgaria" }] }] as never },
    { db, corpus, gateway: gw, runner: createRunner(async () => {}), audit: getAudit(db, a.id)!, pack, prompts: loadPrompts() });
  const body = await res.text();
  assert.match(body, /data-action/);
  assert.match(body, /override_profile/);
  assert.match(body, /fake/i);
});
