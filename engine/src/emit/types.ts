import type { ApplicabilityProfile, Finding, Provision, Usage } from "../contract.ts";

export interface AuditOutput {
  profile: ApplicabilityProfile | null;
  findings: Finding[];
  meta?: {
    repo?: string;
    corpus_version?: string | null;
    prompt_version?: string | null;
    model?: string;
    cache_key?: string | null;
    est_tokens?: number;
    usage?: Usage;
  };
}

export const severityLevel = (s: Finding["severity"]): "error" | "warning" | "note" =>
  s === "critical" || s === "high" ? "error" : s === "medium" ? "warning" : "note";

export const provisionLabel = (p: Pick<Provision, "law_id" | "article">): string => `${p.law_id} ${p.article}`;

export function badges(f: Finding): string {
  const b: string[] = [];
  if (!f.citation_check.evidence_ok) b.push("⚠ evidence unverified");
  if (!f.citation_check.quotes_ok) b.push("⚠ quote unverified");
  if (f.citation_check.draft_only) b.push("⚠ based on DRAFT law only");
  return b.join(" · ");
}

export const n = (x: number | undefined): string => (x ?? 0).toLocaleString("en-US");
