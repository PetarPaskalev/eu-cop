import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runAudit, applyOverrides, type AuditEvent } from "../src/audit/pipeline.ts";
import { loadPrompts } from "../src/audit/prompts.ts";
import { TruncatedError, type Gateway, type StructuredCall, type StructuredResult } from "../src/subq/gateway.ts";
import { openDb } from "../src/store/db.ts";
import { getTrace } from "../src/store/traces.ts";
import { loadCorpus } from "../src/corpus/load.ts";
import { packRepo } from "../src/pack/pack.ts";
import type { ApplicabilityProfile, FindingDraft } from "../src/contract.ts";

const corpus = loadCorpus();

function makePack(minAge = 13) {
  const root = mkdtempSync(join(tmpdir(), "eucop-pipe-"));
  mkdirSync(join(root, "app/signup"), { recursive: true });
  mkdirSync(join(root, "locales"), { recursive: true });
  writeFileSync(join(root, "app/signup/page.tsx"), `export default function Signup() {\n  const minAge = ${minAge};\n  return <Form />;\n}\n`);
  writeFileSync(join(root, "locales/bg.json"), '{ "signup": "Регистрация" }\n');
  return packRepo(root);
}

const profile: ApplicabilityProfile = {
  jurisdictions: [{ code: "BG", confidence: 0.9, evidence: [{ file: "locales/bg.json", line_start: 1, line_end: 1, snippet: '"signup": "Регистрация"' }], reasoning: "bg locale" }],
  business_model: { value: "b2c", confidence: 0.8, evidence: [], reasoning: "consumer signup" },
  minors: { value: "possible", age_gates: [{ threshold: 13, evidence: [{ file: "app/signup/page.tsx", line_start: 2, line_end: 2, snippet: "const minAge = 13;" }] }], confidence: 0.8, evidence: [], reasoning: "gate at 13" },
  ai_features: [], gdpr_roles: [], conflicts: [], overrides: [],
};

const goodFinding = (id = "F-001", quote = "лице, ненавършило 14 години"): FindingDraft => ({
  id, title: "Age gate below BG consent age", severity: "high", jurisdictions: ["BG"],
  applies_because: "Applies because: BG users (locales/bg.json:1) + consent signup (app/signup/page.tsx:2)",
  chain: {
    evidence: [{ file: "app/signup/page.tsx", line_start: 2, line_end: 2, snippet: "const minAge = 13;" }],
    applicability: { profile_fields: ["jurisdictions.BG", "minors"], explanation: "BG children can sign up" },
    provisions: [{ law_id: "bg-zzld", article: "чл. 25в", quote, quote_en: "a person under 14", layer: "national", status: "in_force", url: "" }],
    finding: "Gate admits 13-year-olds.", fix: { description: "Raise to 14 for BG.", patch: null },
  },
  confidence: 0.85,
});

class FakeGateway implements Gateway {
  modelId = "fake-savant";
  calls: Array<StructuredCall<unknown>> = [];
  handler: (c: StructuredCall<unknown>, n: number) => unknown;
  constructor(handler: (c: StructuredCall<unknown>, n: number) => unknown) {
    this.handler = handler;
  }
  async structured<T>(c: StructuredCall<T>): Promise<StructuredResult<T>> {
    this.calls.push(c as StructuredCall<unknown>);
    const r = this.handler(c as StructuredCall<unknown>, this.calls.length);
    if (r instanceof Error) throw r;
    return { object: r as T, usage: { prompt_tokens: 100, cached_tokens: 0, completion_tokens: 10, reasoning_tokens: 0 }, finishReason: "stop", latency_ms: 1, ttft_ms: 1 };
  }
  chatModel(): never {
    throw new Error("not used");
  }
}

