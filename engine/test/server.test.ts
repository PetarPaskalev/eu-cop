import { test } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/server/app.ts";
import { createRunner, type JobFn } from "../src/server/jobs.ts";
import { registerEvalRoutes } from "../src/eval/routes.ts";
import { openDb } from "../src/store/db.ts";
import { getAudit, updateAudit } from "../src/store/audits.ts";
import { loadCorpus } from "../src/corpus/load.ts";
import { ENGINE_ROOT } from "../src/env.ts";
import { resolve } from "node:path";
import { readFileSync } from "node:fs";

const corpus = loadCorpus();
const MINI = resolve(ENGINE_ROOT, "test/fixtures/mini-repo");
const fake = JSON.parse(readFileSync(resolve(ENGINE_ROOT, "test/fixtures/fake-audit.json"), "utf8"));

function setup(jobImpl?: JobFn) {
  const db = openDb(":memory:");
  const gates: Array<() => void> = [];
  const job: JobFn = jobImpl ?? (async (audit_id, j, emit) => {
    updateAudit(db, audit_id, { status: "stage1", stage: "stage1" });
    emit({ type: "stage", stage: "stage1" });
    await new Promise<void>((r) => gates.push(r)); // held until the test releases it
    const findings = fake.findings.map((f: object) => ({ ...f, citation_check: { evidence_ok: true, quotes_ok: true, draft_only: false } }));
    updateAudit(db, audit_id, { status: "done", stage: "done", profile: { ...fake.profile, overrides: j.overrides ?? [] }, findings });
    emit({ type: "stage", stage: "done" });
  });
  const runner = createRunner(job);
  const app = createApp({ db, corpus, runner, allowedRoots: [resolve(ENGINE_ROOT, "test/fixtures")], webOrigin: "http://localhost:3000",
    extend: (a) => registerEvalRoutes(a, { db, corpus } as never) });
  const release = async () => {
    while (!gates.length) await new Promise((r) => setTimeout(r, 2));
    gates.shift()!();
    await new Promise((r) => setTimeout(r, 5));
  };
  return { db, app, runner, release };
}

const post = (app: ReturnType<typeof createApp>, body: unknown) =>
  app.request("/api/audits", { method: "POST", body: JSON.stringify(body), headers: { "content-type": "application/json" } });

test("server: POST /api/audits returns an id and the audit starts queued", async () => {
  const { app, db } = setup(async () => {});
  const r = await post(app, { source: { kind: "path", value: MINI } });
  assert.equal(r.status, 201);
  const { audit_id } = (await r.json()) as { audit_id: string };
  assert.ok(audit_id);
  assert.ok(getAudit(db, audit_id));
});

test("server: a path outside the allowed roots is rejected", async () => {
  const { app } = setup(async () => {});
  const r = await post(app, { source: { kind: "path", value: "/etc" } });
  assert.equal(r.status, 400);
});

test("server: a second audit stays queued while the first runs", async () => {
  const { app, release } = setup();
  const a = (await (await post(app, { source: { kind: "path", value: MINI } })).json()) as { audit_id: string };
  const b = (await (await post(app, { source: { kind: "path", value: MINI } })).json()) as { audit_id: string };
  await new Promise((r) => setTimeout(r, 10));
  const ga = (await (await app.request(`/api/audits/${a.audit_id}`)).json()) as { status: string; disclaimer: string };
  const gb = (await (await app.request(`/api/audits/${b.audit_id}`)).json()) as { status: string };
  assert.equal(ga.status, "stage1");
  assert.equal(gb.status, "queued");
  assert.match(ga.disclaimer, /Not legal advice/);
  await release();
  await release();
});

test("server: GET /events streams stage events and ends after done", async () => {
  const { app, release } = setup();
  const { audit_id } = (await (await post(app, { source: { kind: "path", value: MINI } })).json()) as { audit_id: string };
  const res = await app.request(`/api/audits/${audit_id}/events`);
  assert.match(res.headers.get("content-type") ?? "", /text\/event-stream/);
  setTimeout(() => void release(), 20);
  const text = await res.text();
  assert.match(text, /event: stage/);
  assert.match(text, /"stage":"done"/);
});

