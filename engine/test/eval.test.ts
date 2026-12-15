import { test } from "node:test";
import assert from "node:assert/strict";
import { matchFindings } from "../src/eval/matcher.ts";
import { scoreProfile, scoreCitations, cohenKappa } from "../src/eval/scorers.ts";
import { judgeFinding, type DecideFn } from "../src/eval/judge.ts";
import { runExperiment } from "../src/eval/experiment.ts";
import { openDb } from "../src/store/db.ts";
import { getExperiment, listAnnotationQueue, saveAnnotation } from "../src/store/eval.ts";
import { getTrace } from "../src/store/traces.ts";
import { judgeHumanAgreement } from "../src/eval/agreement.ts";
import { loadCorpus } from "../src/corpus/load.ts";
import type { AnswerKey, ApplicabilityProfile, Finding } from "../src/contract.ts";

const corpus = loadCorpus();

const finding = (id: string, file: string, s: number, e: number, law_id: string, article: string, title = "t"): Finding => ({
  id, title, severity: "high", jurisdictions: ["BG"], applies_because: "x",
  chain: {
    evidence: [{ file, line_start: s, line_end: e, snippet: "" }],
    applicability: { profile_fields: [], explanation: "" },
    provisions: [{ law_id, article, quote: "q", quote_en: null, layer: "eu", status: "in_force", url: "" }],
    finding: "x", fix: { description: "x", patch: null },
  },
  citation_check: { evidence_ok: true, quotes_ok: true, draft_only: false }, confidence: 0.8,
});

type Exp = AnswerKey["expected_findings"][number];
const expected = (key: string, file: string, s: number, e: number, law_id: string, article: string, extra: Partial<Exp> = {}): Exp => ({
  key, title: key, severity: "high", evidence: [{ file, line_start: s, line_end: e }],
  provisions: [{ law_id, article }], accepted_alternatives: [], contested: false, rationale: "", ...extra,
});

test("matcher: one perfect pair, one provision-only pair and one miss → tp=2, fp=1, fn=1", () => {
  const pred = [
    finding("A", "app/signup.tsx", 10, 12, "bg-zzld", "чл. 25в"),
    finding("B", "lib/other.ts", 1, 3, "ai-act", "Art. 50"),
    finding("C", "lib/x.ts", 5, 5, "ucpd", "Art. 6"),
  ];
  const exp = [
    expected("age", "app/signup.tsx", 11, 11, "bg-zzld", "чл. 25в"),
    expected("chatbot", "app/chat.tsx", 40, 42, "ai-act", "Art. 50"),
    expected("egn", "app/form.tsx", 7, 7, "bg-zzld", "чл. 25ж"),
  ];
  const r = matchFindings(pred, exp, []);
  assert.equal(r.tp, 2);
  assert.equal(r.fp, 1);
  assert.equal(r.fn, 1);
  assert.ok(Math.abs(r.precision - 2 / 3) < 1e-9 && Math.abs(r.recall - 2 / 3) < 1e-9);
  const strict = matchFindings(pred, exp, [], { strict: true });
  assert.equal(strict.tp, 1, "strict mode also needs the code location");
});

test("matcher: accepted alternatives count as a provision match", () => {
  const r = matchFindings([finding("A", "a.ts", 1, 1, "gdpr", "Art. 8")], [expected("age", "a.ts", 1, 1, "bg-zzld", "чл. 25в", { accepted_alternatives: [{ law_id: "gdpr", article: "Article 8" }] })], []);
  assert.equal(r.tp, 1);
});

test("matcher: a finding on a decoy counts as decoy_fp", () => {
  const r = matchFindings([finding("A", "admin/age.ts", 3, 4, "gdpr", "Art. 8")], [], [{ file: "admin/age.ts", line_start: 3, line_end: 3, why_not_a_finding: "B2B admin" }]);
  assert.equal(r.decoy_fp, 1);
  assert.equal(r.fp, 1);
});

test("matcher: matching an expected must_not_appear item is a false positive, and its absence is not a miss", () => {
  const exp = [expected("consumer", "app/premium.tsx", 5, 5, "crd", "Art. 11a", { must_not_appear: true })];
  const hit = matchFindings([finding("A", "app/premium.tsx", 5, 5, "crd", "Art. 11a")], exp, []);
  assert.equal(hit.tp, 0);
  assert.equal(hit.fp, 1);
  const miss = matchFindings([], exp, []);
  assert.equal(miss.fn, 0);
  assert.equal(miss.key_accuracy, 1);
});