const byName = (handlers: Record<string, (c: StructuredCall<unknown>) => unknown>) => (c: StructuredCall<unknown>) => {
  const key = Object.keys(handlers).find((k) => c.name.startsWith(k));
  if (!key) throw new Error(`unexpected call ${c.name}`);
  return handlers[key](c);
};

async function run(gw: FakeGateway, extra: Partial<Parameters<typeof runAudit>[0]> = {}) {
  const events: AuditEvent[] = [];
  const db = openDb(":memory:");
  const res = await runAudit({ gateway: gw, db, corpus, pack: makePack(), audit_id: "a1", onEvent: (e) => events.push(e), today: "2026-12-15", ...extra });
  return { res, events, db };
}

test("pipeline: stages run in order pack, stage1, verify1, stage2, verify2, done", async () => {
  const gw = new FakeGateway(byName({ stage1: () => profile, stage2: () => ({ findings: [goodFinding()] }) }));
  const { events, res } = await run(gw);
  assert.deepEqual(events.filter((e) => e.type === "stage").map((e) => (e as { stage: string }).stage), ["pack", "stage1", "verify1", "stage2", "verify2", "done"]);
  assert.equal(events.filter((e) => e.type === "finding").length, 1);
  assert.equal(res.findings[0].citation_check.quotes_ok, true);
  assert.equal(res.findings[0].citation_check.evidence_ok, true);
});

test("pipeline: stage 2's task carries the stage-1 profile and both calls share one cache key", async () => {
  const gw = new FakeGateway(byName({ stage1: () => profile, stage2: () => ({ findings: [] }) }));
  await run(gw);
  const [s1, s2] = gw.calls;
  assert.equal(s1.cacheKey, s2.cacheKey);
  assert.equal(s1.prefix, s2.prefix, "identical prefix → cache hit");
  assert.ok(s2.task.includes('"code": "BG"'), "profile JSON in the stage 2 task");
  assert.ok(s2.task.includes("2026-12-15"));
});

test("pipeline: the cached prefix does not change when the date changes", async () => {
  const gw = new FakeGateway(byName({ stage1: () => profile, stage2: () => ({ findings: [] }) }));
  const pack = makePack();
  await run(gw, { today: "2026-12-15", pack });
  await run(gw, { today: "2027-01-31", pack });
  const [a, b] = gw.calls.filter((c) => c.name === "stage1");
  assert.ok(a.prefix === b.prefix, "prefix identical across dates");
  assert.equal(a.cacheKey, b.cacheKey);
  assert.notEqual(a.task, b.task);
});

test("pipeline: a bad quote triggers exactly one repair call; a failed repair keeps the finding with quotes_ok:false", async () => {
  const bad = goodFinding("F-001", "лице, ненавършило 16 години");
  const gw = new FakeGateway(byName({ stage1: () => profile, stage2: () => ({ findings: [bad] }), repair: () => ({ findings: [bad] }) }));
  const { res } = await run(gw);
  assert.equal(gw.calls.filter((c) => c.name.startsWith("repair")).length, 1);
  assert.equal(res.findings.length, 1);
  assert.equal(res.findings[0].citation_check.quotes_ok, false);
});

test("pipeline: a successful repair replaces the bad finding", async () => {
  const gw = new FakeGateway(byName({
    stage1: () => profile,
    stage2: () => ({ findings: [goodFinding("F-001", "лице, ненавършило 16 години")] }),
    repair: () => ({ findings: [goodFinding()] }),
  }));
  const { res } = await run(gw);
  assert.equal(res.findings[0].citation_check.quotes_ok, true);
});

test("pipeline: overrides with a base profile skip stage 1 and are applied to the profile", async () => {
  const gw = new FakeGateway(byName({ stage2: () => ({ findings: [] }) }));
  const overrides = [{ field: "jurisdictions.BG", value: "false", note: "we don't serve Bulgaria" }];
  const { res } = await run(gw, { overrides, baseProfile: profile });
  assert.ok(!gw.calls.some((c) => c.name === "stage1"), "stage 1 is skipped");
  assert.equal(gw.calls[0].name, "stage2");
  assert.deepEqual(res.profile.overrides, overrides);
  assert.equal(res.profile.jurisdictions.length, 0, "BG removed by the override");
  assert.ok(gw.calls[0].task.includes("we don't serve Bulgaria"));
});

