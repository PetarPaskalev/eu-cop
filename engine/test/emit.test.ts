import { test } from "node:test";
import assert from "node:assert/strict";
import { unzipSync, strFromU8 } from "fflate";
import { toSarif } from "../src/emit/sarif.ts";
import { toMarkdown } from "../src/emit/markdown.ts";
import { toReview, fingerprint, parseState, changedLinesFromPatch } from "../src/emit/review.ts";
import { toVault } from "../src/emit/vault.ts";
import { toCanvas } from "../src/emit/canvas.ts";
import type { AuditOutput } from "../src/emit/types.ts";
import type { Finding } from "../src/contract.ts";

const f1: Finding = {
  id: "F-001", title: "Chatbot does not disclose it is an AI", severity: "high", jurisdictions: ["NL", "BG"],
  applies_because: "Applies because: candidates chat with Hiro (app/chat.tsx:10)",
  chain: {
    evidence: [{ file: "app/chat.tsx", line_start: 10, line_end: 12, snippet: "<Hiro greeting='Hi, I am Hiro' />" }],
    applicability: { profile_fields: ["ai_features.hiro"], explanation: "natural persons interact with it" },
    provisions: [{ law_id: "ai-act", article: "Art. 50", quote: "natural persons concerned are informed", quote_en: null, layer: "eu", status: "in_force", url: "https://eur-lex.europa.eu/eli/reg/2024/1689/oj" }],
    finding: "No AI disclosure.", fix: { description: "Show 'Hiro is an AI assistant' before the first message.", patch: null },
  },
  citation_check: { evidence_ok: true, quotes_ok: true, draft_only: false }, confidence: 0.9,
};
const f2: Finding = {
  ...f1, id: "F-002", title: "Countdown banner may be a dark pattern", severity: "medium", jurisdictions: ["NL"],
  chain: {
    ...f1.chain,
    evidence: [{ file: "app/premium/page.tsx", line_start: 5, line_end: 5, snippet: "<Countdown />" }],
    provisions: [{ law_id: "digital-fairness-act-com-2026-1100-draft", article: "Article 5", quote: "x", quote_en: null, layer: "eu", status: "draft", url: "" }],
  },
  citation_check: { evidence_ok: true, quotes_ok: false, draft_only: true }, confidence: 0.5,
};
const audit: AuditOutput = {
  profile: {
    jurisdictions: [{ code: "NL", confidence: 0.9, evidence: [], reasoning: "nl locale" }, { code: "BG", confidence: 0.8, evidence: [], reasoning: "bg locale" }],
    business_model: { value: "both", confidence: 0.7, evidence: [], reasoning: "employers + candidates" },
    minors: { value: "possible", age_gates: [], confidence: 0.6, evidence: [], reasoning: "student jobs" },
    ai_features: [], gdpr_roles: [], conflicts: [], overrides: [],
  },
  findings: [f1, f2],
  meta: { repo: "hireflow", corpus_version: "cv1", prompt_version: "pv1", model: "subq-savant-1.4", est_tokens: 900_000, usage: { prompt_tokens: 900_000, cached_tokens: 850_000, completion_tokens: 20_000, reasoning_tokens: 5000, latency_ms: 60000, cost_usd: 0.0235 } },
};

test("sarif: 2.1.0, EU Cop driver, one rule per provision, locations and levels", () => {
  const s = toSarif(audit) as any;
  assert.equal(s.version, "2.1.0");
  const run = s.runs[0];
  assert.equal(run.tool.driver.name, "EU Cop");
  assert.equal(run.tool.driver.rules.length, 2);
  assert.equal(run.results[0].locations[0].physicalLocation.region.startLine, 10);
  assert.equal(run.results[0].locations[0].physicalLocation.artifactLocation.uri, "app/chat.tsx");
  assert.equal(run.results[0].level, "error");
  assert.equal(run.results[1].level, "warning");
  assert.ok(run.results[0].partialFingerprints);
  assert.match(JSON.stringify(s), /Not legal advice/);
});