test("server: PATCH /profile creates a revision and re-queues with the overrides", async () => {
  const { app, release, db } = setup();
  const { audit_id } = (await (await post(app, { source: { kind: "path", value: MINI } })).json()) as { audit_id: string };
  await release();
  const overrides = [{ field: "jurisdictions.BG", value: "false", note: "we don't serve Bulgaria" }];
  const r = await app.request(`/api/audits/${audit_id}/profile`, { method: "PATCH", body: JSON.stringify({ overrides }), headers: { "content-type": "application/json" } });
  assert.equal(r.status, 200);
  const body = (await r.json()) as { revision: number };
  assert.equal(body.revision, 2);
  await release();
  assert.deepEqual(getAudit(db, audit_id)!.profile!.overrides, overrides);
});

test("server: GET /api/files returns code lines for the evidence pane", async () => {
  const { app } = setup(async () => {});
  const { audit_id } = (await (await post(app, { source: { kind: "path", value: MINI } })).json()) as { audit_id: string };
  const r = await app.request(`/api/files/${audit_id}?path=app/signup/page.tsx&start=1&end=2`);
  const body = (await r.json()) as { lines: string[] };
  assert.deepEqual(body.lines, ["export default function Signup() {", "  const minAge = 13;"]);
  assert.equal((await app.request(`/api/files/${audit_id}?path=../../etc/passwd&start=1&end=1`)).status, 404);
});

test("server: corpus endpoints list laws with status and return article text", async () => {
  const { app } = setup(async () => {});
  const laws = (await (await app.request("/api/corpus")).json()) as Array<{ id: string; status: string; articles: number }>;
  assert.ok(laws.find((l) => l.id === "gdpr" && l.status === "in_force" && l.articles === 99));
  assert.ok(laws.find((l) => l.status === "draft"));
  const art = (await (await app.request(`/api/corpus/bg-zzld/${encodeURIComponent("чл. 25в")}`)).json()) as { text: string };
  assert.match(art.text, /14 години/);
  assert.equal((await app.request("/api/corpus/gdpr/Art.%20999")).status, 404);
});

test("server: exports return the right content types", async () => {
  const { app, release } = setup();
  const { audit_id } = (await (await post(app, { source: { kind: "path", value: MINI } })).json()) as { audit_id: string };
  await release();
  const types: Record<string, RegExp> = {
    "vault.zip": /application\/zip/, "results.sarif": /application\/sarif\+json/,
    "summary.md": /text\/markdown/, "audit.canvas": /application\/json/, "findings.json": /application\/json/,
  };
  for (const [file, re] of Object.entries(types)) {
    const r = await app.request(`/api/audits/${audit_id}/export/${file}`);
    assert.equal(r.status, 200, file);
    assert.match(r.headers.get("content-type") ?? "", re, file);
  }
});

test("server: CORS allows the web origin", async () => {
  const { app } = setup(async () => {});
  const r = await app.request("/api/health", { headers: { origin: "http://localhost:3000" } });
  assert.equal(r.headers.get("access-control-allow-origin"), "http://localhost:3000");
  const h = (await r.json()) as { model: string; laws: number };
  assert.ok(h.laws > 10);
});

