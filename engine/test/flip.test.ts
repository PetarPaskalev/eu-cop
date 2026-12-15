import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, cpSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { explainFlip, unifiedDiff } from "../src/audit/flip.ts";
import { lawPrefix, lawCacheKey } from "../src/prompt/build.ts";
import { loadPrompts } from "../src/audit/prompts.ts";
import { loadCorpus } from "../src/corpus/load.ts";
import { packRepo } from "../src/pack/pack.ts";
import { openDb } from "../src/store/db.ts";
import { ENGINE_ROOT } from "../src/env.ts";
import type { Gateway, StructuredCall, StructuredResult } from "../src/subq/gateway.ts";

const corpus = loadCorpus();
const MINI = resolve(ENGINE_ROOT, "test/fixtures/mini-repo");
const fake = JSON.parse(readFileSync(resolve(ENGINE_ROOT, "test/fixtures/fake-audit.json"), "utf8"));

function variant(): string {
  const dir = join(mkdtempSync(join(tmpdir(), "eucop-flip-")), "mini-repo");
  cpSync(MINI, dir, { recursive: true });
  writeFileSync(join(dir, "locales/bg.json"), '{ "signup": "Sign up" }\n');
  return dir;
}

const explanation = {
  changed_signals: [{ file: "locales/bg.json", line: 1, before: "Регистрация", after: "Sign up", why_it_matters: "no Bulgarian UI left" }],
  profile_changes: [{ field: "jurisdictions.BG", before: "BG (0.9)", after: "not targeted", reasoning: "the only BG signal is gone" }],
  findings_added: [],
  findings_removed: [{ title: "Age gate below the Bulgarian age of digital consent", provisions: ["bg-zzld чл. 25в"], why: "Bulgarian law no longer applies" }],
  narrative: "One line changed and Bulgarian law dropped out.",
};

test("flip: unifiedDiff shows the changed line between two trees", () => {
  const d = unifiedDiff(packRepo(MINI), packRepo(variant()));
  assert.match(d, /locales\/bg\.json/);
  assert.match(d, /-.*Регистрация/);
  assert.match(d, /\+.*Sign up/);
  assert.ok(!d.includes("app/signup/page.tsx"), "unchanged files are not in the diff");
});

test("flip: Savant sees law + both whole repos in one context, plus the diff and both audit results", async () => {
  const calls: Array<StructuredCall<unknown>> = [];
  const gateway: Gateway = {
    modelId: "fake",
    async structured<T>(c: StructuredCall<T>): Promise<StructuredResult<T>> {
      calls.push(c as StructuredCall<unknown>);
      return { object: explanation as T, usage: { prompt_tokens: 1, cached_tokens: 0, completion_tokens: 1, reasoning_tokens: 0 }, finishReason: "stop", latency_ms: 1, ttft_ms: 1 };
    },
    chatModel: () => { throw new Error("n/a"); },
  };
  const base = { profile: fake.profile, findings: fake.findings };
  const varAudit = { profile: { ...fake.profile, jurisdictions: [] }, findings: [] };
  const r = await explainFlip({ gateway, db: openDb(":memory:"), corpus, basePack: packRepo(MINI), variantPack: packRepo(variant()), base, variant: varAudit });
  assert.equal(r.explanation.narrative, explanation.narrative);
  const c = calls[0];
  assert.equal(c.name, "flip-explain");
  assert.match(c.prefix, /<LAW corpus_version=/);
  assert.match(c.prefix, /<REPO name="base"/);
  assert.match(c.prefix, /<REPO name="variant"/);
  assert.ok(c.prefix.indexOf("<LAW") < c.prefix.indexOf('<REPO name="base"'));
  assert.ok(c.prefix.startsWith(lawPrefix(corpus) + "\n\n"), "same law block as audits");
  assert.equal(c.cacheKey, lawCacheKey(corpus, loadPrompts().version), "reads the law from the shared SubQ cache");
  assert.match(c.task, /Sign up/, "the diff is in the task");
  assert.match(c.task, /BASE_AUDIT/);
  assert.match(c.task, /VARIANT_AUDIT/);
  assert.ok(r.estTokens > 100_000);
});

test("flip route: POST /api/flip runs in the background; GET returns the explanation", async () => {
  const { createApp } = await import("../src/server/app.ts");
  const { registerFlipRoutes } = await import("../src/audit/flipRoutes.ts");
  const { createAudit, updateAudit } = await import("../src/store/audits.ts");
  const { createRunner } = await import("../src/server/jobs.ts");
  const db = openDb(":memory:");
  const a = createAudit(db, { kind: "path", value: MINI });
  updateAudit(db, a.id, { status: "done", profile: fake.profile, findings: [] });
  const b = createAudit(db, { kind: "path", value: variant() });
  updateAudit(db, b.id, { status: "done", profile: { ...fake.profile, jurisdictions: [] }, findings: [] });
  const gateway: Gateway = {
    modelId: "fake",
    async structured<T>(): Promise<StructuredResult<T>> {
      return { object: explanation as T, usage: { prompt_tokens: 1, cached_tokens: 0, completion_tokens: 1, reasoning_tokens: 0 }, finishReason: "stop", latency_ms: 1, ttft_ms: 1 };
    },
    chatModel: () => { throw new Error("n/a"); },
  };
  const app = createApp({ db, corpus, runner: createRunner(async () => {}), allowedRoots: [], webOrigin: "*",
    extend: (x) => registerFlipRoutes(x, { db, corpus, gateway, runner: createRunner(async () => {}), sourceDir: (r) => r.source.value }) });
  const res = await app.request("/api/flip", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ base_audit_id: a.id, variant_audit_id: b.id }) });
  assert.equal(res.status, 202);
  const { flip_id } = (await res.json()) as { flip_id: string };
  let got: { status: string; result: { narrative: string } | null } = { status: "running", result: null };
  for (let i = 0; i < 50 && got.status === "running"; i++) {
    await new Promise((r) => setTimeout(r, 10));
    got = (await (await app.request(`/api/flip/${flip_id}`)).json()) as typeof got;
  }
  assert.equal(got.status, "done");
  assert.equal(got.result!.narrative, explanation.narrative);
});
