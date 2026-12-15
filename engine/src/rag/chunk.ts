import type { Pack } from "../pack/pack.ts";
import type { Corpus } from "../corpus/load.ts";
import { estimateTokens, langOf } from "../prompt/tokens.ts";
import type { Chunk } from "./bm25.ts";

const MAX_LAW_CHARS = 6000;

/** Sliding windows of numbered lines, wrapped like the full pack so citations stay checkable. */
export function chunkPack(pack: Pack, o: { lines: number; overlap: number } = { lines: 60, overlap: 10 }): Chunk[] {
  const out: Chunk[] = [];
  const step = Math.max(1, o.lines - o.overlap);
  for (const f of pack.files) {
    const width = Math.max(4, String(f.lines.length).length);
    for (let start = 0; start < f.lines.length; start += step) {
      const end = Math.min(f.lines.length, start + o.lines);
      const body = f.lines.slice(start, end).map((l, i) => `${String(start + i + 1).padStart(width, "0")}| ${l}`).join("\n");
      const text = `<file path="${f.path}" lines="${start + 1}-${end}">\n${body}\n</file>`;
      out.push({ id: `code:${f.path}:${start + 1}`, kind: "code", ref: `${f.path}:${start + 1}-${end}`, text, tokens: estimateTokens(text, "code") });
      if (end === f.lines.length) break;
    }
  }
  return out;
}

/** One chunk per article/annex (split when long), plus the text before the first article (header, recitals). */
export function chunkCorpus(corpus: Corpus): Chunk[] {
  const out: Chunk[] = [];
  for (const law of corpus.laws) {
    const head = `<law id="${law.id}" status="${law.meta.status}" jurisdiction="${law.meta.jurisdiction}" language="${law.meta.language}">`;
    const lang = langOf(law.meta.language);
    const spans = [...law.articles.values()].sort((a, b) => a.start - b.start);
    const pieces: Array<{ ref: string; text: string }> = [];
    if (spans.length && spans[0].start > 0) pieces.push({ ref: `${law.id} preamble`, text: law.text.slice(0, spans[0].start) });
    for (const s of spans) {
      const m = /^(.*?\d+(?:\.\d+)*[a-zа-я]*)/u.exec(s.label);
      pieces.push({ ref: `${law.id} ${(m ? m[1] : s.label).trim()}`, text: law.text.slice(s.start, s.end) });
    }
    if (!spans.length) pieces.push({ ref: `${law.id} full text`, text: law.text });
    for (const p of pieces) {
      for (let i = 0, part = 1; i < p.text.length; i += MAX_LAW_CHARS, part++) {
        const slice = p.text.slice(i, i + MAX_LAW_CHARS);
        const ref = p.text.length > MAX_LAW_CHARS ? `${p.ref} (part ${part})` : p.ref;
        const text = `${head}\n${slice}\n</law>`;
        out.push({ id: `law:${ref}`, kind: "law", ref, text, tokens: estimateTokens(text, lang) });
      }
    }
  }
  return out;
}
