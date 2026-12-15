import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, appendFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { packRepo, readLines, CanaryError } from "../src/pack/pack.ts";
import { estimateTokens } from "../src/prompt/tokens.ts";

function makeRepo(extra: Record<string, string | Buffer> = {}): string {
  const root = mkdtempSync(join(tmpdir(), "eucop-pack-"));
  const files: Record<string, string | Buffer> = {
    "app/signup/page.tsx": "export default function Signup() {\n  if (age < 13) return null;\n  return <form />;\n}\n",
    "locales/nl.json": '{ "signup": "Aanmelden" }\n',
    "src/b.ts": "export const b = 2;\n",
    "src/a.ts": "export const a = 1;\nexport const a2 = 2;\n",
    "package-lock.json": "{}\n",
    ".env": "SECRET=shh\n",
    ".env.example": "SUBQ_API_KEY=\n",
    "logo.png": Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x00, 0x00, 0x01]),
    "node_modules/x/index.js": "module.exports = 1;\n",
    ".gitignore": "generated/\n",
    "generated/out.ts": "export const gen = 1;\n",
    ...extra,
  };
  for (const [p, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, p)), { recursive: true });
    writeFileSync(join(root, p), content);
  }
  return root;
}

test("pack: files are wrapped with their path and lines carry NNNN| prefixes", () => {
  const pack = packRepo(makeRepo());
  assert.match(pack.text, /<file path="app\/signup\/page\.tsx"/);
  assert.match(pack.text, /\n0001\| export default function Signup\(\) \{\n0002\|   if \(age < 13\) return null;/);
});

test("pack: files are ordered by path", () => {
  const paths = packRepo(makeRepo()).files.map((f) => f.path);
  assert.deepEqual(paths, [...paths].sort());
});

test("pack: excludes lockfiles, .env, binaries, node_modules and gitignored paths", () => {
  const paths = packRepo(makeRepo()).files.map((f) => f.path);
  for (const p of ["package-lock.json", ".env", "logo.png", "node_modules/x/index.js", "generated/out.ts"]) {
    assert.ok(!paths.includes(p), `${p} should be excluded`);
  }
  assert.ok(paths.includes(".env.example"), ".env.example is safe and kept");
  assert.ok(paths.includes("src/a.ts"));
});

test("pack: --exclude globs are honoured", () => {
  const paths = packRepo(makeRepo(), { exclude: ["locales/**"] }).files.map((f) => f.path);
  assert.ok(!paths.includes("locales/nl.json"));
});

test("pack: throws CanaryError when any file contains the answer-key canary", () => {
  assert.throws(() => packRepo(makeRepo({ "notes.md": "leak EUCOP-CANARY-7f3a9c\n" })), CanaryError);
});

test("pack: refuses to pack an answer-keys directory", () => {
  const root = mkdtempSync(join(tmpdir(), "eucop-"));
  const keys = join(root, "eval/answer-keys");
  mkdirSync(keys, { recursive: true });
  assert.throws(() => packRepo(keys), /answer-keys/);
});

test("pack: hash is stable for identical trees and changes on a one-byte edit", () => {
  const a = makeRepo();
  const b = makeRepo();
  assert.equal(packRepo(a).hash, packRepo(b).hash);
  appendFileSync(join(b, "src/a.ts"), " ");
  assert.notEqual(packRepo(a).hash, packRepo(b).hash);
});

test("pack: readLines returns raw lines without the prefix, null when out of range", () => {
  const pack = packRepo(makeRepo());
  assert.deepEqual(readLines(pack, "src/a.ts", 1, 2), ["export const a = 1;", "export const a2 = 2;"]);
  assert.equal(readLines(pack, "src/a.ts", 2, 9), null);
  assert.equal(readLines(pack, "nope.ts", 1, 1), null);
});

test("pack: manifest counts files and estimates tokens per top-level dir", () => {
  const pack = packRepo(makeRepo());
  assert.equal(pack.manifest.file_count, pack.files.length);
  assert.ok(pack.manifest.est_tokens > 0);
  assert.ok(pack.manifest.by_dir["src"] > 0 && pack.manifest.by_dir["app"] > 0);
});

test("tokens: national-language text is estimated higher than English for the same characters", () => {
  const text = "x".repeat(4000);
  assert.ok(estimateTokens(text, "bg") > estimateTokens(text, "en"));
  assert.ok(estimateTokens("", "code") === 0);
});

test("pack: tool caches and AI-agent folders are skipped by default", () => {
  const paths = packRepo(makeRepo({
    ".pytest_cache/v/cache/nodeids": "[]\n", ".mypy_cache/x.json": "{}\n", ".ruff_cache/a": "x\n", ".claude/skills/x.md": "# skill\n",
  })).files.map((f) => f.path);
  for (const p of [".pytest_cache/v/cache/nodeids", ".mypy_cache/x.json", ".ruff_cache/a", ".claude/skills/x.md"]) assert.ok(!paths.includes(p), p);
});