test("markdown: disclaimer, profile table, DRAFT label and unverified badge", () => {
  const md = toMarkdown(audit);
  assert.match(md, /Not legal advice/);
  assert.match(md, /\| NL \|/);
  assert.match(md, /DRAFT/);
  assert.match(md, /unverified/i);
  assert.match(md, /850,000 cached/);
});

test("review: comments only on changed files and only for findings not seen before", () => {
  const r1 = toReview(audit, { changedFiles: ["app/chat.tsx"], previousFingerprints: [] });
  assert.equal(r1.comments.length, 1);
  assert.equal(r1.comments[0].path, "app/chat.tsx");
  assert.equal(r1.comments[0].line, 12);
  assert.match(r1.body, /Not legal advice/);
  const r2 = toReview(audit, { changedFiles: ["app/chat.tsx", "app/premium/page.tsx"], previousFingerprints: [fingerprint(f1)] });
  assert.deepEqual(r2.comments.map((c) => c.path), ["app/premium/page.tsx"]);
});

test("review: fingerprint ignores ids and wording", () => {
  assert.equal(fingerprint(f1), fingerprint({ ...f1, id: "F-099", title: "other words" }));
  assert.notEqual(fingerprint(f1), fingerprint(f2));
});

test("vault: Obsidian notes with wikilinks to provisions, profile and a disclaimer README", () => {
  const files = unzipSync(toVault(audit));
  const names = Object.keys(files);
  assert.ok(names.includes("Findings/F-001.md"));
  assert.ok(names.includes("Profile.md"));
  assert.ok(names.includes("README.md"));
  const note = strFromU8(files["Findings/F-001.md"]);
  assert.match(note, /\[\[Provisions\/ai-act Art\. 50\]\]/);
  assert.match(note, /\[\[Files\/app\/chat\.tsx\]\]/);
  assert.match(note, /\[\[Jurisdictions\/BG\]\]/);
  assert.match(strFromU8(files["README.md"]), /Not legal advice/);
  assert.ok(names.some((n) => n.startsWith("Provisions/ai-act Art. 50")));
});

test("canvas: JSON Canvas 1.0 with valid edges and node types", () => {
  const c = toCanvas(audit) as { nodes: Array<{ id: string; type: string }>; edges: Array<{ fromNode: string; toNode: string }> };
  const ids = new Set(c.nodes.map((n) => n.id));
  assert.equal(ids.size, c.nodes.length, "unique node ids");
  for (const e of c.edges) assert.ok(ids.has(e.fromNode) && ids.has(e.toNode), "edge endpoints exist");
  for (const n of c.nodes) assert.ok(["text", "file", "link", "group"].includes(n.type));
  assert.ok(c.edges.length >= 8, "evidence → applicability → provision → finding → fix per finding");
});

test("markdown: leads with the SubQ context number when known", () => {
  const md = toMarkdown({ ...audit, meta: { ...audit.meta, context: { code: 70_000, law: 1_430_000, total: 1_500_000 } } });
  assert.match(md.split("\n").slice(0, 6).join("\n"), /Read ≈1\.50M tokens \(70k code \+ 1\.43M law\) in one SubQ Savant request/);
});

const withCtx = { ...audit, meta: { ...audit.meta, context: { code: 1_440_000, law: 1_430_000, total: 2_870_000 }, law_names: { "ai-act": "AI Act" } } };

