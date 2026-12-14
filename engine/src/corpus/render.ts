import type { Corpus, Law } from "./load.ts";

export const DRAFT_BANNER =
  "DRAFT – NOT IN FORCE. This text is a proposal or consultation draft. Use it only as context; never as the sole legal basis of a finding.";

function rank(l: Law): number {
  if (l.meta.status === "draft") return 2;
  return l.meta.layer === "eu" ? 0 : 1;
}

function attr(v: unknown): string {
  return String(v ?? "").replace(/"/g, "'");
}

/** EU (in force / repealed) first, then national alphabetically, drafts last with a banner. */
export function renderCorpus(c: Corpus): string {
  const laws = [...c.laws].sort((a, b) => rank(a) - rank(b) || a.id.localeCompare(b.id));
  return laws
    .map((l) => {
      const open = `<law id="${l.id}" jurisdiction="${attr(l.meta.jurisdiction)}" layer="${l.meta.layer}" status="${l.meta.status}" language="${attr(l.meta.language)}" version_date="${attr(l.meta.version_date)}">`;
      const banner = l.meta.status === "draft" ? `${DRAFT_BANNER}\n` : "";
      return `${open}\n${banner}${l.text}\n</law>`;
    })
    .join("\n\n");
}
