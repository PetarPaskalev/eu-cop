// PR experience (marketing/PR-EXPERIENCE.md): one sticky summary comment edited in place, inline comments only for
// NEW findings on changed lines (≤20, most severe first), resolved findings tracked through hidden state in the
// summary, and a check-run conclusion that is the merge gate.
import { createHash } from "node:crypto";
import { DISCLAIMER, type Finding, type Provision } from "../contract.ts";
import { type AuditOutput, contextLine, tok } from "./types.ts";
import { refToKey } from "../corpus/articles.ts";

export const SUMMARY_MARKER = "<!-- eu-cop:summary -->";
export const fpMarker = (fp: string) => `<!-- eu-cop:fp=${fp} -->`;
const STATE_RE = /<!-- eu-cop:state ([A-Za-z0-9_-]+) -->/;
const MAX_INLINE = 20;

/** Stable across runs: ids are renumbered each run, wording changes; law + article + file do not. */
export function fingerprint(f: Finding): string {
  const p = f.chain.provisions[0];
  const article = p ? (refToKey(p.article) ?? p.article.replace(/\s+/g, "").toLowerCase()) : "-";
  const key = `${p?.law_id ?? "-"}|${article}|${f.chain.evidence[0]?.file ?? "-"}`;
  return createHash("sha1").update(key).digest("hex").slice(0, 16);
}

export interface ReviewState {
  v: 1;
  findings: Record<string, { title: string; law: string; where: string; severity: Finding["severity"]; comment_id?: number; in_scope?: boolean }>;
}

export function parseState(body: string): ReviewState | null {
  const m = STATE_RE.exec(body);
  if (!m) return null;
  try {
    return JSON.parse(Buffer.from(m[1], "base64url").toString("utf8")) as ReviewState;
  } catch {
    return null;
  }
}
const stateMarker = (s: ReviewState) => `<!-- eu-cop:state ${Buffer.from(JSON.stringify(s)).toString("base64url")} -->`;