test("pipeline: applyOverrides sets business_model and adds jurisdictions", () => {
  const p = applyOverrides(profile, [
    { field: "business_model", value: "b2b", note: "" },
    { field: "jurisdictions.NL", value: "true", note: "we also serve NL" },
  ]);
  assert.equal(p.business_model.value, "b2b");
  assert.deepEqual(p.jurisdictions.map((j) => j.code).sort(), ["BG", "NL"]);
});

test("pipeline: TruncatedError on stage 1 → one retry with doubled maxOutputTokens (Savant's reasoning counts toward the cap)", async () => {
  let first = true;
  const gw = new FakeGateway(byName({
    stage1: () => (first ? ((first = false), new TruncatedError("stage1: output hit max tokens")) : profile),
    stage2: () => ({ findings: [goodFinding()] }),
  }));
  const { res } = await run(gw);
  const s1 = gw.calls.filter((c) => c.name === "stage1");
  assert.equal(s1.length, 2);
  assert.equal(s1[1].maxOutputTokens, s1[0].maxOutputTokens! * 2);
  assert.equal(res.findings.length, 1);
});

test("pipeline: TruncatedError on stage 2 → one retry with doubled maxOutputTokens, then three topic batches merged", async () => {
  const gw = new FakeGateway(byName({
    stage1: () => profile,
    "stage2-": (c) => ({ findings: [goodFinding(`X-${c.name}`)] }),
    stage2: () => new TruncatedError("too long"),
  }));
  const { res } = await run(gw);
  const s2 = gw.calls.filter((c) => c.name === "stage2");
  assert.equal(s2.length, 2);
  assert.equal(s2[1].maxOutputTokens, s2[0].maxOutputTokens! * 2);
  const batches = gw.calls.filter((c) => c.name.startsWith("stage2-") && c.name !== "stage2-sweep");
  assert.deepEqual(batches.map((c) => c.name), ["stage2-gdpr", "stage2-ai_act", "stage2-other"]);
  assert.equal(res.findings.length, 3);
  assert.deepEqual(res.findings.map((f) => f.id), ["F-001", "F-002", "F-003"], "ids renumbered and unique");
});

test("pipeline: diff mode builds the prefix from the base pack and puts the patch in the task", async () => {
  const gw = new FakeGateway(byName({ stage1: () => profile, stage2: () => ({ findings: [] }) }));
  const base = makePack(16);
  await run(gw, { diff: { base, patch: "+  const minAge = 13;" } });
  assert.ok(gw.calls[0].prefix.includes("const minAge = 16;"), "prefix shows the base branch");
  assert.ok(gw.calls[1].task.includes("+  const minAge = 13;"), "patch in the task");
});

test("pipeline: the audit trace records spans and deterministic citation scores", async () => {
  const gw = new FakeGateway(byName({ stage1: () => profile, stage2: () => ({ findings: [goodFinding()] }) }));
  const { res, db } = await run(gw);
  const t = getTrace(db, res.trace_id)!;
  assert.ok(t.observations.some((o) => o.name === "stage1" && o.type === "span"));
  assert.ok(t.observations.some((o) => o.name === "stage2" && o.type === "span"));
  const q = t.scores.find((s) => s.name === "citation.quote_validity")!;
  assert.equal(q.value, 1);
  assert.equal(q.source, "deterministic");
  assert.equal(t.metadata.cache_key, res.cacheKey);
  assert.ok(Number(t.metadata.est_tokens) > 100_000);
});