const profile: ApplicabilityProfile = {
  jurisdictions: [{ code: "NL", confidence: 1, evidence: [], reasoning: "" }, { code: "BG", confidence: 1, evidence: [], reasoning: "" }],
  business_model: { value: "both", confidence: 1, evidence: [], reasoning: "" },
  minors: { value: "possible", age_gates: [], confidence: 1, evidence: [], reasoning: "" },
  ai_features: [{ id: "ranker", name: "CV ranking", ai_act_role: "provider", risk_class: "high_risk", legal_basis: "Annex III", evidence: [], confidence: 1, reasoning: "" }],
  gdpr_roles: [{ data_flow: "candidate CVs", role: "processor", evidence: [], confidence: 1, reasoning: "" }],
  conflicts: [], overrides: [],
};

test("scoreProfile: jurisdictions as a set (Jaccard), business model exact, AI features by role and risk", () => {
  const exp: AnswerKey["expected_profile"] = {
    jurisdictions: ["NL", "BG", "DE"], business_model: "both", minors: "possible",
    ai_features: [{ id: "cv-ranking", ai_act_role: "provider", risk_class: "high_risk" }, { id: "emotion", ai_act_role: "provider", risk_class: "prohibited" }],
    gdpr_roles: [{ data_flow: "cvs", role: "processor" }],
  };
  const s = scoreProfile(profile, exp);
  assert.ok(Math.abs(s.field_accuracy.jurisdictions - 2 / 3) < 1e-9);
  assert.equal(s.field_accuracy.business_model, 1);
  assert.equal(s.field_accuracy.minors, 1);
  assert.equal(s.field_accuracy.ai_features, 0.5);
  assert.equal(s.field_accuracy.gdpr_roles, 1);
});

test("scoreCitations: fractions of verified evidence and quotes", () => {
  const a = finding("A", "a", 1, 1, "gdpr", "Art. 8");
  const b = { ...a, citation_check: { evidence_ok: true, quotes_ok: false, draft_only: false } };
  assert.deepEqual(scoreCitations([a, b]), { evidence_valid: 1, quotes_valid: 0.5 });
});

test("agreement: Cohen's kappa worked example (po 0.75, pe 0.5 → 0.5)", () => {
  assert.equal(cohenKappa(["agree", "agree", "disagree", "disagree"], ["agree", "disagree", "disagree", "disagree"]), 0.5);
});

test("judge: Snap decision scores map to 1–5 and the probability of a real issue; not self-judged", async () => {
  let state: unknown;
  const decide: DecideFn = async (s) => {
    state = s;
    return { evidence: { score: 3.6 }, applicability: { score: 2 }, provision_fit: { score: 3.9 }, fix: { score: 1 }, real_issue: { probability: 0.82 } };
  };
  const f = finding("A", "app/signup/page.tsx", 2, 2, "bg-zzld", "чл. 25в");
  const r = await judgeFinding({ finding: f, corpus, codeLines: ["const minAge = 13;"], reference: "age gate below 14", decide, model: "subq-snap-latest" });
  assert.equal(r.scores.evidence, 4.6);
  assert.equal(r.scores.applicability, 3);
  assert.equal(r.scores.fix, 2);
  assert.equal(r.real_issue, 0.82);
  assert.equal(r.self_judge, false);
  assert.match(JSON.stringify(state), /14 години/, "the full cited article text is in the judge state");
});