/** New-file line numbers touched by a unified diff, per file. */
export function changedLinesFromPatch(patch: string): Map<string, Set<number>> {
  const out = new Map<string, Set<number>>();
  let file: string | null = null;
  let line = 0;
  for (const l of patch.split("\n")) {
    if (l.startsWith("+++ ")) {
      const p = l.slice(4).trim();
      file = p === "/dev/null" ? null : p.replace(/^[ab]\//, "");
      if (file && !out.has(file)) out.set(file, new Set());
      continue;
    }
    const h = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(l);
    if (h) { line = Number(h[1]); continue; }
    if (!file || l.startsWith("--- ") || l.startsWith("diff ") || l.startsWith("index ")) continue;
    if (l.startsWith("+")) { out.get(file)!.add(line); line++; }
    else if (l.startsWith(" ")) line++;
  }
  return out;
}

const RANK = { critical: 3, high: 2, medium: 1, low: 0 } as const;
const SEV = { critical: "🔴 Critical", high: "🔴 High", medium: "🟠 Medium", low: "🟡 Low" } as const;
const SEV_BOLD = { critical: "🔴 **Critical**", high: "🔴 **High**", medium: "🟠 **Medium**", low: "🟡 **Low**" } as const;

export interface ReviewOptions {
  changedFiles: string[];
  changedLines?: Map<string, Set<number>>;
  previousFingerprints?: string[];
  previous?: ReviewState | null;
  commit?: string;
  minutes?: number;
  gateOn?: "critical" | "high" | "medium" | "never";
  auditUrl?: string;
  /** Prepended to comment paths: the audited folder inside the GitHub repo (e.g. "demo/hireflow/"). */
  pathPrefix?: string;
}

export interface ReviewOutput {
  body: string;
  comments: Array<{ path: string; line: number; body: string }>;
  fingerprints: string[];
  resolved: Array<{ fp: string; comment_id?: number }>;
  check: { conclusion: "success" | "neutral" | "failure"; title: string; summary: string };
}

export function toReview(a: AuditOutput, o: ReviewOptions): ReviewOutput {
  const names = a.meta?.law_names ?? {};
  const lawLabel = (p: Pick<Provision, "law_id" | "article"> | undefined) => (p ? `${names[p.law_id] ?? p.law_id} ${p.article}` : "—");
  const where = (f: Finding) => (f.chain.evidence[0] ? `${f.chain.evidence[0].file}:${f.chain.evidence[0].line_start}` : "—");
  const cell = (s: string) => s.replace(/\|/g, "/").replace(/\n/g, " ");

  const prevFps = new Set([...(o.previousFingerprints ?? []), ...Object.keys(o.previous?.findings ?? {})]);
  const current = new Map(a.findings.map((f) => [fingerprint(f), f]));
  const fresh = a.findings.filter((f) => !prevFps.has(fingerprint(f))).sort((x, y) => RANK[y.severity] - RANK[x.severity]);
  const unchanged = a.findings.filter((f) => prevFps.has(fingerprint(f)));
  // PR mode: does the finding's PRIMARY evidence touch the PR's changed lines? (full mode: everything is in scope)
  const touchesChange = (f: Finding) => !o.changedLines || f.chain.evidence.slice(0, 1).some((e) => {
    const lines = o.changedLines!.get(e.file);
    if (!lines) return false;
    for (let l = e.line_start; l <= e.line_end; l++) if (lines.has(l)) return true;
    return false;
  });
  // A missing finding is "resolved" only if the PR introduced it (in scope earlier, or it had an inline thread);
  // anything else that is simply not reported this run is model variance and is never claimed as fixed.
  const missing = [...prevFps].filter((fp) => !current.has(fp)).map((fp) => ({ fp, info: o.previous?.findings[fp] }));
  const resolvedInfo = missing.filter(({ info }) => info && (info.in_scope === true || info.comment_id !== undefined));
  const notReported = missing.filter((m) => !resolvedInfo.includes(m));
  const resolvedFps = resolvedInfo.map(({ fp }) => fp);

  // ---- inline comments: new findings on changed lines only ----
  const changedFiles = new Set(o.changedFiles);
  // The PRIMARY evidence (listed first) decides whether a finding belongs to this PR; other evidence is context.
  const anchor = (f: Finding): { path: string; line: number } | null => {
    for (const e of f.chain.evidence.slice(0, 1)) {
      if (o.changedLines) {
        const lines = o.changedLines.get(e.file);
        if (!lines) continue;
        for (let l = e.line_end; l >= e.line_start; l--) if (lines.has(l)) return { path: e.file, line: l };
      } else if (changedFiles.has(e.file)) return { path: e.file, line: e.line_end };
    }
    return null;
  };
  const comments = fresh
    .map((f) => ({ f, at: anchor(f) }))
    .filter((x): x is { f: Finding; at: { path: string; line: number } } => x.at !== null)
    .slice(0, MAX_INLINE)
    .map(({ f, at }) => ({ path: `${o.pathPrefix ?? ""}${at.path}`, line: at.line, body: inlineBody(f, at, lawLabel, o.auditUrl) }));

  // ---- summary ----
  const n = (k: number, w: string) => `${k} ${w}${k === 1 ? "" : "s"}`;
  const header = `### EU Cop: ${fresh.length ? `${n(fresh.length, "new finding")}` : "no new findings"}${resolvedFps.length ? `, ${resolvedFps.length} resolved` : ""}`;
  const c = a.meta?.context;
  const bits = [
    c ? `Read **${tok(c.total)} tokens** (${tok(c.code)} code + ${tok(c.law)} law) in one SubQ Savant request` : "Read in one SubQ Savant request",
    a.meta?.usage ? `$${a.meta.usage.cost_usd.toFixed(3)}` : "",
    // CAG: share of input tokens SubQ served from its prompt cache (the law is shared by every audit)
    a.meta?.usage?.prompt_tokens ? `${Math.round((100 * a.meta.usage.cached_tokens) / a.meta.usage.prompt_tokens)}% from cache` : "",
    o.minutes !== undefined ? `${Math.max(1, Math.round(o.minutes))} min` : "",
    o.commit ? `commit ${o.commit.slice(0, 7)}` : "",
  ].filter(Boolean);
  const rows = [
    ...fresh.map((f) => `| ${SEV[f.severity]}${f.citation_check.draft_only ? " 🟨 Draft law" : ""} | ${cell(f.title)} | ${cell(lawLabel(f.chain.provisions[0]))} | \`${where(f)}\` |`),
    ...resolvedInfo.map(({ info }) => `| ✅ Resolved | ${cell(info?.title ?? "earlier finding")} | ${cell(info?.law ?? "—")} | ${info?.where ? `\`${info.where}\`` : "—"} |`),
  ];
  const p = a.profile;
  const profileLine = p
    ? `Countries ${p.jurisdictions.map((j) => `${j.code} ${j.confidence.toFixed(2)}`).join(", ") || "none detected"} · Customers: ${p.business_model.value === "b2b" ? "businesses" : p.business_model.value === "b2c" ? "consumers" : "businesses and consumers"} · Minors: ${p.minors.value} · AI features: ${p.ai_features.map((x) => `${x.name} (${x.risk_class.replace("_", "-")})`).join(", ") || "none"}`
    : "";
  const state: ReviewState = { v: 1, findings: {} };
  for (const [fp, f] of current) {
    const earlier = o.previous?.findings[fp];
    state.findings[fp] = { title: f.title, law: lawLabel(f.chain.provisions[0]), where: where(f), severity: f.severity, in_scope: touchesChange(f) || earlier?.in_scope === true };
  }
  const body = [
    SUMMARY_MARKER,
    header,
    bits.join(" · "),
    a.meta?.baseline ? `Incremental: built on ${a.meta.baseline.commit ? `the full audit of \`${a.meta.baseline.commit.slice(0, 7)}\`` : "the base branch's full audit"} (${n(a.meta.baseline.findings, "known finding")}); only this PR's changes were analysed, with the whole repo in context.` : "",
    rows.length ? ["", "| | Finding | Law | Where |", "|---|---|---|---|", ...rows].join("\n") : "",
    profileLine ? `\n<details><summary>Which laws apply to this repo</summary>\n\n${profileLine}\n</details>` : "",
    unchanged.length ? `\n<details><summary>${n(unchanged.length, "earlier finding")}, unchanged</summary>\n\n${unchanged.map((f) => `- ${SEV[f.severity]} ${f.title} · ${lawLabel(f.chain.provisions[0])} · \`${where(f)}\``).join("\n")}\n</details>` : "",
    notReported.length ? `\n<details><summary>${n(notReported.length, "earlier finding")} not reported this run (not marked fixed)</summary>\n\n${notReported.map(({ info, fp }) => `- ${info ? `${SEV[info.severity]} ${info.title} · ${info.law} · \`${info.where}\`` : fp}`).join("\n")}\n</details>` : "",
    "",
    `${DISCLAIMER}${o.auditUrl ? ` [Open the full audit](${o.auditUrl})` : ""}`,
    "<sub>Updated automatically on every push.</sub>",
    stateMarker(state),
  ].filter((x) => x !== "").join("\n");

  // ---- check run (the merge gate) ----
  // PR mode: judge what the PR touches, on EVERY push — "new since the last push" only de-duplicates comments.
  const inScope = a.findings.filter(touchesChange);
  const gate = o.gateOn ?? "high";
  const threshold = gate === "never" ? Infinity : RANK[gate as keyof typeof RANK];
  const blocking = inScope.filter((f) => !f.citation_check.draft_only && RANK[f.severity] >= threshold);
  const conclusion = blocking.length ? "failure" : inScope.length ? "neutral" : "success";
  const scope = o.changedLines ? "on changed lines" : "";
  const title = inScope.length
    ? `${n(inScope.length, "finding")} ${scope}${blocking.length ? ` (${blocking.length} at or above ${gate})` : ""}`.replace(/\s+/g, " ").trim()
    : `No findings ${scope}`.trim();
  const lead = contextLine(a.meta) ?? "";
  return {
    body, comments, fingerprints: [...current.keys()],
    resolved: resolvedInfo.map(({ fp, info }) => (info?.comment_id ? { fp, comment_id: info.comment_id } : { fp })),
    check: { conclusion, title, summary: `${lead} ${DISCLAIMER}`.trim() },
  };
}

