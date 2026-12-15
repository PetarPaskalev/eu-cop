import { test } from "node:test";
import assert from "node:assert/strict";
import { openDb } from "../src/store/db.ts";
import { startTrace, startObservation, endObservation, addScore, getTrace, listTraces, costUsd } from "../src/store/traces.ts";
import { createAudit, getAudit, updateAudit, addRevision, listAudits } from "../src/store/audits.ts";
import {
  upsertDataset, listDatasets, createExperiment, addExperimentItem, finishExperiment, getExperiment, listExperiments,
  enqueueAnnotation, listAnnotationQueue, saveAnnotation,
} from "../src/store/eval.ts";

test("store: a trace with nested observations and a score round-trips", () => {
  const db = openDb(":memory:");
  const tr = startTrace(db, { name: "audit hireflow", kind: "audit", audit_id: "a1", metadata: { repo: "demo" } });
  const span = startObservation(db, tr.id, { type: "span", name: "stage1" });
  const gen = startObservation(db, tr.id, { type: "generation", name: "savant", parent_id: span.id, input: { task: "t" } });
  endObservation(db, gen.id, {
    output: { ok: true }, model: "subq-savant-1.4", prompt_version: "abc",
    usage: { prompt_tokens: 1000, cached_tokens: 900, completion_tokens: 50, reasoning_tokens: 10 }, latency_ms: 1234,
  });
  endObservation(db, span.id, { latency_ms: 1300 });
  addScore(db, { trace_id: tr.id, observation_id: gen.id, name: "citation_validity", value: 0.9, data_type: "numeric", source: "deterministic" });
  const full = getTrace(db, tr.id)!;
  assert.equal(full.observations.length, 2);
  const g = full.observations.find((o) => o.name === "savant")!;
  assert.equal(g.parent_id, span.id);
  assert.equal(g.usage!.cached_tokens, 900);
  assert.ok(g.cost_usd! > 0);
  assert.deepEqual(g.output, { ok: true });
  assert.equal(full.scores[0].value, 0.9);
  assert.deepEqual(full.metadata, { repo: "demo" });
});

test("store: cost uses uncached 0.10, cached 0.01, output 0.50 USD per 1M tokens", () => {
  const c = costUsd({ prompt_tokens: 1_000_000, cached_tokens: 800_000, completion_tokens: 10_000, reasoning_tokens: 0 });
  assert.ok(Math.abs(c - 0.033) < 1e-9, `got ${c}`);
});

test("store: listTraces filters by audit_id and kind", () => {
  const db = openDb(":memory:");
  startTrace(db, { name: "x", kind: "audit", audit_id: "a1", metadata: {} });
  startTrace(db, { name: "y", kind: "chat", audit_id: "a1", metadata: {} });
  startTrace(db, { name: "z", kind: "audit", audit_id: "a2", metadata: {} });
  assert.equal(listTraces(db, { audit_id: "a1" }).length, 2);
  assert.equal(listTraces(db, { audit_id: "a1", kind: "chat" }).length, 1);
});

test("store: audits are created queued, updated, and revisions increment", () => {
  const db = openDb(":memory:");
  const a = createAudit(db, { kind: "path", value: "demo/hireflow" });
  assert.equal(a.status, "queued");
  assert.equal(a.revision, 1);
  assert.match(a.disclaimer, /Not legal advice/);
  updateAudit(db, a.id, { status: "stage1", stage: "stage1" });
  assert.equal(getAudit(db, a.id)!.status, "stage1");
  const r2 = addRevision(db, a.id, { profile: null, findings: [], overrides: [{ field: "jurisdictions.BG", value: "false", note: "we don't serve BG" }] });
  assert.equal(r2.revision, 2);
  assert.equal(getAudit(db, a.id)!.overrides[0].field, "jurisdictions.BG");
  assert.equal(listAudits(db).length, 1);
});

test("store: experiments, items, aggregates and annotation queue round-trip", () => {
  const db = openDb(":memory:");
  upsertDataset(db, { id: "hireflow", name: "HireFlow", items: [] });
  assert.equal(listDatasets(db)[0].id, "hireflow");
  const ex = createExperiment(db, { dataset_id: "hireflow", target: "auditor", prompt_version: "p1" });
  addExperimentItem(db, { experiment_id: ex.id, item_id: "base", trace_id: "t1", output: { findings: [] }, scores: { f1: 0.5 } });
  finishExperiment(db, ex.id, { f1: 0.5 });
  const got = getExperiment(db, ex.id)!;
  assert.equal(got.status, "done");
  assert.equal(got.aggregate.f1, 0.5);
  assert.equal(got.items.length, 1);
  assert.equal(listExperiments(db).length, 1);
  const q = enqueueAnnotation(db, { experiment_id: ex.id, trace_id: "t1", finding_id: "F-1", finding: { title: "x" } });
  assert.equal(listAnnotationQueue(db).length, 1);
  saveAnnotation(db, { queue_id: q.id, label: "agree", rubric: { evidence: 5 }, comment: "ok" });
  assert.equal(listAnnotationQueue(db).length, 0, "annotated items leave the pending queue");
});

test("store: SQLite waits for other writers instead of failing (busy_timeout)", () => {
  const db = openDb(":memory:");
  const r = db.prepare("pragma busy_timeout").get() as Record<string, number>;
  assert.ok(Object.values(r)[0] >= 5000);
});