test("prompts: version is a 12-char hash and render fills variables", () => {
  const p = loadPrompts();
  assert.match(p.version, /^[0-9a-f]{12}$/);
  assert.ok(p.render("stage2", { profile_json: "{X}", today: "2026-12-15", diff_block: "", topic_block: "" }).includes("{X}"));
  assert.ok(!p.render("stage2", { profile_json: "{}", today: "t", diff_block: "", topic_block: "" }).includes("{{"));
});

test("pipeline: the pack stage event reports context token counts up front", async () => {
  const gw = new FakeGateway(byName({ stage1: () => profile, stage2: () => ({ findings: [] }) }));
  const { events } = await run(gw);
  const pack = events[0] as { type: string; stage: string; tokens?: { code: number; law: number; total: number; window: number } };
  assert.equal(pack.stage, "pack");
  assert.ok(pack.tokens && pack.tokens.law > 100_000 && pack.tokens.code > 0);
  assert.equal(pack.tokens.window, 4_000_000);
  assert.ok(pack.tokens.total >= pack.tokens.law + pack.tokens.code);
});

test("pipeline: a coverage sweep on the cached context adds only genuinely new findings", async () => {
  const dup = goodFinding("S-001"); // same law + article + file as F-001 → dropped
  const extra: FindingDraft = { ...goodFinding("S-002"), title: "Locale shows BG users without BG privacy notice",
    chain: { ...goodFinding().chain, evidence: [{ file: "locales/bg.json", line_start: 1, line_end: 1, snippet: '"signup": "Регистрация"' }] } };
  const gw = new FakeGateway(byName({ stage1: () => profile, "stage2-sweep": () => ({ findings: [dup, extra] }), stage2: () => ({ findings: [goodFinding()] }) }));
  const { res } = await run(gw);
  const sweep = gw.calls.find((c) => c.name === "stage2-sweep")!;
  assert.ok(sweep, "sweep call made");
  assert.equal(sweep.cacheKey, gw.calls[0].cacheKey, "same cached prefix");
  assert.match(sweep.task, /Age gate below BG consent age/, "the sweep sees the findings so far");
  assert.equal(res.findings.length, 2, "duplicate dropped, new one kept");
  assert.deepEqual(res.findings.map((f) => f.id), ["F-001", "F-002"]);
});

test("pipeline: a failing sweep never loses the stage-2 findings", async () => {
  const gw = new FakeGateway(byName({ stage1: () => profile, "stage2-sweep": () => new Error("boom"), stage2: () => ({ findings: [goodFinding()] }) }));
  const { res } = await run(gw);
  assert.equal(res.findings.length, 1);
});

test("pipeline: an attached trace (experiment item / RAG) gets the context metadata too", async () => {
  const { startTrace, getTrace } = await import("../src/store/traces.ts");
  const gw = new FakeGateway(byName({ stage1: () => profile, stage2: () => ({ findings: [] }) }));
  const db = openDb(":memory:");
  const t = startTrace(db, { name: "item", kind: "experiment_item", metadata: { variant: "base" } });
  await runAudit({ gateway: gw, db, corpus, pack: makePack(), trace_id: t.id, today: "2026-12-15" });
  const md = getTrace(db, t.id)!.metadata;
  assert.equal(md.variant, "base", "existing metadata kept");
  assert.ok(Number(md.est_tokens) > 100_000);
  assert.ok(md.cache_key);
});

