// SARIF 2.1.0 for GitHub code scanning. One rule per cited provision; one result per finding.
import { createHash } from "node:crypto";
import { DISCLAIMER, type Finding } from "../contract.ts";
import { type AuditOutput, severityLevel, provisionLabel, badges } from "./types.ts";

const ruleId = (f: Finding): string => {
  const p = f.chain.provisions[0];
  return p ? `eu-cop/${p.law_id}/${p.article}`.replace(/\s+/g, "-").toLowerCase() : "eu-cop/unverified";
};

export function toSarif(a: AuditOutput, opts: { pathPrefix?: string } = {}): Record<string, unknown> {
  const prefix = opts.pathPrefix ?? "";
  const rules = new Map<string, Record<string, unknown>>();
  for (const f of a.findings) {
    const id = ruleId(f);
    if (rules.has(id)) continue;
    const p = f.chain.provisions[0];
    rules.set(id, {
      id,
      name: p ? provisionLabel(p) : "Unverified finding",
      shortDescription: { text: p ? `${provisionLabel(p)}${p.status === "draft" ? " (DRAFT, not in force)" : ""}` : "Finding without a verified provision" },
      fullDescription: { text: `${p?.quote_en ?? p?.quote ?? ""}\n\n${DISCLAIMER}`.trim() },
      helpUri: p?.url || undefined,
      defaultConfiguration: { level: severityLevel(f.severity) },
      properties: { tags: ["compliance", "eu-cop", ...(p ? [p.law_id, p.layer] : [])] },
    });
  }
  const results = a.findings.map((f) => {
    const cites = f.chain.provisions.map((p) => `${provisionLabel(p)}${p.status === "draft" ? " [DRAFT]" : ""}`).join("; ");
    const text = [
      `${f.title} (${f.severity})`, f.applies_because, f.chain.finding, `Fix: ${f.chain.fix.description}`,
      `Law: ${cites}`, badges(f), DISCLAIMER,
    ].filter(Boolean).join("\n");
    return {
      ruleId: ruleId(f),
      level: severityLevel(f.severity),
      message: { text },
      locations: f.chain.evidence.slice(0, 10).map((e) => ({
        physicalLocation: {
          artifactLocation: { uri: `${prefix}${e.file}` },
          region: { startLine: Math.max(1, e.line_start), endLine: Math.max(e.line_start, e.line_end) },
        },
      })),
      partialFingerprints: {
        "euCop/v1": createHash("sha1").update(`${ruleId(f)}|${f.chain.evidence[0]?.file ?? ""}`).digest("hex"),
      },
      properties: { severity: f.severity, jurisdictions: f.jurisdictions, confidence: f.confidence, citation_check: f.citation_check },
    };
  });
  return {
    $schema: "https://json.schemastore.org/sarif-2.1.0.json",
    version: "2.1.0",
    runs: [{
      tool: { driver: { name: "EU Cop", informationUri: "https://github.com/", semanticVersion: "0.1.0", rules: [...rules.values()] } },
      results,
      properties: { disclaimer: DISCLAIMER, corpus_version: a.meta?.corpus_version, prompt_version: a.meta?.prompt_version, model: a.meta?.model },
    }],
  };
}
