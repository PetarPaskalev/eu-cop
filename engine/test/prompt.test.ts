import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildPrefix, lawPrefix, lawCacheKey, BudgetError, PROMPT_BUDGET } from "../src/prompt/build.ts";
import { loadCorpus } from "../src/corpus/load.ts";
import { packRepo, type Pack } from "../src/pack/pack.ts";

const corpus = loadCorpus();

function repo(content: string): Pack {
  const root = mkdtempSync(join(tmpdir(), "eucop-prompt-"));
  mkdirSync(join(root, "src"));
  writeFileSync(join(root, "src/a.ts"), content);
  return packRepo(root);
}

test("prompt: prefix puts <LAW> before <REPO> and the system prompt carries the disclaimer", () => {
  const p = buildPrefix(corpus, repo("export const a = 1;\n"), "v1");
  assert.ok(p.prefix.indexOf("<LAW") >= 0 && p.prefix.indexOf("<LAW") < p.prefix.indexOf("<REPO"));
  assert.match(p.system, /Not legal advice/);
  assert.ok(p.estTokens > 100_000, "corpus alone is hundreds of thousands of tokens");
});

test("prompt: cacheKey (CAG) is shared by every repo and changes only with the law or the prompts", () => {
  const pack = repo("export const a = 1;\n");
  const a = buildPrefix(corpus, pack, "v1").cacheKey;
  assert.equal(buildPrefix(corpus, repo("export const a = 2;\n"), "v1").cacheKey, a, "another repo asks SubQ for the same cached law");
  assert.equal(lawCacheKey(corpus, "v1"), a);
  assert.notEqual(buildPrefix(corpus, pack, "v2").cacheKey, a);
  assert.notEqual(buildPrefix({ ...corpus, version: "other" }, pack, "v1").cacheKey, a);
});

test("prompt: lawPrefix is exactly the start of every audit prefix (what the warm-up caches)", () => {
  const p = buildPrefix(corpus, repo("export const a = 1;\n"), "v1");
  const law = lawPrefix(corpus);
  assert.ok(law.endsWith("</LAW>"));
  assert.ok(p.prefix.startsWith(law + "\n\n<REPO"));
});

test("prompt: an oversized repo throws BudgetError naming the largest dirs and --exclude", () => {
  const pack = repo("x\n");
  const by_dir: Record<string, number> = { a: 900_000, b: 800_000, c: 700_000, d: 600_000, e: 500_000, f: 500_000 };
  const huge: Pack = { ...pack, manifest: { ...pack.manifest, est_tokens: PROMPT_BUDGET + 1, by_dir } };
  try {
    buildPrefix(corpus, huge, "v1");
    assert.fail("expected BudgetError");
  } catch (e) {
    assert.ok(e instanceof BudgetError);
    assert.equal(e.largestDirs.length, 5);
    assert.deepEqual(e.largestDirs[0], ["a", 900_000]);
    assert.match(e.message, /--exclude/);
  }
});
