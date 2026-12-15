// Obsidian vault export: one note per finding, provision, law, jurisdiction, profile and file, all joined by
// [[wikilinks]] so Obsidian's graph view shows how evidence, applicability and law connect.
import { zipSync, strToU8 } from "fflate";
import { DISCLAIMER, type Finding, type Provision } from "../contract.ts";
import { type AuditOutput, provisionLabel, badges } from "./types.ts";

const safe = (s: string) => s.replace(/[\\:#^|[\]?*"<>]/g, "-").trim();
const provNote = (p: Pick<Provision, "law_id" | "article">) => `Provisions/${safe(provisionLabel(p))}`;
const fileNote = (path: string) => `Files/${path.split("/").map(safe).join("/")}`;
const link = (note: string, alias?: string) => `[[${note}${alias ? `|${alias}` : ""}]]`;

export function toVault(a: AuditOutput): Uint8Array {
  const notes = new Map<string, string>();
  const append = (name: string, text: string) => notes.set(name, (notes.get(name) ?? "") + text);

  notes.set("README", [
    "# EU Cop audit vault", "", `> ${DISCLAIMER}`, "",
    "Open this folder as an Obsidian vault and use **Graph view**. Findings link to the code that triggers them,",
    "to the profile facts that make the law apply, and to the exact provisions (EU and national, original language).",
    "", `Repo: ${a.meta?.repo ?? "-"} · corpus ${a.meta?.corpus_version ?? "-"} · prompts ${a.meta?.prompt_version ?? "-"} · model ${a.meta?.model ?? "subq-savant-1.4"}`,
    "", "## Findings", ...a.findings.map((f) => `- ${link(`Findings/${f.id}`, `${f.id} ${f.title}`)} (${f.severity})`),
  ].join("\n"));

  const p = a.profile;
  if (p) {
    const lines = ["---", "tags: [profile]", "---", "# Applicability profile", ""];
    for (const j of p.jurisdictions) {
      lines.push(`- Target country ${link(`Jurisdictions/${j.code}`)} (confidence ${j.confidence}) — ${j.reasoning}`);
      notes.set(`Jurisdictions/${j.code}`, `---\ntags: [jurisdiction]\n---\n# ${j.code}\n\n${j.reasoning}\n\n${j.evidence.map((e) => `- ${link(fileNote(e.file))} L${e.line_start}`).join("\n")}\n`);
    }
    lines.push(`- Business model: **${p.business_model.value}** — ${p.business_model.reasoning}`);
    lines.push(`- Minors: **${p.minors.value}** — ${p.minors.reasoning}`);
    for (const f of p.ai_features) lines.push(`- AI feature **${f.name}**: ${f.ai_act_role}, ${f.risk_class} (${f.legal_basis})`);
    for (const g of p.gdpr_roles) lines.push(`- GDPR: ${g.data_flow} → ${g.role}`);
    for (const c of p.conflicts) lines.push(`- Conflict: ${c.description} → ${c.resolution}`);
    for (const o of p.overrides) lines.push(`- Override by user: ${o.field} = ${o.value} (${o.note})`);
    notes.set("Profile", lines.join("\n"));
  }

  for (const f of a.findings) {
    const body = [
      "---", `severity: ${f.severity}`, `jurisdictions: [${f.jurisdictions.join(", ")}]`, `confidence: ${f.confidence}`,
      `tags: [finding, ${f.severity}]`, "---",
      `# ${f.id} · ${f.title}`, "", badges(f), "", `**${f.applies_because}**`, "",
      "## Evidence", ...f.chain.evidence.map((e) => `- ${link(fileNote(e.file))} L${e.line_start}-${e.line_end}: \`${e.snippet.split("\n")[0].slice(0, 120)}\``),
      "", "## Applicability", `${f.chain.applicability.explanation}`, `Profile: ${link("Profile")} · ${f.jurisdictions.map((j) => link(`Jurisdictions/${j}`)).join(" ")}`,
      "", "## Law", ...f.chain.provisions.map((pr) => `- ${link(provNote(pr))}${pr.status === "draft" ? " (DRAFT, not in force)" : ""}`),
      "", "## Finding", f.chain.finding, "", "## Fix", f.chain.fix.description,
    ].join("\n");
    notes.set(`Findings/${f.id}`, body);
    for (const pr of f.chain.provisions) {
      if (!notes.has(provNote(pr))) {
        notes.set(provNote(pr), `---\ntags: [provision, ${pr.layer}, ${pr.status}]\n---\n# ${provisionLabel(pr)}\n\nLaw: ${link(`Laws/${safe(pr.law_id)}`)} · ${pr.status}${pr.url ? ` · [official text](${pr.url})` : ""}\n\n> ${pr.quote}\n${pr.quote_en ? `\n> _${pr.quote_en}_\n` : ""}\n`);
        notes.set(`Laws/${safe(pr.law_id)}`, `---\ntags: [law, ${pr.layer}]\n---\n# ${pr.law_id}\n`);
      }
    }
    for (const e of f.chain.evidence) {
      if (!notes.has(fileNote(e.file))) notes.set(fileNote(e.file), `---\ntags: [code]\n---\n# ${e.file}\n\n`);
      append(fileNote(e.file), `- L${e.line_start}-${e.line_end} → ${link(`Findings/${f.id}`)}\n`);
    }
  }
  const files: Record<string, Uint8Array> = {};
  for (const [name, text] of notes) files[`${name}.md`] = strToU8(text);
  return zipSync(files);
}

export type { Finding };
