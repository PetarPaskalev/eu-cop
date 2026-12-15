// Article index across heading styles: EU/FR "Article 50" (own line), NL "Artikel 5." / "Artikel 1.1 (…)",
// BE "Art. 7.", BG "Чл. 25в.", DE "§ 26 Title", annexes "ANNEX III". Labels are normalised (lowercase, no spaces).
import type { Law } from "./load.ts";

export type ArticleIndex = Map<string, { label: string; start: number; end: number }>;

const NUM = String.raw`(\d+(?:\.\d+)*[a-zа-я]*(?:\/\d+)?)`;
const HEADINGS: RegExp[] = [
  new RegExp(String.raw`^Article\s+(L\.?\s?\d+(?:-\d+)*|${NUM.slice(1, -1)})(?:er)?\s*$`, "u"), // EU, FR
  new RegExp(String.raw`^(?:Artikel|Art\.)\s*${NUM}(?:\.(?:\s|$)|\s+\()`, "u"), // NL, BE
  new RegExp(String.raw`^Чл\.\s*${NUM}\.`, "u"), // BG
  new RegExp(String.raw`^§\s*${NUM}\s+\S`, "u"), // DE
];
const ANNEX = /^(?:ANNEX|Annex|ANHANG|Anlage|BIJLAGE|Bijlage|ANNEXE|Приложение)\s+([IVXLC]+|\d+)\s*$/u;

export function normalizeLabel(s: string): string {
  return s.toLowerCase().replace(/\s+/g, "").replace(/^l\.?/, "l");
}

export function buildArticleIndex(text: string): ArticleIndex {
  const heads: Array<{ key: string; label: string; start: number }> = [];
  let offset = 0;
  for (const line of text.split("\n")) {
    const t = line.trim();
    let m: RegExpExecArray | null = null;
    for (const re of HEADINGS) if ((m = re.exec(t))) break;
    if (m) heads.push({ key: normalizeLabel(m[1]), label: t.slice(0, 80), start: offset });
    else if ((m = ANNEX.exec(t))) heads.push({ key: `annex${m[1].toLowerCase()}`, label: t, start: offset });
    offset += line.length + 1;
  }
  const index: ArticleIndex = new Map();
  heads.forEach((h, i) => {
    if (index.has(h.key)) return; // first heading wins (later lines are usually cross-references)
    index.set(h.key, { label: h.label, start: h.start, end: i + 1 < heads.length ? heads[i + 1].start : text.length });
  });
  return index;
}

/** "Art. 50(1)", "Article 50", "чл. 25в", "§ 26", "art. 5 UAVG", "Annex III point 4(a)" → index key. */
export function refToKey(ref: string): string | null {
  const r = ref.trim();
  const annex = /(?:annex|anhang|anlage|bijlage|annexe|приложение)\s+([ivxlc]+|\d+)/iu.exec(r);
  if (annex) return `annex${annex[1].toLowerCase()}`;
  const fr = /\b(L\.?\s?\d+(?:-\d+)+)/u.exec(r);
  if (fr) return normalizeLabel(fr[1]);
  const cleaned = r.replace(/^(?:article|artikel|art|чл|§)\.?\s*/iu, " ").replace(/(^|\s)\d+:(?=\d)/u, "$1"); // "6:230oa" (book:article)
  const m = /(?:^|[\s.§])(\d+(?:\.\d+)*[a-zа-я]*(?:\/\d+)?)(?![\d])/iu.exec(cleaned);
  return m ? normalizeLabel(m[1]) : null;
}

export function findArticle(law: Law, ref: string): { label: string; text: string } | null {
  const key = refToKey(ref);
  if (!key) return null;
  const hit = law.articles.get(key);
  return hit ? { label: hit.label, text: law.text.slice(hit.start, hit.end) } : null;
}