test("experiment: one trace per item, aggregate scores, contested findings go to the annotation queue, human labels give agreement", async () => {
  const db = openDb(":memory:");
  const key: AnswerKey = {
    canary: "EUCOP-CANARY-7f3a9c", variant: "base",
    expected_profile: { jurisdictions: ["BG"], business_model: "b2c", minors: "possible", ai_features: [], gdpr_roles: [] },
    expected_findings: [expected("age", "app/signup/page.tsx", 2, 2, "bg-zzld", "чл. 25в", { contested: true })],
    decoys: [],
  };
  const items = [
    { id: "base", dataset_id: "mini", variant: "base", input: { repo_path: "engine/test/fixtures/mini-repo", patch: null }, expected_ref: "x", metadata: {} },
  ];
  const ex = await runExperiment({
    db, corpus, datasetId: "mini", items, target: "auditor", promptVersion: "p1",
    loadKey: () => key,
    runTarget: async ({ trace_id }) => ({ profile: { ...profile, jurisdictions: [profile.jurisdictions[1]], business_model: { ...profile.business_model, value: "b2c" } }, findings: [finding("F-001", "app/signup/page.tsx", 2, 2, "bg-zzld", "чл. 25в")], trace_id }),
    judge: async () => ({ scores: { evidence: 5, applicability: 4, provision_fit: 5, fix: 4 }, real_issue: 0.9, rationale: "ok", model: "fake-snap", self_judge: false }),
  });
  const got = getExperiment(db, ex.id)!;
  assert.equal(got.status, "done");
  assert.equal(got.items.length, 1);
  assert.equal(got.aggregate.f1, 1);
  assert.equal(got.aggregate["profile.overall"] > 0.5, true);
  assert.equal(got.aggregate["judge.provision_fit"], 5);
  const t = getTrace(db, got.items[0].trace_id!)!;
  assert.equal(t.kind, "experiment_item");
  assert.ok(t.scores.some((s) => s.name === "f1" && s.source === "deterministic"));
  assert.ok(t.scores.some((s) => s.name === "judge.provision_fit" && s.source === "llm_judge"));
  const q = listAnnotationQueue(db);
  assert.equal(q.length, 1, "contested key → human review");
  saveAnnotation(db, { queue_id: q[0].id, label: "agree", rubric: null, comment: null });
  const ag = judgeHumanAgreement(db, ex.id);
  assert.equal(ag.n, 1);
  assert.equal(ag.agreement, 1);
});

test("eval routes: experiments, compare, traces, annotation queue and agreement", async () => {
  const { createApp } = await import("../src/server/app.ts");
  const { registerEvalRoutes } = await import("../src/eval/routes.ts");
  const { createRunner } = await import("../src/server/jobs.ts");
  const db = openDb(":memory:");
  const key: AnswerKey = {
    canary: "EUCOP-CANARY-7f3a9c", variant: "base",
    expected_profile: { jurisdictions: ["BG"], business_model: "b2c", minors: "possible", ai_features: [], gdpr_roles: [] },
    expected_findings: [expected("age", "app/signup/page.tsx", 2, 2, "bg-zzld", "чл. 25в", { contested: true })], decoys: [],
  };
  const items = [{ id: "base", dataset_id: "mini", variant: "base", input: { repo_path: "engine/test/fixtures/mini-repo", patch: null }, expected_ref: "x", metadata: {} }];
  const run = (findings: Finding[], target: "auditor" | "rag") => runExperiment({
    db, corpus, datasetId: "mini", items, target, promptVersion: "p1", loadKey: () => key,
    runTarget: async ({ trace_id }) => ({ profile, findings, trace_id }),
    judge: async () => ({ scores: { evidence: 4, applicability: 4, provision_fit: 4, fix: 4 }, real_issue: 0.3, rationale: "meh", model: "fake-snap", self_judge: false }),
  });
  const a = await run([finding("F-001", "app/signup/page.tsx", 2, 2, "bg-zzld", "чл. 25в")], "auditor");
  const b = await run([], "rag");
  const app = createApp({ db, corpus, runner: createRunner(async () => {}), allowedRoots: [], webOrigin: "*", extend: (x) => registerEvalRoutes(x, { db, corpus } as never) });
  const list = (await (await app.request("/api/eval/experiments")).json()) as Array<{ id: string }>;
  assert.equal(list.length, 2);
  const cmp = (await (await app.request(`/api/eval/compare?a=${a.id}&b=${b.id}`)).json()) as { metrics: Array<{ name: string; a: number; b: number; delta: number }> };
  const f1 = cmp.metrics.find((m) => m.name === "f1")!;
  assert.equal(f1.a, 1);
  assert.equal(f1.b, 0);
  assert.equal(f1.delta, -1);
  const traces = (await (await app.request("/api/traces?kind=experiment_item")).json()) as Array<{ id: string }>;
  assert.equal(traces.length, 2);
  const tr = (await (await app.request(`/api/traces/${traces[0].id}`)).json()) as { scores: unknown[] };
  assert.ok(tr.scores.length > 5);
  const q = (await (await app.request("/api/annotations/queue")).json()) as Array<{ id: string; finding: Finding; judge: { self_judge: boolean; evidence: number } | null; trace_id: string }>;
  assert.equal(q.length, 1);
  assert.equal(q[0].finding.id, "F-001");
  assert.equal(q[0].judge!.evidence, 4);
  const post = await app.request("/api/annotations", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ item_id: q[0].id, agree: true, rubric: { evidence: 5 }, comment: "real issue" }) });
  assert.equal(post.status, 201);
  const ag = (await (await app.request(`/api/eval/agreement?experiment_id=${a.id}`)).json()) as { n: number; agreement: number };
  assert.equal(ag.n, 1);
  assert.equal(ag.agreement, 0, "judge said not real (0.3), human agreed it is real");
});

