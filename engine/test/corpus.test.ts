import { test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, appendFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { loadCorpus, getLaw } from "../src/corpus/load.ts";
import { findArticle } from "../src/corpus/articles.ts";
import { renderCorpus } from "../src/corpus/render.ts";
import { REPO_ROOT } from "../src/env.ts";

const corpus = loadCorpus(resolve(REPO_ROOT, "corpus"));

test("corpus: law ids are file slugs and _raw is skipped", () => {
  const ids = corpus.laws.map((l) => l.id);
  assert.ok(ids.includes("gdpr") && ids.includes("ai-act") && ids.includes("bg-zzld"));
  assert.ok(!ids.some((id) => id.includes("_raw")));
});

const lookups: Array<[string, string, string | null]> = [
  ["ai-act", "Art. 50(1)", "natural persons"],
  ["ai-act", "Annex III point 4(a)", "Employment"],
  ["gdpr", "Article 8", "child"],
  ["bg-zzld", "чл. 25в", "14 години"],
  ["nl-uavg", "artikel 5", "zestien jaren"],
  ["nl-uavg", "art. 5 UAVG", "zestien jaren"],
  ["de-bdsg", "§ 26", null],
  ["de-bdsg", "§ 37a", null],
  ["fr-loi-78-17-informatique-libertes", "article 45", "quinze ans"],
  ["be-wet-2018-07-30-gegevensbescherming", "art. 7", "13 jaar"],
  ["nl-uaiv-draft-consultatie-2026", "Artikel 2.2", null],
  ["nl-bw6-excerpt", "art. 230oa", "230oa"],
  ["nl-bw6-excerpt", "art. 6:230oa BW", "230oa"],
  ["nl-telecommunicatiewet-excerpt", "art. 11.7a", "11.7a"],
];

for (const [lawId, ref, needle] of lookups) {
  test(`corpus: findArticle(${lawId}, "${ref}")${needle ? ` includes "${needle}"` : " is found"}`, () => {
    const hit = findArticle(getLaw(corpus, lawId)!, ref);
    assert.ok(hit, `article ${ref} not found in ${lawId}`);
    if (needle) assert.ok(hit.text.includes(needle), `"${needle}" not in ${lawId} ${ref}`);
  });
}

test("corpus: an article's text stops at the next heading", () => {
  const a50 = findArticle(getLaw(corpus, "ai-act")!, "Art. 50")!;
  assert.ok(!a50.text.includes("\nArticle 51\n"));
});

test("corpus: an unknown article returns null", () => {
  assert.equal(findArticle(getLaw(corpus, "gdpr")!, "Art. 999"), null);
});

test("corpus: every in-force law has at least 5 indexed articles", () => {
  for (const law of corpus.laws.filter((l) => l.meta.status === "in_force")) {
    assert.ok(law.articles.size >= 5, `${law.id} has only ${law.articles.size} articles`);
  }
});

test("corpus: version is stable across loads and changes when a text changes", () => {
  assert.equal(loadCorpus(resolve(REPO_ROOT, "corpus")).version, corpus.version);
  const tmp = mkdtempSync(join(tmpdir(), "eucop-corpus-"));
  cpSync(resolve(REPO_ROOT, "corpus/eu"), join(tmp, "eu"), { recursive: true });
  const before = loadCorpus(tmp).version;
  appendFileSync(join(tmp, "eu/gdpr.txt"), "\n");
  assert.notEqual(loadCorpus(tmp).version, before);
});

test("corpus: renderCorpus banners exactly the draft laws, and drafts come last", () => {
  const out = renderCorpus(corpus);
  const blocks = out.split("</law>").filter((b) => b.includes("<law "));
  let seenDraft = false;
  for (const b of blocks) {
    const id = /<law id="([^"]+)"/.exec(b)![1];
    const isDraft = getLaw(corpus, id)!.meta.status === "draft";
    assert.equal(b.includes("DRAFT – NOT IN FORCE"), isDraft, `banner mismatch for ${id}`);
    assert.match(b, new RegExp(`status="${getLaw(corpus, id)!.meta.status}"`));
    if (isDraft) seenDraft = true;
    else assert.ok(!seenDraft, `${id} (not draft) rendered after a draft`);
  }
  assert.ok(out.indexOf('<law id="gdpr"') < out.indexOf('<law id="bg-zzld"'), "EU before national");
});
