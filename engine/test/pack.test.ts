import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, appendFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { packRepo, readLines, CanaryError } from "../src/pack/pack.ts";
import { estimateTokens } from "../src/prompt/tokens.ts";

// Fake secrets are assembled at runtime so this file never contains a literal that secret scanners flag.
const j = (...parts: string[]) => parts.join("");
const FAKE = {
  openai: j("sk-", "proj-", "abcdefghijklmnopqrstuvwxyz123456"),
  awsId: j("AK", "IA", "IOSFODNN7EXAMPLE"),
  slack: j("xo", "xb-", "1234567890-abcdefghijkl"),
  github: j("gh", "p_", "abcdefghijklmnopqrstuvwxyz0123456789"),
  jwt: j("ey", "JhbGciOiJIUzI1NiJ9.", "eyJyb2xlIjoiYW5vbiJ9.", "c2lnbmF0dXJlc2lnbmF0dXJl"),
  stripe: j("sk", "_live_", "51HxAbCdEfGhIjKlMnOpQrStUv"),
  awsSecret: j("wJalrXUtnFEMI", "/K7MDENG/", "bPxRfiCYEXAMPLEKEY"),
  pgUrl: j("postgres://admin:", "s3cretPassw0rd", "@db.example.com:5432/app"),
  pemBegin: j("-----BEGIN ", "PRIVATE KEY-----"), pemEnd: j("-----END ", "PRIVATE KEY-----"),
  rsaBegin: j("-----BEGIN RSA ", "PRIVATE KEY-----"), rsaEnd: j("-----END RSA ", "PRIVATE KEY-----"),
};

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

test("pack: key stores and *.env files are never packed", () => {
  const paths = packRepo(makeRepo({
    "keys/AuthKey.p8": `${FAKE.pemBegin}\nabc\n${FAKE.pemEnd}\n`, "android/release.jks": "x", "app.keystore": "x",
    "putty.ppk": "x", "vault.kdbx": "x", "config/prod.env": "DB_PASSWORD=hunter2\n",
  })).files.map((f) => f.path);
  for (const p of ["keys/AuthKey.p8", "android/release.jks", "app.keystore", "putty.ppk", "vault.kdbx", "config/prod.env"]) assert.ok(!paths.includes(p), p);
});

test("pack: secret-looking strings are redacted in packed files, line numbers unchanged", () => {
  const secrets = [
    `const openai = "${FAKE.openai}";`,
    `aws_access_key_id = ${FAKE.awsId}`,
    FAKE.rsaBegin,
    "MIIEowIBAAKCAQEAq7BFUAQf",
    FAKE.rsaEnd,
    `slack = "${FAKE.slack}"`,
    `gh = "${FAKE.github}"`,
    `const anon = "${FAKE.jwt}";`,
    "export const fine = 1;",
  ];
  const pack = packRepo(makeRepo({ "src/config.ts": secrets.join("\n") + "\n" }));
  const f = pack.files.find((x) => x.path === "src/config.ts")!;
  assert.equal(f.lines.length, secrets.length, "line count preserved");
  const text = f.lines.join("\n");
  for (const s of [FAKE.openai, FAKE.awsId, "MIIEowIBAAKCAQEAq7BFUAQf", FAKE.slack, FAKE.github, FAKE.jwt]) {
    assert.ok(!text.includes(s), `${s} leaked`);
  }
  assert.match(text, /\[REDACTED:secret\]/);
  assert.equal(f.lines[8], "export const fine = 1;");
  assert.ok(pack.manifest.redactions >= 6);
});

test("pack: EU Cop's own source can be audited (the canary is never a literal in engine/src)", async () => {
  const { ENGINE_ROOT } = await import("../src/env.ts");
  const { resolve } = await import("node:path");
  assert.doesNotThrow(() => packRepo(resolve(ENGINE_ROOT, "src")));
});

test("review fix: symlinks are never followed (outside targets, dangling links and loops)", async () => {
  const { symlinkSync } = await import("node:fs");
  const outside = mkdtempSync(join(tmpdir(), "eucop-outside-"));
  writeFileSync(join(outside, "credentials"), "aws_secret_access_key=SHOULD-NOT-LEAK\n");
  const root = makeRepo();
  symlinkSync(join(outside, "credentials"), join(root, "src/settings.txt"));
  symlinkSync(join(root, "does-not-exist"), join(root, "src/dangling.ts"));
  symlinkSync("..", join(root, "src/loop"));
  const pack = packRepo(root);
  const paths = pack.files.map((f) => f.path);
  assert.ok(!paths.includes("src/settings.txt"));
  assert.ok(!pack.text.includes("SHOULD-NOT-LEAK"));
  assert.ok(paths.includes("src/a.ts"));
});

test("review fix: more secret files and patterns are caught", () => {
  const pack = packRepo(makeRepo({
    ".envrc": "export TOKEN=x\n", ".dev.vars": "K=v\n", "infra/prod.tfvars": "pw=1\n", "credentials.json": "{}\n",
    "src/keys.ts": [
      `const stripe = "${FAKE.stripe}";`,
      `aws_secret_access_key = ${FAKE.awsSecret}`,
      `const db = "${FAKE.pgUrl}";`,
      `const k = {"key": "${FAKE.pemBegin}\\nMIIEv\\n${FAKE.pemEnd}"};`,
      "export const after = 1;",
    ].join("\n") + "\n",
  }));
  const paths = pack.files.map((f) => f.path);
  for (const p of [".envrc", ".dev.vars", "infra/prod.tfvars", "credentials.json"]) assert.ok(!paths.includes(p), p);
  const text = pack.files.find((f) => f.path === "src/keys.ts")!.lines.join("\n");
  for (const leak of [FAKE.stripe, FAKE.awsSecret, "s3cretPassw0rd", "MIIEv"]) assert.ok(!text.includes(leak), leak);
  assert.match(text, /export const after = 1;/, "a one-line PEM does not swallow the rest of the file");
});

test("review fix: PR diffs get the same filters as the repo (secrets, lockfiles, binaries, excludes) and redaction", async () => {
  const { filterPatch } = await import("../src/pack/pack.ts");
  const block = (path: string, body: string) => `diff --git a/${path} b/${path}\n--- a/${path}\n+++ b/${path}\n@@ -1,1 +1,2 @@\n ctx\n${body}\n`;
  const patch = [
    block("src/app.ts", `+const key = "${FAKE.openai}";`),
    block("config/prod.env", "+DB_PASSWORD=hunter2"),
    block("package-lock.json", '+"lodash": "4.17.21"'),
    block("generated/out.ts", "+export const g = 1;"),
    "diff --git a/logo.png b/logo.png\nBinary files a/logo.png and b/logo.png differ\n",
  ].join("");
  const r = filterPatch(patch, { exclude: ["generated/**"] });
  assert.match(r.patch, /src\/app\.ts/);
  assert.ok(!r.patch.includes(FAKE.openai), "secret redacted");
  assert.match(r.patch, /\[REDACTED:secret\]/);
  for (const p of ["config/prod.env", "package-lock.json", "generated/out.ts", "logo.png"]) assert.ok(!r.patch.includes(p), p);
  assert.deepEqual(r.dropped.sort(), ["config/prod.env", "generated/out.ts", "logo.png", "package-lock.json"]);
});