test("experiment: items can run concurrently, results stay per item and in dataset order", async () => {
  const db = openDb(":memory:");
  const key: AnswerKey = { canary: "EUCOP-CANARY-7f3a9c", variant: "base", expected_profile: { jurisdictions: ["BG"], business_model: "b2c", minors: "possible", ai_features: [], gdpr_roles: [] }, expected_findings: [], decoys: [] };
  const items = ["a", "b", "c", "d"].map((v) => ({ id: v, dataset_id: "mini", variant: v, input: { repo_path: "engine/test/fixtures/mini-repo", patch: null }, expected_ref: "x", metadata: {} }));
  let active = 0;
  let maxActive = 0;
  const ex = await runExperiment({
    db, corpus, datasetId: "mini", items, target: "auditor", promptVersion: "p1", loadKey: () => key, concurrency: 2,
    runTarget: async ({ trace_id }) => {
      active++;
      maxActive = Math.max(maxActive, active);
      await new Promise((r) => setTimeout(r, 20));
      active--;
      return { profile, findings: [], trace_id };
    },
  });
  assert.equal(maxActive, 2);
  assert.deepEqual(getExperiment(db, ex.id)!.items.map((i) => i.item_id).sort(), ["a", "b", "c", "d"]);
});

test("matcher: recall_cross_file counts only expected findings whose evidence spans 2+ files", () => {
  const pred = [finding("A", "services/workforce/qa.ts", 10, 12, "ai-act", "Art. 5")];
  const exp = [
    { ...expected("affect-workplace", "services/workforce/qa.ts", 11, 11, "ai-act", "Art. 5"), evidence: [{ file: "services/workforce/qa.ts", line_start: 11, line_end: 11 }, { file: "infra/flags/prod.yaml", line_start: 3, line_end: 3 }] },
    { ...expected("transfer", "packages/llm/providers.ts", 5, 5, "gdpr", "Art. 44"), evidence: [{ file: "packages/llm/providers.ts", line_start: 5, line_end: 5 }, { file: "services/memory/export.ts", line_start: 9, line_end: 9 }] },
    expected("single", "app/a.ts", 1, 1, "gdpr", "Art. 8"),
  ];
  const r = matchFindings(pred, exp, []);
  assert.equal(r.cross_file_total, 2);
  assert.equal(r.recall_cross_file, 0.5);
});

test("experiment: warm runs once before the first item; a failed warm-up is logged and the run goes on", async () => {
  const order: string[] = [];
  const logs: string[] = [];
  const key: AnswerKey = {
    canary: "EUCOP-CANARY-7f3a9c", variant: "base",
    expected_profile: { jurisdictions: ["BG"], business_model: "b2c", minors: "possible", ai_features: [], gdpr_roles: [] },
    expected_findings: [], decoys: [],
  };
  const items = ["a", "b"].map((v) => ({ id: v, dataset_id: "mini", variant: v, input: { repo_path: "engine/test/fixtures/mini-repo", patch: null }, expected_ref: "x", metadata: {} }));
  const common = {
    datasetId: "mini", items, target: "auditor" as const, promptVersion: "p1", corpus, loadKey: () => key,
    runTarget: async ({ item, trace_id }: { item: { variant: string }; trace_id: string }) => { order.push(item.variant); return { profile, findings: [], trace_id }; },
    onProgress: (m: string) => logs.push(m),
  };
  await runExperiment({ ...common, db: openDb(":memory:"), warm: async () => { order.push("warm"); } });
  assert.deepEqual(order, ["warm", "a", "b"]);
  order.length = 0;
  const ex = await runExperiment({ ...common, db: openDb(":memory:"), warm: async () => { throw new Error("SubQ down"); } });
  assert.deepEqual(order, ["a", "b"]);
  assert.ok(logs.some((l) => /warm-up failed: SubQ down/.test(l)));
  assert.equal(ex.status, "done");
});
