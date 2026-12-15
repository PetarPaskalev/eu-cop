import { DISCLAIMER, type Finding } from "../contract.ts";
import { type AuditOutput, badges, provisionLabel, n, contextLine } from "./types.ts";

const SEV = { critical: "🟥 critical", high: "🟧 high", medium: "🟨 medium", low: "⬜ low" } as const;

function findingBlock(f: Finding): string {
  const ev = f.chain.evidence.map((e) => `- \`${e.file}:${e.line_start}${e.line_end !== e.line_start ? `-${e.line_end}` : ""}\` — \`${e.snippet.split("\n")[0].slice(0, 120)}\``).join("\n");
  const pr = f.chain.provisions
    .map((p) => `- **${provisionLabel(p)}**${p.status === "draft" ? " — **DRAFT, not in force**" : ""} (${p.layer})\n  > ${p.quote.slice(0, 400)}${p.quote_en ? `\n  > _${p.quote_en.slice(0, 400)}_` : ""}`)
    .join("\n");
  const b = badges(f);
  return [
    `### ${f.id} · ${f.title}`,
    `${SEV[f.severity]} · ${f.jurisdictions.join(", ") || "EU"} · confidence ${f.confidence.toFixed(2)}${b ? ` · ${b}` : ""}`,
    "",
    `**${f.applies_because}**`,
    "",
    `**Evidence**\n${ev}`,
    "",
    `**Why it applies:** ${f.chain.applicability.explanation} (${f.chain.applicability.profile_fields.join(", ")})`,
    "",
    `**Law**\n${pr}`,
    "",
    `**Finding:** ${f.chain.finding}`,
    "",
    `**Fix:** ${f.chain.fix.description}`,
    f.chain.fix.patch ? `\n\`\`\`diff\n${f.chain.fix.patch}\n\`\`\`` : "",
  ].join("\n");
}

export function toMarkdown(a: AuditOutput): string {
  const p = a.profile;
  const u = a.meta?.usage;
  const lead = contextLine(a.meta);
  const out: string[] = [`# EU Cop audit${a.meta?.repo ? `: ${a.meta.repo}` : ""}`, "", ...(lead ? [`**${lead}**`, ""] : []), `> ${DISCLAIMER}`, ""];
  if (u) {
    out.push(`Context: ${n(u.prompt_tokens)} prompt tokens (${n(u.cached_tokens)} cached) · ${n(u.completion_tokens)} output · $${u.cost_usd.toFixed(4)} · model ${a.meta?.model ?? "subq-savant-1.4"}`, "");
  }
  if (p) {
    out.push("## Applicability profile", "", "| Field | Value | Confidence | Why |", "|---|---|---|---|");
    for (const j of p.jurisdictions) out.push(`| ${j.code} | target country | ${j.confidence.toFixed(2)} | ${j.reasoning.replace(/\|/g, "/").slice(0, 160)} |`);
    out.push(`| Business model | ${p.business_model.value} | ${p.business_model.confidence.toFixed(2)} | ${p.business_model.reasoning.replace(/\|/g, "/").slice(0, 160)} |`);
    out.push(`| Minors | ${p.minors.value}${p.minors.age_gates.length ? ` (gates: ${p.minors.age_gates.map((g) => g.threshold ?? "?").join(", ")})` : ""} | ${p.minors.confidence.toFixed(2)} | ${p.minors.reasoning.replace(/\|/g, "/").slice(0, 160)} |`);
    for (const f of p.ai_features) out.push(`| AI: ${f.name} | ${f.ai_act_role}, ${f.risk_class} (${f.legal_basis}) | ${f.confidence.toFixed(2)} | ${f.reasoning.replace(/\|/g, "/").slice(0, 160)} |`);
    for (const g of p.gdpr_roles) out.push(`| GDPR: ${g.data_flow} | ${g.role} | ${g.confidence.toFixed(2)} | ${g.reasoning.replace(/\|/g, "/").slice(0, 160)} |`);
    for (const o of p.overrides) out.push(`| Override: ${o.field} | ${o.value} | user | ${o.note} |`);
    if (p.conflicts.length) {
      out.push("", "**Conflicting signals**");
      for (const c of p.conflicts) out.push(`- ${c.description} → ${c.resolution}`);
    }
    out.push("");
  }
  const counts = (["critical", "high", "medium", "low"] as const).map((s) => `${a.findings.filter((f) => f.severity === s).length} ${s}`).join(" · ");
  out.push(`## Findings (${a.findings.length}: ${counts})`, "");
  for (const f of a.findings) out.push(findingBlock(f), "");
  return out.join("\n");
}