test("server: the real audit job packs the source, runs both stages and stores the result", async () => {
  const { createAuditJob } = await import("../src/server/auditJob.ts");
  const { createFakeGateway } = await import("../src/subq/fake.ts");
  const db = openDb(":memory:");
  const gateway = createFakeGateway(resolve(ENGINE_ROOT, "test/fixtures/fake-audit.json"));
  const runner = createRunner(createAuditJob({ db, corpus, gateway }));
  const app = createApp({ db, corpus, runner, allowedRoots: [resolve(ENGINE_ROOT, "test/fixtures")], webOrigin: "*" });
  const { audit_id } = (await (await post(app, { source: { kind: "path", value: MINI } })).json()) as { audit_id: string };
  await runner.idle();
  const a = getAudit(db, audit_id)!;
  assert.equal(a.status, "done", a.error ?? "");
  assert.equal(a.findings.length, 1);
  assert.equal(a.findings[0].citation_check.quotes_ok, true);
  assert.ok(a.cache_key && a.corpus_version && a.prompt_version);
  assert.ok(a.context_tokens && a.context_tokens.law > 100_000 && a.context_tokens.code > 0, "one-request context size is stored");
  assert.equal(a.context_tokens!.total, a.context_tokens!.code + a.context_tokens!.law);
  assert.equal(typeof a.usage.cost_usd, "number", "usage persisted (the fake gateway records no generations, so it is 0)");
  const traces = (await (await app.request(`/api/audits/${audit_id}`)).json()) as { status: string };
  assert.equal(traces.status, "done");
  // override re-run skips stage 1 and keeps the cache key
  await app.request(`/api/audits/${audit_id}/profile`, { method: "PATCH", body: JSON.stringify({ overrides: [{ field: "business_model", value: "b2b", note: "employers only" }] }), headers: { "content-type": "application/json" } });
  await runner.idle();
  const b = getAudit(db, audit_id)!;
  assert.equal(b.status, "done");
  assert.equal(b.profile!.business_model.value, "b2b");
  assert.equal(b.cache_key, a.cache_key);
});

test("server: audits left running by a previous process are marked as errors on startup", async () => {
  const { recoverStuckAudits } = await import("../src/server/auditJob.ts");
  const { createAudit } = await import("../src/store/audits.ts");
  const db = openDb(":memory:");
  const a = createAudit(db, { kind: "path", value: MINI });
  updateAudit(db, a.id, { status: "stage2", stage: "stage2" });
  const done = createAudit(db, { kind: "path", value: MINI });
  updateAudit(db, done.id, { status: "done", stage: "done" });
  assert.equal(recoverStuckAudits(db), 1);
  assert.equal(getAudit(db, a.id)!.status, "error");
  assert.match(getAudit(db, a.id)!.error ?? "", /restarted/);
  assert.equal(getAudit(db, done.id)!.status, "done");
});

test("server: POST /api/audits with options.target rag runs the RAG baseline and records the target", async () => {
  const { createAuditJob } = await import("../src/server/auditJob.ts");
  const { createFakeGateway } = await import("../src/subq/fake.ts");
  const { listTraces, getTrace } = await import("../src/store/traces.ts");
  const db = openDb(":memory:");
  const gateway = createFakeGateway(resolve(ENGINE_ROOT, "test/fixtures/fake-audit.json"));
  const runner = createRunner(createAuditJob({ db, corpus, gateway }));
  const app = createApp({ db, corpus, runner, allowedRoots: [resolve(ENGINE_ROOT, "test/fixtures")], webOrigin: "*" });
  const r = await post(app, { source: { kind: "path", value: MINI }, options: { target: "rag" } });
  const { audit_id } = (await r.json()) as { audit_id: string };
  await runner.idle();
  const a = getAudit(db, audit_id)!;
  assert.equal(a.status, "done", a.error ?? "");
  assert.equal(a.target, "rag");
  const t = getTrace(db, listTraces(db, { audit_id })[0].id)!;
  assert.ok(t.observations.some((o) => o.name === "rag-queries") || t.metadata.mode === "rag");
  assert.equal((await post(app, { source: { kind: "path", value: MINI }, options: { target: "nope" } })).status, 400);
});

test("server: options.exclude is stored with the source and applied everywhere the repo is packed", async () => {
  const { app, db } = setup(async () => {});
  const r = await post(app, { source: { kind: "path", value: MINI }, options: { exclude: ["locales/**"] } });
  const { audit_id } = (await r.json()) as { audit_id: string };
  assert.deepEqual(getAudit(db, audit_id)!.source.exclude, ["locales/**"]);
  assert.equal((await app.request(`/api/files/${audit_id}?path=locales/bg.json&start=1&end=1`)).status, 404);
  assert.equal((await app.request(`/api/files/${audit_id}?path=app/signup/page.tsx&start=1&end=1`)).status, 200);
});