test("review v2: summary header, SubQ line with commit, table of new findings, hidden state, and a clean variant", () => {
  const r = toReview(withCtx, { changedFiles: ["app/chat.tsx", "app/premium/page.tsx"], previousFingerprints: [], commit: "a1b2c3d4e5", minutes: 5 });
  const lines = r.body.split("\n");
  assert.equal(lines[0], "<!-- eu-cop:summary -->");
  assert.match(r.body, /### EU Cop: 2 new findings/);
  assert.match(r.body, /Read \*\*2\.87M tokens\*\* \(1\.44M code \+ 1\.43M law\) in one SubQ Savant request · \$0\.02\d · 94% from cache · 5 min · commit a1b2c3d/);
  assert.match(r.body, /\| 🔴 High \| Chatbot does not disclose it is an AI \| AI Act Art\. 50 \| `app\/chat\.tsx:10` \|/);
  assert.match(r.body, /Not legal advice/);
  const state = parseState(r.body)!;
  assert.deepEqual(Object.keys(state.findings).sort(), [fingerprint(f1), fingerprint(f2)].sort());
  const clean = toReview({ ...withCtx, findings: [] }, { changedFiles: [], previousFingerprints: [], commit: "abc1234" });
  assert.match(clean.body, /### EU Cop: no new findings/);
  assert.equal(clean.check.conclusion, "success");
});

test("review v2: resolved findings come from the previous state and keep their thread id; unchanged ones are folded", () => {
  const first = toReview(withCtx, { changedFiles: ["app/chat.tsx"], previousFingerprints: [] });
  const prev = parseState(first.body)!;
  prev.findings[fingerprint(f1)].comment_id = 42;
  const second = toReview({ ...withCtx, findings: [f2] }, { changedFiles: ["app/premium/page.tsx"], previous: prev });
  assert.match(second.body, /### EU Cop: no new findings, 1 resolved/);
  assert.match(second.body, /✅ Resolved \| Chatbot does not disclose it is an AI/);
  assert.match(second.body, /<details><summary>1 earlier finding, unchanged<\/summary>/);
  assert.deepEqual(second.resolved, [{ fp: fingerprint(f1), comment_id: 42 }]);
  assert.equal(second.comments.length, 0, "known findings are not re-posted");
});

test("review v2: inline comments only on changed lines, severity-sorted, capped at 20, in the spec format", () => {
  const many = Array.from({ length: 25 }, (_, i) => ({ ...f2, id: `F-${i}`, severity: (i === 3 ? "critical" : "medium") as Finding["severity"], citation_check: { ...f2.citation_check, draft_only: false },
    chain: { ...f2.chain, evidence: [{ file: "app/premium/page.tsx", line_start: 5 + i, line_end: 5 + i, snippet: "x" }], provisions: [{ ...f1.chain.provisions[0], article: `Art. ${i + 1}` }] } }));
  const changed = new Map([["app/premium/page.tsx", new Set(Array.from({ length: 40 }, (_, i) => i + 1))]]);
  const r = toReview({ ...withCtx, findings: many }, { changedFiles: ["app/premium/page.tsx"], changedLines: changed, previousFingerprints: [] });
  assert.equal(r.comments.length, 20);
  assert.match(r.comments[0].body, /^🔴 \*\*Critical\*\* · AI Act Art\. 4\n/, "head names severity + first provision only");
  const c = toReview(withCtx, { changedFiles: ["app/chat.tsx"], changedLines: new Map([["app/chat.tsx", new Set([11])]]), previousFingerprints: [] }).comments[0];
  assert.match(c.body, /\*\*Chatbot does not disclose it is an AI\*\*/);
  assert.match(c.body, /> "natural persons concerned are informed/);
  assert.match(c.body, /<details><summary>Why it applies · evidence · prompt for an AI agent<\/summary>/);
  assert.match(c.body, /Quote and lines verified/);
  assert.match(c.body, new RegExp(`<!-- eu-cop:fp=${fingerprint(f1)} -->`));
  const off = toReview(withCtx, { changedFiles: ["app/chat.tsx"], changedLines: new Map([["app/chat.tsx", new Set([99])]]), previousFingerprints: [] });
  assert.equal(off.comments.length, 0, "lines outside the diff stay in the summary only");
});

test("review v2: check-run gate — failure for a high finding in scope, neutral for lower or draft-only, success when none", () => {
  assert.equal(toReview(withCtx, { changedFiles: [], previousFingerprints: [] }).check.conclusion, "failure");
  const medium = { ...f1, severity: "medium" as const };
  assert.equal(toReview({ ...withCtx, findings: [medium] }, { changedFiles: [], previousFingerprints: [] }).check.conclusion, "neutral");
  const draftHigh = { ...f2, severity: "high" as const };
  assert.equal(toReview({ ...withCtx, findings: [draftHigh] }, { changedFiles: [], previousFingerprints: [] }).check.conclusion, "neutral");
  assert.equal(toReview(withCtx, { changedFiles: [], previousFingerprints: [fingerprint(f1), fingerprint(f2)] }).check.conclusion, "failure", "already reported is not the same as fixed");
  assert.equal(toReview({ ...withCtx, findings: [] }, { changedFiles: [], previousFingerprints: [fingerprint(f1)] }).check.conclusion, "success");
  assert.equal(toReview(withCtx, { changedFiles: [], previousFingerprints: [], gateOn: "critical" }).check.conclusion, "neutral");
});

test("review v2: changedLinesFromPatch reads new-file line numbers from unified diff hunks", () => {
  const patch = "diff --git a/app/x.ts b/app/x.ts\n--- a/app/x.ts\n+++ b/app/x.ts\n@@ -1,3 +1,4 @@\n line1\n-old\n+new\n+added\n line3\n";
  const m = changedLinesFromPatch(patch);
  assert.deepEqual([...m.get("app/x.ts")!].sort(), [2, 3]);
});

test("review fix: the gate judges findings on the PR's changed lines on every push, not 'new since last push'", () => {
  const changed = new Map([["app/chat.tsx", new Set([11])]]);
  const first = toReview(withCtx, { changedFiles: ["app/chat.tsx"], changedLines: changed, previousFingerprints: [] });
  assert.equal(first.check.conclusion, "failure");
  const second = toReview(withCtx, { changedFiles: ["app/chat.tsx"], changedLines: changed, previous: parseState(first.body) });
  assert.equal(second.check.conclusion, "failure", "a re-push does not turn a live violation green");
  assert.equal(second.comments.length, 0, "but it is not commented again");
  const elsewhere = toReview(withCtx, { changedFiles: ["README.md"], changedLines: new Map([["README.md", new Set([1])]]), previousFingerprints: [] });
  assert.equal(elsewhere.check.conclusion, "success", "pre-existing debt outside the PR's lines does not block it");
  assert.match(elsewhere.body, /2 new findings/, "but it is still reported in the summary");
});

test("review fix: fingerprints normalise the article (Art. 13(1)(e) ≡ Art. 13 ≡ Article 13)", () => {
  const variant = (article: string) => ({ ...f1, chain: { ...f1.chain, provisions: [{ ...f1.chain.provisions[0], law_id: "gdpr", article }] } });
  assert.equal(fingerprint(variant("Art. 13(1)(e)")), fingerprint(variant("Art. 13")));
  assert.equal(fingerprint(variant("Article 13")), fingerprint(variant("Art. 13")));
  assert.notEqual(fingerprint(variant("Art. 14")), fingerprint(variant("Art. 13")));
});

test("review: inline comments are concise — one screen, details folded, evidence chain shown", () => {
  const long = { ...f1, title: "x".repeat(120),
    chain: { ...f1.chain,
      evidence: [{ file: "app/chat.tsx", line_start: 10, line_end: 12, snippet: "a" }, { file: "lib/ai/hiro.ts", line_start: 26, line_end: 26, snippet: "b" }],
      provisions: [{ ...f1.chain.provisions[0], quote: "q ".repeat(200) }, { ...f1.chain.provisions[0], article: "Art. 113" }, { ...f1.chain.provisions[0], article: "Annex III" }] } };
  const c = toReview({ ...withCtx, findings: [long] }, { changedFiles: ["app/chat.tsx"], changedLines: new Map([["app/chat.tsx", new Set([11])]]), previousFingerprints: [] }).comments[0];
  const [head] = c.body.split("\n");
  assert.equal(head, "🔴 **High** · AI Act Art. 50");
  const visible = c.body.split("<details>")[0];
  assert.ok(visible.length < 700, `visible part ${visible.length} chars`);
  assert.match(visible, /\*\*x{79}…\*\*/, "title capped at 80 chars");
  assert.match(c.body, /<details><summary>Why it applies · evidence · prompt for an AI agent<\/summary>/);
  assert.match(c.body, /`app\/chat\.tsx:10-12` → `lib\/ai\/hiro\.ts:26`/);
  assert.match(c.body, /Also cites: AI Act Art\. 113, AI Act Annex III/);
  assert.match(c.body, /✓ Quote and lines verified · Not legal advice/);
});

test("review: the comment's one-sentence body starts with a capital letter", () => {
  const lower = { ...f1, chain: { ...f1.chain, finding: "this pull request switches on emotion inference. More text." } };
  const c = toReview({ ...withCtx, findings: [lower] }, { changedFiles: ["app/chat.tsx"], changedLines: new Map([["app/chat.tsx", new Set([11])]]), previousFingerprints: [] }).comments[0];
  assert.match(c.body, /\n\nThis pull request switches on emotion inference\.\n\n/);
});

test("review: PR scope uses the PRIMARY evidence — a finding that merely also cites a changed line elsewhere is not attributed to the PR", () => {
  const preexisting = { ...f1, severity: "medium" as const, chain: { ...f1.chain, evidence: [
    { file: "lib/ai/affect.ts", line_start: 22, line_end: 28, snippet: "x" },
    { file: "CHANGELOG.md", line_start: 4, line_end: 4, snippet: "signals stay off" },
  ] } };
  const r = toReview({ ...withCtx, findings: [preexisting] }, { changedFiles: ["CHANGELOG.md"], changedLines: new Map([["CHANGELOG.md", new Set([4])]]), previousFingerprints: [] });
  assert.equal(r.check.conclusion, "success", "not in the PR's scope");
  assert.equal(r.comments.length, 0, "no inline comment on the changelog line");
  const introduced = { ...preexisting, chain: { ...preexisting.chain, evidence: [preexisting.chain.evidence[1], preexisting.chain.evidence[0]] } };
  const r2 = toReview({ ...withCtx, findings: [introduced] }, { changedFiles: ["CHANGELOG.md"], changedLines: new Map([["CHANGELOG.md", new Set([4])]]), previousFingerprints: [] });
  assert.equal(r2.check.conclusion, "neutral");
  assert.match(r2.comments[0].body, /Prompt for an AI agent: In CHANGELOG\.md around line 4: /);
});

test("review: only findings the PR introduced can be 'Resolved'; other missing findings are 'not reported this run'", () => {
  const inPr = f1; // primary evidence app/chat.tsx:10-12
  const preexisting = { ...f2, chain: { ...f2.chain, evidence: [{ file: "app/premium/page.tsx", line_start: 5, line_end: 5, snippet: "x" }] } };
  const changed = new Map([["app/chat.tsx", new Set([11])]]);
  const first = toReview({ ...withCtx, findings: [inPr, preexisting] }, { changedFiles: ["app/chat.tsx"], changedLines: changed, previousFingerprints: [] });
  const prev = parseState(first.body)!;
  assert.equal(prev.findings[fingerprint(inPr)].in_scope, true);
  assert.equal(prev.findings[fingerprint(preexisting)].in_scope, false);
  prev.findings[fingerprint(inPr)].comment_id = 7;
  const next = toReview({ ...withCtx, findings: [] }, { changedFiles: ["CHANGELOG.md"], changedLines: new Map([["CHANGELOG.md", new Set([4])]]), previous: prev });
  assert.match(next.body, /### EU Cop: no new findings, 1 resolved/);
  assert.match(next.body, /✅ Resolved \| Chatbot does not disclose it is an AI/);
  assert.ok(!/✅ Resolved \| Countdown banner/.test(next.body), "a pre-existing finding that simply wasn't reported is not 'resolved'");
  assert.match(next.body, /<details><summary>1 earlier finding not reported this run \(not marked fixed\)<\/summary>/);
  assert.deepEqual(next.resolved, [{ fp: fingerprint(inPr), comment_id: 7 }]);
});
