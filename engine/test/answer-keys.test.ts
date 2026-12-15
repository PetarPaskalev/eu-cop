// Task 13: the HireFlow demo, its flip variants and the secret answer keys are internally consistent.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { z } from "zod";
import { REPO_ROOT } from "../src/env.ts";
import { AnswerKey, DatasetItem } from "../src/contract.ts";
import { loadCorpus, getLaw } from "../src/corpus/load.ts";
import { findArticle } from "../src/corpus/articles.ts";
import { packRepo, readLines, CANARY } from "../src/pack/pack.ts";
import { materializeItem } from "../src/eval/experiment.ts";

const corpus = loadCorpus();
const items = z.array(DatasetItem).parse(JSON.parse(readFileSync(resolve(REPO_ROOT, "eval/datasets/hireflow.json"), "utf8")));

test("hireflow: the dataset lists base plus four flip variants, each with an answer key", () => {
  assert.deepEqual(items.map((i) => i.variant).sort(), ["base", "emotion-flag-on", "no-bg-locale", "no-consumer-plan", "no-student-jobs"]);
  for (const i of items) assert.ok(existsSync(resolve(REPO_ROOT, i.expected_ref)), i.expected_ref);
});

test("hireflow: demo/ packs cleanly (no canary, no answer keys inside)", () => {
  const pack = packRepo(resolve(REPO_ROOT, "demo/hireflow"));
  assert.ok(pack.files.length >= 60, `${pack.files.length} files`);
  const r = spawnSync("grep", ["-rl", CANARY, resolve(REPO_ROOT, "demo")], { encoding: "utf8" });
  assert.equal(r.stdout.trim(), "", "canary must not appear under demo/");
});

for (const item of items) {
  test(`hireflow ${item.variant}: key parses, has the canary, evidence exists in the variant tree, provisions resolve`, () => {
    const key = AnswerKey.parse(JSON.parse(readFileSync(resolve(REPO_ROOT, item.expected_ref), "utf8")));
    assert.equal(key.variant, item.variant);
    const pack = packRepo(materializeItem(item)); // applies the patch → also proves it applies cleanly
    for (const f of key.expected_findings) {
      if (!f.must_not_appear) {
        for (const e of f.evidence) assert.ok(readLines(pack, e.file, e.line_start, e.line_end), `${f.key}: ${e.file}:${e.line_start}-${e.line_end} missing in ${item.variant}`);
      }
      for (const p of [...f.provisions, ...f.accepted_alternatives]) {
        const law = getLaw(corpus, p.law_id);
        assert.ok(law, `${f.key}: unknown law ${p.law_id}`);
        assert.ok(findArticle(law, p.article), `${f.key}: ${p.law_id} ${p.article} not in corpus`);
      }
    }
    for (const d of key.decoys) assert.ok(readLines(pack, d.file, d.line_start, d.line_end), `decoy ${d.file}:${d.line_start} missing in ${item.variant}`);
  });
}

test("hireflow: every flip patch applies with git apply --check", () => {
  for (const p of readdirSync(resolve(REPO_ROOT, "demo/variants")).filter((f) => f.endsWith(".patch"))) {
    const tmp = materializeItem({ ...items[0], input: { repo_path: "demo/hireflow", patch: null } });
    const r = spawnSync("git", ["apply", "--check", resolve(REPO_ROOT, "demo/variants", p)], { cwd: tmp, encoding: "utf8" });
    assert.equal(r.status, 0, `${p}: ${r.stderr}`);
  }
});
