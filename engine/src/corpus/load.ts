import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, basename, resolve } from "node:path";
import { createHash } from "node:crypto";
import { buildArticleIndex, type ArticleIndex } from "./articles.ts";
import { REPO_ROOT } from "../env.ts";

export interface LawMeta {
  title?: string;
  title_en?: string;
  short_name?: string;
  jurisdiction: string;
  layer: "eu" | "national";
  status: "in_force" | "draft" | "repealed";
  language: string;
  version_date?: string;
  official_url?: string;
  source_url?: string;
  license?: string;
  attribution?: string;
  excerpt?: boolean;
  [k: string]: unknown;
}

export interface Law {
  id: string; // file slug, e.g. gdpr, bg-zzld
  meta: LawMeta;
  text: string;
  articles: ArticleIndex;
}

export interface Corpus {
  version: string;
  laws: Law[];
}

function* txtFiles(dir: string): Generator<string> {
  for (const name of readdirSync(dir).sort()) {
    if (name.startsWith("_") || name.startsWith(".")) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* txtFiles(p);
    else if (name.endsWith(".txt")) yield p;
  }
}

function normalizeStatus(s: unknown): LawMeta["status"] {
  const v = String(s ?? "").toLowerCase();
  if (v.startsWith("draft")) return "draft";
  if (v.startsWith("repealed")) return "repealed";
  return "in_force";
}

export function loadCorpus(root = resolve(REPO_ROOT, "corpus")): Corpus {
  const laws: Law[] = [];
  for (const file of txtFiles(root)) {
    const id = basename(file, ".txt");
    const metaRaw = JSON.parse(readFileSync(file.replace(/\.txt$/, ".meta.json"), "utf8")) as Record<string, unknown>;
    const text = readFileSync(file, "utf8").normalize("NFC");
    const meta: LawMeta = {
      ...metaRaw,
      jurisdiction: String(metaRaw.jurisdiction ?? "EU"),
      layer: metaRaw.layer === "national" ? "national" : "eu",
      status: normalizeStatus(metaRaw.status),
      language: String(metaRaw.language ?? "en"),
    };
    laws.push({ id, meta, text, articles: buildArticleIndex(text) });
  }
  const h = createHash("sha256");
  for (const l of [...laws].sort((a, b) => a.id.localeCompare(b.id))) h.update(l.id).update("\0").update(l.text).update("\0");
  return { version: h.digest("hex").slice(0, 16), laws };
}

export function getLaw(c: Corpus, id: string): Law | undefined {
  return c.laws.find((l) => l.id === id);
}