test("review fix: ids are unique before repair even when topic batches each number from F-001", async () => {
  const badA = goodFinding("F-001", "лице, ненавършило 16 години");
  const badB: FindingDraft = { ...goodFinding("F-001", "nonexistent quote"), title: "Other", chain: { ...goodFinding().chain, provisions: [{ law_id: "ai-act", article: "Art. 50", quote: "nonexistent quote", quote_en: null, layer: "eu", status: "in_force", url: "" }] } };
  let repairTask = "";
  const gw = new FakeGateway(byName({
    stage1: () => profile,
    "stage2-sweep": () => ({ findings: [] }),
    "stage2-gdpr": () => ({ findings: [badA] }),
    "stage2-ai_act": () => ({ findings: [badB] }),
    "stage2-other": () => ({ findings: [] }),
    stage2: () => new TruncatedError("too long"),
    repair: (c) => { repairTask = c.task; return { findings: [] }; },
  }));
  const { res } = await run(gw);
  const ids = [...repairTask.matchAll(/"id": "([^"]+)"/g)].map((m) => m[1]);
  assert.equal(ids.length, 2);
  assert.equal(new Set(ids).size, 2, "distinct ids reach the repair step");
  assert.equal(res.findings.length, 2, "both findings survive (kept unverified)");
});

test("review fix: in PR mode repair and sweep see the diff, and a zero-provision repair keeps the finding unverified", async () => {
  const bad = goodFinding("F-001", "лице, ненавършило 16 години");
  const gw = new FakeGateway(byName({
    stage1: () => profile,
    "stage2-sweep": () => ({ findings: [] }),
    stage2: () => ({ findings: [bad] }),
    repair: () => ({ findings: [{ ...bad, chain: { ...bad.chain, provisions: [] } }] }),
  }));
  const { res } = await run(gw, { diff: { base: makePack(16), patch: "+  const minAge = 13;" } });
  assert.match(gw.calls.find((c) => c.name === "repair")!.task, /\+  const minAge = 13;/);
  assert.match(gw.calls.find((c) => c.name === "stage2-sweep")!.task, /\+  const minAge = 13;/);
  assert.equal(res.findings.length, 1);
  assert.equal(res.findings[0].citation_check.quotes_ok, false);
});

test("review fix: in PR mode the patch counts toward the token budget", async () => {
  const { BudgetError } = await import("../src/prompt/build.ts");
  const gw = new FakeGateway(byName({ stage1: () => profile, stage2: () => ({ findings: [] }) }));
  const base = makePack(16);
  const { buildPrefix } = await import("../src/prompt/build.ts");
  const est = buildPrefix(corpus, base, loadPrompts().version).estTokens;
  process.env.EUCOP_PROMPT_BUDGET = String(est + 1000);
  try {
    const patch = "+" + "const x = 1; ".repeat(20_000);
    await assert.rejects(run(gw, { diff: { base, patch } }), BudgetError);
    assert.equal(gw.calls.length, 0, "rejected before any SubQ call");
  } finally {
    delete process.env.EUCOP_PROMPT_BUDGET;
  }
});

test("incremental PR mode: with a baseline audit, stage 1 and the sweep are skipped; stage 2 sees the diff and the known findings", async () => {
  const gw = new FakeGateway(byName({ stage2: () => ({ findings: [goodFinding()] }) }));
  const baseline = { profile, findings: [{ ...goodFinding("F-007"), title: "Existing: LinkedIn pixel without consent", citation_check: { evidence_ok: true, quotes_ok: true, draft_only: false } }], commit: "abc1234" };
  const db = openDb(":memory:");
  const res = await runAudit({ gateway: gw, db, corpus, pack: makePack(), today: "2026-12-15", diff: { base: makePack(16), patch: "+  const minAge = 13;" }, baseline });
  assert.deepEqual(gw.calls.map((c) => c.name), ["stage2"], "one Savant call: no stage 1, no sweep");
  const task = gw.calls[0].task;
  assert.match(task, /\+  const minAge = 13;/, "the diff");
  assert.match(task, /Existing: LinkedIn pixel without consent/, "the known findings, so they are not repeated");
  assert.match(task, /abc1234/);
  assert.equal(res.profile.jurisdictions[0].code, "BG", "profile reused from the baseline");
  const { getTrace } = await import("../src/store/traces.ts");
  assert.equal(getTrace(db, res.trace_id)!.metadata.mode, "incremental");
});