test("review fix: state-changing requests must be application/json (no cross-site form/text posts)", async () => {
  const { app } = setup(async () => {});
  const r = await app.request("/api/audits", { method: "POST", body: JSON.stringify({ source: { kind: "path", value: MINI } }), headers: { "content-type": "text/plain" } });
  assert.equal(r.status, 415);
  const ok = await post(app, { source: { kind: "path", value: MINI } });
  assert.equal(ok.status, 201);
});

test("review fix: overrides merge by field, and PATCH is refused (409) while a run is in progress", async () => {
  const { app, release, db } = setup();
  const { audit_id } = (await (await post(app, { source: { kind: "path", value: MINI } })).json()) as { audit_id: string };
  const patch = (overrides: unknown[], extra: Record<string, unknown> = {}) =>
    app.request(`/api/audits/${audit_id}/profile`, { method: "PATCH", body: JSON.stringify({ overrides, ...extra }), headers: { "content-type": "application/json" } });
  assert.equal((await patch([{ field: "business_model", value: "b2b", note: "" }])).status, 409, "stage 1 still running");
  await release();
  assert.equal((await patch([{ field: "jurisdictions.BG", value: "false", note: "no BG" }])).status, 200);
  await release();
  assert.equal((await patch([{ field: "business_model", value: "b2b", note: "employers only" }])).status, 200);
  await release();
  const fields = getAudit(db, audit_id)!.overrides.map((o) => o.field).sort();
  assert.deepEqual(fields, ["business_model", "jurisdictions.BG"], "the first approved override is kept");
  assert.equal((await patch([{ field: "minors", value: "no", note: "" }], { replace: true })).status, 200);
  await release();
  assert.deepEqual(getAudit(db, audit_id)!.overrides.map((o) => o.field), ["minors"], "replace:true replaces the list");
});

test("reviews: grade findings inside an audit; latest grade per finding; stored as human scores on the audit trace", async () => {
  const { app, release, db } = setup();
  const { audit_id } = (await (await post(app, { source: { kind: "path", value: MINI } })).json()) as { audit_id: string };
  await release();
  const { startTrace, listTraces, getTrace } = await import("../src/store/traces.ts");
  startTrace(db, { name: "audit", kind: "audit", audit_id, metadata: {} });
  const review = (fid: string, body: unknown) => app.request(`/api/audits/${audit_id}/findings/${fid}/review`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const r1 = await review("F-001", { verdict: "wrong", note: "BG not served" });
  assert.equal(r1.status, 201);
  const b1 = (await r1.json()) as { finding_id: string; verdict: string; note: string; created_at: string };
  assert.equal(b1.verdict, "wrong");
  await review("F-001", { verdict: "right", note: null });
  assert.equal((await review("F-404", { verdict: "right" })).status, 404, "unknown finding");
  assert.equal((await review("F-001", { verdict: "maybe" })).status, 400, "bad verdict");
  const list = (await (await app.request(`/api/audits/${audit_id}/reviews`)).json()) as Array<{ finding_id: string; verdict: string; fingerprint: string }>;
  assert.equal(list.length, 1, "latest per finding");
  assert.equal(list[0].verdict, "right");
  assert.ok(list[0].fingerprint);
  const trace = getTrace(db, listTraces(db, { audit_id, kind: "audit" })[0].id)!;
  assert.ok(trace.scores.some((s) => s.name === "human.verdict" && s.source === "human" && s.finding_id === "F-001"));
  const ag = (await (await app.request("/api/eval/agreement")).json()) as { audit_reviews: { n: number; right: number; wrong: number; precision: number } };
  assert.deepEqual({ n: ag.audit_reviews.n, right: ag.audit_reviews.right, wrong: ag.audit_reviews.wrong, precision: ag.audit_reviews.precision }, { n: 1, right: 1, wrong: 0, precision: 1 });
});
