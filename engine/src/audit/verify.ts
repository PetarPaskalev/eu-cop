// Mechanical citation checks (no LLM). Evidence must exist in the packed repo; quotes must exist in the cited article.
// Provision status/layer/url always come from the corpus, never from the model.
import type { Pack } from "../pack/pack.ts";
import { readLines } from "../pack/pack.ts";
import type { Corpus } from "../corpus/load.ts";
import { getLaw } from "../corpus/load.ts";
import { findArticle } from "../corpus/articles.ts";
import type { Evidence, Finding, FindingDraft, Provision } from "../contract.ts";

const EVIDENCE_WINDOW = 2;

export function normalize(s: string): string {
  return s
    .normalize("NFC")
    .replace(/^\s*\d{4,}\|\s?/gm, "")
    .replace(/­/g, "")
    .replace(/[     ]/g, " ")
    .replace(/[“”„‟«»]/g, '"')
    .replace(/[‘’‚‛]/g, "'")
    .replace(/[‐‑‒–—―]/g, "-")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function segments(quote: string): string[] {
  return quote.split(/…|\.\.\.|\[\.\.\.\]|\(\.\.\.\)/).map(normalize).filter((s) => s.length > 0);
}

/** Every ellipsis-separated segment of the quote occurs in the text, in order. */
function containsQuote(text: string, quote: string): boolean {
  const hay = normalize(text);
  const segs = segments(quote);
  if (!segs.length) return false;
  let from = 0;
  for (const seg of segs) {
    const i = hay.indexOf(seg, from);
    if (i < 0) return false;
    from = i + seg.length;
  }
  return true;
}

export function verifyEvidence(pack: Pack, ev: Evidence): boolean {
  if (!readLines(pack, ev.file, ev.line_start, ev.line_end)) return false;
  if (!normalize(ev.snippet)) return true;
  const f = pack.files.find((x) => x.path === ev.file.replace(/^\.?\//, ""))!;
  const start = Math.max(1, ev.line_start - EVIDENCE_WINDOW);
  const end = Math.min(f.lines.length, ev.line_end + EVIDENCE_WINDOW);
  return containsQuote(f.lines.slice(start - 1, end).join("\n"), ev.snippet);
}

export type ProvisionCheck =
  | { ok: true }
  | { ok: false; reason: "unknown_law" | "unknown_article" | "quote_not_found" }
  | { ok: false; reason: "article_mismatch"; found_in: string };

export function verifyProvision(corpus: Corpus, p: Provision): ProvisionCheck {
  const law = getLaw(corpus, p.law_id);
  if (!law) return { ok: false, reason: "unknown_law" };
  const art = findArticle(law, p.article);
  if (!art) return { ok: false, reason: "unknown_article" };
  if (containsQuote(art.text, p.quote)) return { ok: true };
  for (const [, a] of law.articles) {
    if (containsQuote(law.text.slice(a.start, a.end), p.quote)) return { ok: false, reason: "article_mismatch", found_in: a.label };
  }
  return { ok: false, reason: "quote_not_found" };
}

/** The corpus fields may carry OJ references after the URL ("https://… (OJ L, …); amendment: …"). */
function firstUrl(v: unknown): string {
  return (/https?:\/\/[^\s()<>"']+/.exec(String(v ?? ""))?.[0] ?? "").replace(/[.,;]+$/, "");
}

function canonicalProvision(corpus: Corpus, p: Provision): Provision {
  const law = getLaw(corpus, p.law_id);
  if (!law) return p;
  return {
    ...p,
    status: law.meta.status,
    layer: law.meta.layer,
    url: firstUrl(law.meta.official_url) || firstUrl(law.meta.source_url) || firstUrl(p.url) || "",
  };
}

export interface FindingCheck {
  finding: Finding;
  problems: string[];
}

/** Verifies every citation in a finding and lists human-readable problems (used for the repair prompt). */
export function checkFinding(pack: Pack, corpus: Corpus, f: FindingDraft | Finding): FindingCheck {
  const problems: string[] = [];
  const evOk = f.chain.evidence.map((e) => {
    const ok = verifyEvidence(pack, e);
    if (!ok) problems.push(`evidence ${e.file}:${e.line_start}-${e.line_end} does not contain the quoted snippet (or the range does not exist)`);
    return ok;
  });
  const provisions = f.chain.provisions.map((p) => canonicalProvision(corpus, p));
  const qOk = provisions.map((p) => {
    const r = verifyProvision(corpus, p);
    if (!r.ok) {
      const where = r.reason === "article_mismatch" ? ` (the quote is in "${r.found_in}")` : "";
      problems.push(`provision ${p.law_id} ${p.article}: ${r.reason}${where}`);
    }
    return r.ok;
  });
  const refs = [...f.applies_because.matchAll(/([A-Za-z0-9_.@\-/]+\.[A-Za-z0-9]{1,10}):(\d+)(?:-(\d+))?/g)];
  const badRefs = refs.filter((m) => !readLines(pack, m[1], Number(m[2]), Number(m[3] ?? m[2])));
  for (const m of badRefs) problems.push(`applies_because reference ${m[0]} does not exist in the repository`);
  if (!f.chain.evidence.length) problems.push("no code evidence");
  if (!provisions.length) problems.push("no legal provision");
  const draft_only = provisions.length > 0 && provisions.every((p) => p.status === "draft");
  if (draft_only) problems.push("every cited provision is from a draft law (not in force)");
  const finding: Finding = {
    ...f,
    chain: { ...f.chain, provisions },
    citation_check: {
      evidence_ok: evOk.length > 0 && evOk.every(Boolean),
      quotes_ok: qOk.length > 0 && qOk.every(Boolean),
      draft_only,
      refs_ok: badRefs.length === 0,
    },
  };
  return { finding, problems };
}

export function verifyFinding(pack: Pack, corpus: Corpus, f: FindingDraft | Finding): Finding {
  return checkFinding(pack, corpus, f).finding;
}
