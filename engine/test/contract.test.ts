import { test } from "node:test";
import assert from "node:assert/strict";
import { Finding, ApplicabilityProfile, AnswerKey, toStrictJsonSchema, DISCLAIMER } from "../src/contract.ts";

function walkObjects(node: unknown, visit: (o: Record<string, unknown>) => void): void {
  if (Array.isArray(node)) { node.forEach((n) => walkObjects(n, visit)); return; }
  if (node && typeof node === "object") {
    const o = node as Record<string, unknown>;
    if (o.type === "object") visit(o);
    for (const v of Object.values(o)) walkObjects(v, visit);
  }
}

for (const [name, schema] of [["Finding", Finding], ["ApplicabilityProfile", ApplicabilityProfile]] as const) {
  test(`contract: every object in toStrictJsonSchema(${name}) has additionalProperties:false and all properties required`, () => {
    const js = toStrictJsonSchema(schema);
    let count = 0;
    walkObjects(js, (o) => {
      count++;
      assert.equal(o.additionalProperties, false, "additionalProperties must be false");
      const props = Object.keys((o.properties as object) ?? {});
      assert.deepEqual([...(o.required as string[] ?? [])].sort(), props.sort(), "every property required");
    });
    assert.ok(count > 3, "schema should contain nested objects");
  });
}

const frontendExample = {
  id: "F-012",
  title: "Age gate below Bulgarian age of digital consent",
  severity: "high",
  jurisdictions: ["NL", "BG"],
  applies_because: "NL users detected (locales/nl.json:1) + B2C signup (app/signup/page.tsx:42)",
  chain: {
    evidence: [{ file: "app/signup/page.tsx", line_start: 42, line_end: 44, snippet: "if (age < 13) return reject()" }],
    applicability: { profile_fields: ["jurisdictions.BG", "minors"], explanation: "BG candidates can sign up; consent-based processing" },
    provisions: [{ law_id: "bg-zzld", article: "чл. 25в", quote: "лице, ненавършило 14 години", quote_en: "a person under 14 years", layer: "national", status: "in_force", url: "https://www.parliament.bg/" }],
    finding: "The age gate admits 13-year-olds on the basis of their own consent.",
    fix: { description: "Raise the gate to 14 for BG users or obtain parental consent.", patch: null },
  },
  citation_check: { evidence_ok: true, quotes_ok: true, draft_only: false },
  confidence: 0.8,
};

test("contract: Finding parses the frontend example", () => {
  const parsed = Finding.parse(frontendExample);
  assert.equal(parsed.chain.provisions[0].article, "чл. 25в");
});

test("contract: Finding rejects an unknown severity", () => {
  assert.throws(() => Finding.parse({ ...frontendExample, severity: "urgent" }));
});

test("contract: AnswerKey requires the canary field", () => {
  assert.throws(() => AnswerKey.parse({ variant: "base" }));
});

test('contract: DISCLAIMER contains "Not legal advice"', () => {
  assert.match(DISCLAIMER, /Not legal advice/);
});