function firstSentence(s: string): string {
  const m = /^(.+?[.!?])(\s|$)/s.exec(s.trim());
  const t = (m ? m[1] : s).trim();
  return t.charAt(0).toUpperCase() + t.slice(1);
}

function cleanSuggestion(patch: string | null): string | null {
  if (!patch) return null;
  const lines = patch.split("\n");
  if (lines.length > 15 || lines.some((l) => /^(@@|\+\+\+|---|diff |[+-])/.test(l))) return null;
  return patch;
}

function inlineBody(f: Finding, at: { path: string; line: number }, lawLabel: (p: Pick<Provision, "law_id" | "article"> | undefined) => string, auditUrl?: string): string {
  const [p, ...rest] = f.chain.provisions;
  const head = `${SEV_BOLD[f.severity]} · ${p ? lawLabel(p) : "unverified"}${f.citation_check.draft_only ? " · 🟨 **Draft law**" : ""}`;
  const title = f.title.length > 80 ? `${f.title.slice(0, 79)}…` : f.title;
  const q = p ? p.quote.replace(/\s+/g, " ").trim() : "";
  const quote = p ? `> "${q.length > 150 ? `${q.slice(0, 149)}…` : q}" (${lawLabel(p)}${p.url ? `, [source](${p.url})` : ""})` : "";
  const suggestion = cleanSuggestion(f.chain.fix.patch);
  const ok = f.citation_check.evidence_ok && f.citation_check.quotes_ok;
  const verified = ok
    ? "✓ Quote and lines verified · Not legal advice"
    : `⚠ Not fully verified (${[!f.citation_check.evidence_ok && "evidence", !f.citation_check.quotes_ok && "quote"].filter(Boolean).join(", ")}) · Not legal advice`;
  const chain = f.chain.evidence.map((e) => `\`${e.file}:${e.line_start}${e.line_end !== e.line_start ? `-${e.line_end}` : ""}\``).join(" → ");
  const details = [
    `Applies because: ${f.applies_because.replace(/^applies because:\s*/i, "")}`,
    `Evidence: ${chain}`,
    rest.length ? `Also cites: ${rest.map(lawLabel).join(", ")}` : "",
    `Prompt for an AI agent: In ${at.path} around line ${at.line}: ${f.chain.fix.description}`,
    auditUrl ? `[View in EU Cop](${auditUrl})` : "",
  ].filter(Boolean).join("\n\n");
  return [
    head,
    `**${title}**`,
    firstSentence(f.chain.finding),
    quote,
    suggestion ? "```suggestion\n" + suggestion + "\n```" : "",
    `<details><summary>Why it applies · evidence · prompt for an AI agent</summary>\n\n${details}\n</details>`,
    verified,
    fpMarker(fingerprint(f)),
  ].filter(Boolean).join("\n\n");
}
