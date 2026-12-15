import { test } from "node:test";
import assert from "node:assert/strict";
import { unzipSync, strFromU8 } from "fflate";
import { toSarif } from "../src/emit/sarif.ts";
import { toMarkdown } from "../src/emit/markdown.ts";
import { toReview, fingerprint } from "../src/emit/review.ts";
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

test("review: sticky summary leads with the SubQ context number; inline comments carry a fingerprint marker", () => {
  const withCtx = { ...audit, meta: { ...audit.meta, context: { code: 1_440_000, law: 1_430_000, total: 2_870_000 } } };
  const r = toReview(withCtx, { changedFiles: ["app/chat.tsx"], previousFingerprints: [] });
  assert.ok(r.body.startsWith("<!-- eu-cop:summary -->"));
  const lead = r.body.split("\n").find((l) => l.trim() && !l.startsWith("<!--"))!;
  assert.match(lead, /Read ≈2\.87M tokens \(1\.44M code \+ 1\.43M law\) in one SubQ Savant request/);
  assert.match(r.comments[0].body, new RegExp(`<!-- eu-cop:fp=${fingerprint(f1)} -->`));
});

test("markdown: leads with the SubQ context number when known", () => {
  const md = toMarkdown({ ...audit, meta: { ...audit.meta, context: { code: 70_000, law: 1_430_000, total: 1_500_000 } } });
  assert.match(md.split("\n").slice(0, 6).join("\n"), /Read ≈1\.50M tokens \(70k code \+ 1\.43M law\) in one SubQ Savant request/);
});
