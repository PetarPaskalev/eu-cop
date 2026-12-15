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
    /** Estimated tokens in the single SubQ context: code + law. */
    context?: { code: number; law: number; total: number };
    /** Commit this audit ran on (CI), and the main-branch baseline it built on (incremental PR mode). */
    commit?: string | null;
    baseline?: { commit: string | null; findings: number } | null;
    /** law_id → short display name (e.g. gdpr → GDPR), for PR comments. */
    law_names?: Record<string, string>;
  };
}

/** 2_870_000 → "2.87M", 70_000 → "70k". */
export const tok = (x: number): string => (x >= 1_000_000 ? `${(x / 1_000_000).toFixed(2)}M` : `${Math.round(x / 1000)}k`);

export function contextLine(meta: AuditOutput["meta"]): string | null {
  const c = meta?.context;
  if (!c) return null;
  return `Read ≈${tok(c.total)} tokens (${tok(c.code)} code + ${tok(c.law)} law) in one SubQ Savant request.`;
}

export const severityLevel = (s: Finding["severity"]): "error" | "warning" | "note" =>
  s === "critical" || s === "high" ? "error" : s === "medium" ? "warning" : "note";

export const provisionLabel = (p: Pick<Provision, "law_id" | "article">): string => `${p.law_id} ${p.article}`;

export function badges(f: Finding): string {
  const b: string[] = [];
  if (!f.citation_check.evidence_ok) b.push("⚠ evidence unverified");
  if (!f.citation_check.quotes_ok) b.push("⚠ quote unverified");
  if (f.citation_check.draft_only) b.push("⚠ based on DRAFT law only");
  if (f.citation_check.refs_ok === false) b.push("⚠ reference unverified");
  return b.join(" · ");
}

export const n = (x: number | undefined): string => (x ?? 0).toLocaleString("en-US");
