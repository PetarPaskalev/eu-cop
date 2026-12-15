import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { warmLawCache } from "../src/audit/warm.ts";
import { buildPrefix } from "../src/prompt/build.ts";
import { loadCorpus } from "../src/corpus/load.ts";
import { packRepo } from "../src/pack/pack.ts";
import { openDb } from "../src/store/db.ts";
import type { Gateway, StructuredCall, StructuredResult } from "../src/subq/gateway.ts";

const corpus = loadCorpus();

function fakeGateway(calls: Array<StructuredCall<unknown>>): Gateway {
  return {
    modelId: "fake-savant",
    async structured<T>(c: StructuredCall<T>): Promise<StructuredResult<T>> {
      calls.push(c as StructuredCall<unknown>);
      return { object: { ok: true } as T, usage: { prompt_tokens: 1_400_000, cached_tokens: 1_330_000, completion_tokens: 5, reasoning_tokens: 40 }, finishReason: "stop", latency_ms: 1, ttft_ms: 1 };
    },
    chatModel(): never {
      throw new Error("not used");
    },
  };
}

test("warm: one cheap call sends system + law under the same cache key every audit uses (CAG preload)", async () => {
  const calls: Array<StructuredCall<unknown>> = [];
  const r = await warmLawCache({ gateway: fakeGateway(calls), db: openDb(":memory:"), corpus, promptVersion: "v1" });
  const root = mkdtempSync(join(tmpdir(), "eucop-warm-"));
  mkdirSync(join(root, "src"));
  writeFileSync(join(root, "src/a.ts"), "export const a = 1;\n");
  const audit = buildPrefix(corpus, packRepo(root), "v1");
  assert.equal(calls.length, 1);
  const c = calls[0];
  assert.equal(c.name, "law-warmup");
  assert.equal(c.effort, "low");
  assert.equal(c.system, audit.system);
  assert.equal(c.cacheKey, audit.cacheKey);
  assert.ok(audit.prefix.startsWith(c.prefix), "the warmed text is exactly the start of the audit prompt");
  assert.ok(!c.prefix.includes("<REPO"), "no repo in the warm-up");
  assert.deepEqual(r, { prompt_tokens: 1_400_000, cached_tokens: 1_330_000 });
});
