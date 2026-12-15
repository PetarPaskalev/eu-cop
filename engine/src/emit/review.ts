// PR review payload: one summary body + line comments for NEW findings in files the PR changed.
import { createHash } from "node:crypto";
import { DISCLAIMER, type Finding } from "../contract.ts";
import { type AuditOutput, badges, provisionLabel, contextLine } from "./types.ts";

export const SUMMARY_MARKER = "<!-- eu-cop:summary -->";
export const fpMarker = (fp: string) => `<!-- eu-cop:fp=${fp} -->`;

/** Stable across runs: ids are renumbered each run, wording changes; law + article + file do not. */
export function fingerprint(f: Finding): string {
  const p = f.chain.provisions[0];
  const key = `${p?.law_id ?? "-"}|${(p?.article ?? "-").replace(/\s+/g, "").toLowerCase()}|${f.chain.evidence[0]?.file ?? "-"}`;
  return createHash("sha1").update(key).digest("hex").slice(0, 16);
}

export function toReview(
  a: AuditOutput,
  o: { changedFiles: string[]; previousFingerprints: string[] },
): { body: string; comments: Array<{ path: string; line: number; body: string }>; fingerprints: string[] } {
  const changed = new Set(o.changedFiles);
  const seen = new Set(o.previousFingerprints);
  const fresh = a.findings.filter((f) => !seen.has(fingerprint(f)));
  const comments = fresh
    .map((f) => ({ f, ev: f.chain.evidence.find((e) => changed.has(e.file)) }))
    .filter((x): x is { f: Finding; ev: NonNullable<typeof x.ev> } => Boolean(x.ev))
    .map(({ f, ev }) => ({
      path: ev.file,
      line: ev.line_end,
      body: [
        `**EU Cop · ${f.severity} · ${f.title}**`,
        f.applies_because,
        f.chain.finding,
        `**Law:** ${f.chain.provisions.map((p) => `${provisionLabel(p)}${p.status === "draft" ? " (DRAFT)" : ""}`).join("; ")}`,
        `**Fix:** ${f.chain.fix.description}`,
        badges(f),
        `<sub>${DISCLAIMER}</sub>`,
        fpMarker(fingerprint(f)),
      ].filter(Boolean).join("\n\n"),
    }));
  const p = a.profile;
  const profileLine = p
    ? `Applicability: ${p.jurisdictions.map((j) => j.code).join(", ") || "no EU country detected"} · ${p.business_model.value.toUpperCase()} · minors: ${p.minors.value} · ${p.ai_features.length} AI feature(s)`
    : "";
  const sev = (s: Finding["severity"]) => a.findings.filter((f) => f.severity === s).length;
  const lead = contextLine(a.meta);
  const body = [
    SUMMARY_MARKER,
    lead ? `**${lead}**` : "",
    `## EU Cop compliance check`,
    profileLine,
    `${a.findings.length} finding(s): ${sev("critical")} critical · ${sev("high")} high · ${sev("medium")} medium · ${sev("low")} low — ${fresh.length} new in this PR.`,
    a.meta?.usage ? `SubQ usage this run: ${a.meta.usage.prompt_tokens.toLocaleString("en-US")} prompt tokens across calls (${a.meta.usage.cached_tokens.toLocaleString("en-US")} cached) · $${a.meta.usage.cost_usd.toFixed(3)}.` : "",
    `> ${DISCLAIMER}`,
  ].filter(Boolean).join("\n\n");
  return { body, comments, fingerprints: a.findings.map(fingerprint) };
}
