import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { normalize, verifyEvidence, verifyProvision, verifyFinding, checkFinding } from "../src/audit/verify.ts";
import { packRepo } from "../src/pack/pack.ts";
import { loadCorpus } from "../src/corpus/load.ts";
import type { FindingDraft, Provision } from "../src/contract.ts";

const corpus = loadCorpus();
const root = mkdtempSync(join(tmpdir(), "eucop-verify-"));
mkdirSync(join(root, "app/signup"), { recursive: true });
writeFileSync(join(root, "app/signup/page.tsx"), [
  "export default function Signup() {",
  "  const minAge = 13;",
  "  if (age < minAge) {",
  "    return reject();",
  "  }",
  "  return <Form />;",
  "}",
].join("\n") + "\n");
const pack = packRepo(root);

const prov = (p: Partial<Provision>): Provision => ({
  law_id: "bg-zzld", article: "чл. 25в", quote: "лице, ненавършило 14 години", quote_en: null,
  layer: "national", status: "in_force", url: "", ...p,
});

test("verify: normalize folds NFD, NBSP, soft hyphens, smart quotes, dashes and line prefixes", () => {
  assert.equal(normalize("Für Beschäf­tigte “x” –\n0012| y"), normalize('Für Beschäftigte "x" - y'));
});

test("verify: evidence with different indentation verifies", () => {
  assert.ok(verifyEvidence(pack, { file: "app/signup/page.tsx", line_start: 2, line_end: 3, snippet: "const minAge = 13;\nif (age < minAge) {" }));
});

test("verify: evidence off by one line still verifies within a ±2 line window", () => {
  assert.ok(verifyEvidence(pack, { file: "app/signup/page.tsx", line_start: 3, line_end: 3, snippet: "const minAge = 13;" }));
});

test("verify: evidence with an out-of-range line_end fails", () => {
  assert.equal(verifyEvidence(pack, { file: "app/signup/page.tsx", line_start: 2, line_end: 99, snippet: "const minAge = 13;" }), false);
});

test("verify: evidence whose snippet is not in the file fails", () => {
  assert.equal(verifyEvidence(pack, { file: "app/signup/page.tsx", line_start: 2, line_end: 2, snippet: "const minAge = 16;" }), false);
});

test("verify: evidence in an unknown file fails", () => {
  assert.equal(verifyEvidence(pack, { file: "app/nope.tsx", line_start: 1, line_end: 1, snippet: "" }), false);
});

test("verify: BG quote with NBSP, soft hyphen and smart quotes verifies against чл. 25в", () => {
  assert.deepEqual(verifyProvision(corpus, prov({ quote: "лице, ненавър­шило 14 години" })), { ok: true });
});

test("verify: DE quote with a decomposed umlaut verifies against § 26 BDSG", () => {
  const r = verifyProvision(corpus, prov({ law_id: "de-bdsg", article: "§ 26", quote: "für Zwecke des Beschäftigungsverhältnisses" }));
  assert.deepEqual(r, { ok: true });
});

test("verify: a quote shortened with an ellipsis verifies when every segment is in order", () => {
  assert.deepEqual(verifyProvision(corpus, prov({ quote: "лице, ненавършило 14 години … е законосъобразно само ако" })), { ok: true });
});

test('verify: the same BG quote with "16 години" fails with quote_not_found', () => {
  assert.deepEqual(verifyProvision(corpus, prov({ quote: "лице, ненавършило 16 години" })), { ok: false, reason: "quote_not_found" });
});

test("verify: a real quote cited under the wrong article fails with article_mismatch", () => {
  const r = verifyProvision(corpus, prov({ article: "чл. 1" }));
  assert.equal(r.ok, false);
  assert.equal(r.reason, "article_mismatch");
});

test("verify: unknown article and unknown law are reported", () => {
  assert.deepEqual(verifyProvision(corpus, prov({ article: "чл. 999" })), { ok: false, reason: "unknown_article" });
  assert.deepEqual(verifyProvision(corpus, prov({ law_id: "nope" })), { ok: false, reason: "unknown_law" });
});

const draft = (provisions: Provision[]): FindingDraft => ({
  id: "F-1", title: "t", severity: "high", jurisdictions: ["BG"], applies_because: "x",
  chain: {
    evidence: [{ file: "app/signup/page.tsx", line_start: 2, line_end: 2, snippet: "const minAge = 13;" }],
    applicability: { profile_fields: ["jurisdictions.BG"], explanation: "x" },
    provisions, finding: "x", fix: { description: "x", patch: null },
  },
  confidence: 0.8,
});

test("verify: verifyFinding sets citation_check and takes status/layer/url from the corpus, not the model", () => {
  const f = verifyFinding(pack, corpus, draft([prov({ status: "draft", layer: "eu", url: "made-up" })]));
  assert.deepEqual(f.citation_check, { evidence_ok: true, quotes_ok: true, draft_only: false, refs_ok: true });
  assert.equal(f.chain.provisions[0].status, "in_force");
  assert.equal(f.chain.provisions[0].layer, "national");
  assert.notEqual(f.chain.provisions[0].url, "made-up");
});

test("verify: a finding whose only provision is a draft law gets draft_only", () => {
  const dfa = corpus.laws.find((l) => l.id === "digital-fairness-act-com-2026-1100-draft")!;
  const firstKey = [...dfa.articles.keys()][0];
  const art = dfa.text.slice(dfa.articles.get(firstKey)!.start, dfa.articles.get(firstKey)!.end);
  const quote = art.split("\n").find((l) => l.trim().length > 40)!.trim().slice(0, 60);
  const f = verifyFinding(pack, corpus, draft([prov({ law_id: dfa.id, article: `Article ${firstKey}`, quote })]));
  assert.equal(f.citation_check.quotes_ok, true);
  assert.equal(f.citation_check.draft_only, true);
});

test("verify: a finding with no provisions is not quotes_ok", () => {
  assert.equal(verifyFinding(pack, corpus, draft([])).citation_check.quotes_ok, false);
});

test("verify: file:line references inside applies_because are checked (refs_ok)", () => {
  const ok = verifyFinding(pack, corpus, { ...draft([prov({})]), applies_because: "Applies because: signup at app/signup/page.tsx:2 (min age) and app/signup/page.tsx:3-4" });
  assert.equal(ok.citation_check.refs_ok, true);
  const badLine = verifyFinding(pack, corpus, { ...draft([prov({})]), applies_because: "Applies because: app/signup/page.tsx:99" });
  assert.equal(badLine.citation_check.refs_ok, false);
  const badFile = verifyFinding(pack, corpus, { ...draft([prov({})]), applies_because: "Applies because: locales/bg.json:1" });
  assert.equal(badFile.citation_check.refs_ok, false, "file not in this repo");
  const none = verifyFinding(pack, corpus, { ...draft([prov({})]), applies_because: "Applies because: Bulgarian users can sign up" });
  assert.equal(none.citation_check.refs_ok, true, "no references → nothing to fail");
  const { problems } = checkFinding(pack, corpus, { ...draft([prov({})]), applies_because: "x app/signup/page.tsx:99" });
  assert.ok(problems.some((p) => /applies_because/.test(p)));
});

test("review fix: provision url is a bare URL (the corpus field may carry OJ references after it)", () => {
  const f = verifyFinding(pack, corpus, { ...draft([prov({ law_id: "ai-act", article: "Art. 50", quote: "natural persons" })]) });
  const url = f.chain.provisions[0].url;
  assert.match(url, /^https?:\/\/\S+$/, url);
});
