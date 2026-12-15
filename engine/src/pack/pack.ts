// Deterministic repo packer. Every line is prefixed "NNNN| " (no trimming) so file:line citations can be checked
// mechanically. Secrets, lockfiles, binaries and vendored code never leave the machine.
import { readdirSync, readFileSync, statSync, existsSync, openSync, readSync, closeSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import { createHash } from "node:crypto";
import ignore from "ignore";
import { estimateTokens } from "../prompt/tokens.ts";

import { CANARY } from "../canary.ts";
export { CANARY };
export class CanaryError extends Error {}

export interface PackedFile {
  path: string;
  lines: string[];
  sha: string;
}

export interface Pack {
  root: string;
  hash: string;
  files: PackedFile[];
  text: string;
  manifest: { file_count: number; bytes: number; est_tokens: number; by_dir: Record<string, number>; redactions: number };
}

const SKIP_DIRS = new Set([
  "node_modules", ".git", ".next", "dist", "build", "out", "coverage", "vendor", ".venv", "venv",
  "__pycache__", ".turbo", ".vercel", ".cache", ".idea", ".vscode", "target",
  ".pytest_cache", ".mypy_cache", ".ruff_cache", ".tox", ".nox", ".gradle", ".parcel-cache", ".svelte-kit",
  ".claude", ".cursor", ".superpowers",
]);
const LOCKFILES = new Set([
  "package-lock.json", "yarn.lock", "pnpm-lock.yaml", "bun.lockb", "bun.lock", "Cargo.lock", "poetry.lock",
  "composer.lock", "Gemfile.lock", "go.sum", "uv.lock", "Pipfile.lock",
]);
const BINARY_EXT = /\.(png|jpe?g|gif|webp|ico|bmp|tiff?|pdf|zip|gz|tgz|bz2|7z|rar|woff2?|ttf|otf|eot|mp[34]|mov|avi|wav|ogg|webm|so|dylib|dll|exe|bin|class|jar|wasm|sqlite|db)$/i;
const MAX_BYTES = 1_000_000;

function isSecretFile(name: string): boolean {
  if (/^\.env(\..+)?$/.test(name)) return !/\.(example|sample|template)$/.test(name);
  if (/\.env$/.test(name)) return true; // prod.env, local.env
  return /\.(pem|key|p12|pfx|p8|jks|keystore|ppk|kdbx|gpg|asc)$/i.test(name) || /^id_(rsa|dsa|ecdsa|ed25519)$/.test(name) || name === ".npmrc" || name === ".pypirc" || name === ".netrc";
}

const REDACTED = "[REDACTED:secret]";
const SECRET_PATTERNS: RegExp[] = [
  /\bsk-(?:proj-|ant-|live_|test_)?[A-Za-z0-9_-]{20,}/g, // OpenAI/SubQ/Anthropic/Stripe-style keys
  /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g, // AWS access key ids
  /\bxox[abposr]-[A-Za-z0-9-]{10,}/g, // Slack tokens
  /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{30,}\b/g, // GitHub tokens
  /\bgithub_pat_[A-Za-z0-9_]{30,}/g,
  /\bAIza[0-9A-Za-z_-]{35}\b/g, // Google API keys
  /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g, // JWTs (e.g. Supabase keys)
];

/** Redacts secret-looking strings and whole PEM private-key blocks, keeping one output line per input line. */
export function redactSecrets(lines: string[]): { lines: string[]; count: number } {
  let count = 0;
  let inKey = false;
  const out = lines.map((line) => {
    if (/-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(line)) { inKey = true; count++; return REDACTED; }
    if (inKey) {
      if (/-----END [A-Z ]*PRIVATE KEY-----/.test(line)) inKey = false;
      return REDACTED;
    }
    let l = line;
    for (const re of SECRET_PATTERNS) l = l.replace(re, () => { count++; return REDACTED; });
    return l;
  });
  return { lines: out, count };
}

function looksBinary(file: string): boolean {
  const fd = openSync(file, "r");
  try {
    const buf = Buffer.alloc(8192);
    const n = readSync(fd, buf, 0, buf.length, 0);
    return buf.subarray(0, n).includes(0);
  } finally {
    closeSync(fd);
  }
}

export function packRepo(rootIn: string, opts: { exclude?: string[] } = {}): Pack {
  const root = resolve(rootIn);
  if (root.split(sep).join("/").includes("eval/answer-keys")) {
    throw new Error(`refusing to pack ${root}: answer-keys must never enter the model context`);
  }
  const ig = ignore();
  if (existsSync(join(root, ".gitignore"))) ig.add(readFileSync(join(root, ".gitignore"), "utf8"));
  if (opts.exclude?.length) ig.add(opts.exclude);

  const paths: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const abs = join(dir, name);
      const rel = relative(root, abs).split(sep).join("/");
      const st = statSync(abs);
      if (st.isDirectory()) {
        if (SKIP_DIRS.has(name) || ig.ignores(`${rel}/`)) continue;
        walk(abs);
      } else if (st.isFile()) {
        if (ig.ignores(rel) || LOCKFILES.has(name) || isSecretFile(name) || BINARY_EXT.test(name)) continue;
        if (st.size > MAX_BYTES || looksBinary(abs)) continue;
        paths.push(rel);
      }
    }
  };
  walk(root);
  paths.sort();

  const files: PackedFile[] = [];
  const hash = createHash("sha256");
  const parts: string[] = [];
  const by_dir: Record<string, number> = {};
  let bytes = 0;
  let est = 0;
  let redactions = 0;
  for (const path of paths) {
    const content = readFileSync(join(root, path), "utf8");
    if (content.includes(CANARY)) throw new CanaryError(`${path} contains the answer-key canary; refusing to pack`);
    const raw = content.replace(/\r\n/g, "\n").split("\n");
    if (raw.length > 1 && raw[raw.length - 1] === "") raw.pop();
    const red = redactSecrets(raw);
    const lines = red.lines;
    redactions += red.count;
    const sha = createHash("sha256").update(content).digest("hex");
    files.push({ path, lines, sha });
    hash.update(path).update("\0").update(sha).update("\0");
    const width = Math.max(4, String(lines.length).length);
    const body = lines.map((l, i) => `${String(i + 1).padStart(width, "0")}| ${l}`).join("\n");
    const block = `<file path="${path}" lines="${lines.length}">\n${body}\n</file>`;
    parts.push(block);
    const t = estimateTokens(block, "code");
    est += t;
    const top = path.includes("/") ? path.split("/")[0] : ".";
    by_dir[top] = (by_dir[top] ?? 0) + t;
    bytes += Buffer.byteLength(content);
  }
  return {
    root,
    hash: hash.digest("hex").slice(0, 16),
    files,
    text: parts.join("\n"),
    manifest: { file_count: files.length, bytes, est_tokens: est, by_dir, redactions },
  };
}

/** 1-based inclusive line range of a packed file, raw (no prefix); null if the file or range doesn't exist. */
export function readLines(pack: Pack, file: string, start: number, end: number): string[] | null {
  const f = pack.files.find((x) => x.path === file.replace(/^\.?\//, ""));
  if (!f || start < 1 || end < start || end > f.lines.length) return null;
  return f.lines.slice(start - 1, end);
}
