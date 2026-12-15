// The two-stage audit. Stage 1 infers the applicability profile from the whole repo; stage 2 applies the law that the
// profile makes applicable. Both stages share one cached [system][LAW][REPO] prefix, so stage 2 and every re-run are
// cache hits. Citations are checked mechanically; failures get one repair round.
import type { Gateway } from "../subq/gateway.ts";
import { TruncatedError } from "../subq/gateway.ts";
import type { Db } from "../store/db.ts";
import { startTrace, endTrace, startObservation, endObservation, addScore, traceUsage, mergeTraceMetadata } from "../store/traces.ts";
import type { Corpus } from "../corpus/load.ts";
import type { Pack } from "../pack/pack.ts";
import { buildPrefix, assertBudget } from "../prompt/build.ts";
import { estimateTokens } from "../prompt/tokens.ts";
import { loadPrompts, type Prompts } from "./prompts.ts";
import { checkFinding, verifyEvidence } from "./verify.ts";
import { fingerprint } from "../emit/review.ts";
import {
  ApplicabilityProfile, Stage2Output,
  type Finding, type FindingDraft, type Override, type Usage, type Evidence,
} from "../contract.ts";

export type AuditStage = "pack" | "stage1" | "verify1" | "stage2" | "verify2" | "done";
export const CONTEXT_WINDOW = 4_000_000;
export interface ContextTokens { code: number; law: number; total: number; window: number }
export type AuditEvent =
  | { type: "stage"; stage: AuditStage; tokens?: ContextTokens }
  | { type: "finding"; finding: Finding }
  | { type: "usage"; usage: Usage }
  | { type: "error"; message: string };

export interface RunAuditOptions {
  gateway: Gateway;
  db: Db;
  corpus: Corpus;
  pack: Pack;
  audit_id?: string | null;
  overrides?: Override[];
  baseProfile?: ApplicabilityProfile | null;
  diff?: { base: Pack; patch: string };
  onEvent?: (e: AuditEvent) => void;
  today?: string;
  prompts?: Prompts;
  traceName?: string;
  /** Attach to an existing trace (e.g. an experiment item) instead of starting an audit trace. */
  trace_id?: string;
  /** Incremental PR mode: a previous full audit of the base branch (profile + known findings) to build on. */
  baseline?: { profile: ApplicabilityProfile; findings: Finding[]; commit?: string | null } | null;
  /** Replace the [LAW][REPO] prefix (RAG baseline: retrieved excerpts). */
  prefixOverride?: { system: string; prefix: string; cacheKey: string; estTokens: number; codeTokens?: number };
}

export interface AuditResult {
  profile: ApplicabilityProfile;
  findings: Finding[];
  trace_id: string;
  cacheKey: string;
  promptVersion: string;
  corpusVersion: string;
  estTokens: number;
  usage: Usage;
}

export const STAGE1_MAX_TOKENS = 64_000; // includes SubQ reasoning tokens (stage 1 measured up to 44k output)
export const STAGE2_MAX_TOKENS = 128_000; // includes reasoning; 64k truncated on HireFlow (live, 2026-12-15)

const TOPICS: Array<[string, string]> = [
  ["gdpr", "Only report findings under data-protection law: the GDPR and national data-protection and related national provisions (age of consent, employment data, national ID numbers, automated decisions)."],
  ["ai_act", "Only report findings under the AI Act and national AI Act implementation laws."],
  ["other", "Only report findings under consumer-protection and all other laws in <LAW> that are neither data protection nor the AI Act."],
];

/** Mechanically applies the override fields EU Cop understands; the model sees all overrides in the stage-2 task too. */
export function applyOverrides(p: ApplicabilityProfile, overrides: Override[]): ApplicabilityProfile {
  const out: ApplicabilityProfile = structuredClone({ ...p, overrides });
  const yes = (v: string) => /^(true|yes|1|add|on)$/i.test(v.trim());
  for (const o of overrides) {
    const [head, sub] = o.field.split(".");
    if (head === "jurisdictions" && sub) {
      const code = sub.toUpperCase();
      out.jurisdictions = out.jurisdictions.filter((j) => j.code !== code);
      if (yes(o.value)) out.jurisdictions.push({ code, confidence: 1, evidence: [], reasoning: `User override: ${o.note || "serves " + code}` });
    } else if (head === "business_model" && ["b2b", "b2c", "both"].includes(o.value)) {
      out.business_model = { ...out.business_model, value: o.value as "b2b" | "b2c" | "both", confidence: 1, reasoning: `User override: ${o.note}` };
    } else if (head === "minors" && ["yes", "no", "possible"].includes(o.value)) {
      out.minors = { ...out.minors, value: o.value as "yes" | "no" | "possible", confidence: 1, reasoning: `User override: ${o.note}` };
    }
  }
  return out;
}

function profileEvidence(p: ApplicabilityProfile): Evidence[] {
  return [
    ...p.jurisdictions.flatMap((j) => j.evidence),
    ...p.business_model.evidence,
    ...p.minors.evidence,
    ...p.minors.age_gates.flatMap((g) => g.evidence),
    ...p.ai_features.flatMap((f) => f.evidence),
    ...p.gdpr_roles.flatMap((g) => g.evidence),
    ...p.conflicts.flatMap((c) => c.evidence),
  ];
}

function renumber(findings: Finding[]): Finding[] {
  return findings.map((f, i) => ({ ...f, id: `F-${String(i + 1).padStart(3, "0")}` }));
}

const okCount = (f: Finding) => Number(f.citation_check.evidence_ok) + Number(f.citation_check.quotes_ok);

export async function runAudit(o: RunAuditOptions): Promise<AuditResult> {
  const emit = (e: AuditEvent) => o.onEvent?.(e);
  const prompts = o.prompts ?? loadPrompts();
  const today = o.today ?? new Date().toISOString().slice(0, 10);

  const prefixPack = o.diff?.base ?? o.pack;
  const pre = o.prefixOverride ?? buildPrefix(o.corpus, prefixPack, prompts.version);
  if (o.diff) assertBudget(pre.estTokens + estimateTokens(o.diff.patch, "code"), [["the PR diff", estimateTokens(o.diff.patch, "code")]]);
  const codeTokens = o.prefixOverride ? (o.prefixOverride.codeTokens ?? 0) : prefixPack.manifest.est_tokens;
  emit({ type: "stage", stage: "pack", tokens: { code: codeTokens, law: Math.max(0, pre.estTokens - codeTokens), total: pre.estTokens, window: CONTEXT_WINDOW } });
  const incremental = Boolean(o.diff && o.baseline);
  const mode = o.prefixOverride ? "rag" : incremental ? "incremental" : o.diff ? "diff" : o.overrides?.length && o.baseProfile ? "override" : "full";
  const meta = {
    mode, cache_key: pre.cacheKey, corpus_version: o.corpus.version, pack_hash: o.pack.hash, est_tokens: pre.estTokens,
    prompt_version: prompts.version, files: o.pack.files.length, laws: o.corpus.laws.length, model: o.gateway.modelId,
  };
  const trace = o.trace_id
    ? { id: o.trace_id }
    : startTrace(o.db, { name: o.traceName ?? `audit ${o.pack.root.split("/").pop()}`, kind: "audit", audit_id: o.audit_id ?? null, metadata: meta });
  if (o.trace_id) mergeTraceMetadata(o.db, o.trace_id, meta);
  const diffBlock = (o.diff ? prompts.render("diff", { patch: o.diff.patch }) : "") + (incremental
    ? "\n" + prompts.render("incremental", {
        baseline_commit: o.baseline!.commit ?? "unknown",
        baseline_findings: o.baseline!.findings.map((f) => `- ${f.title} | ${f.chain.provisions.map((p) => `${p.law_id} ${p.article}`).join(", ")} | ${f.chain.evidence[0] ? `${f.chain.evidence[0].file}:${f.chain.evidence[0].line_start}` : "-"}`).join("\n") || "(none)",
      })
    : "");
  const common = {
    system: pre.system, prefix: pre.prefix, cacheKey: pre.cacheKey, trace_id: trace.id,
    estTokens: pre.estTokens, promptVersion: prompts.version, effort: "high" as const,
  };

  try {
    // ---- Stage 1: applicability profile ----
    let profile: ApplicabilityProfile;
    if (incremental) {
      profile = o.baseline!.profile; // reused from the main-branch audit
    } else if (o.baseProfile && o.overrides?.length) {
      profile = o.baseProfile;
    } else {
      emit({ type: "stage", stage: "stage1" });
      const span = startObservation(o.db, trace.id, { type: "span", name: "stage1" });
      const t0 = Date.now();
      const call1 = (maxOutputTokens: number) => o.gateway.structured({
        ...common, parent_id: span.id, name: "stage1", schema: ApplicabilityProfile, maxOutputTokens,
        task: prompts.render("stage1", { today, diff_block: diffBlock }),
      });
      let r;
      try {
        r = await call1(STAGE1_MAX_TOKENS);
      } catch (e) {
        if (!(e instanceof TruncatedError)) throw e;
        r = await call1(STAGE1_MAX_TOKENS * 2); // cut off mid-reasoning (Quillon, live): one retry with twice the room
      }
      profile = { ...r.object, overrides: [] };
      endObservation(o.db, span.id, { output: profile, latency_ms: Date.now() - t0 });
      emit({ type: "stage", stage: "verify1" });
      const ev = profileEvidence(profile);
      const valid = ev.filter((e) => verifyEvidence(o.pack, e)).length;
      addScore(o.db, { trace_id: trace.id, observation_id: span.id, name: "profile.evidence_validity", value: ev.length ? valid / ev.length : 1, data_type: "numeric", source: "deterministic", comment: `${valid}/${ev.length} evidence items verified` });
    }
    if (o.overrides?.length) profile = applyOverrides(profile, o.overrides);

    // ---- Stage 2: findings ----
    emit({ type: "stage", stage: "stage2" });
    const span2 = startObservation(o.db, trace.id, { type: "span", name: "stage2" });
    const t2 = Date.now();
    const stage2Task = (topic: string) =>
      prompts.render("stage2", { today, profile_json: JSON.stringify(profile, null, 2), diff_block: diffBlock, topic_block: topic });
    const call2 = (name: string, topic: string, maxOutputTokens: number) =>
      o.gateway.structured({ ...common, parent_id: span2.id, name, schema: Stage2Output, maxOutputTokens, task: stage2Task(topic) });

    let drafts: FindingDraft[];
    try {
      drafts = (await call2("stage2", "", STAGE2_MAX_TOKENS)).object.findings;
    } catch (e) {
      if (!(e instanceof TruncatedError)) throw e;
      try {
        drafts = (await call2("stage2", "", STAGE2_MAX_TOKENS * 2)).object.findings;
      } catch (e2) {
        if (!(e2 instanceof TruncatedError)) throw e2;
        drafts = [];
        for (const [name, topic] of TOPICS) {
          drafts.push(...(await call2(`stage2-${name}`, `<SCOPE>\n${topic}\n</SCOPE>`, STAGE2_MAX_TOKENS * 2)).object.findings);
        }
      }
    }
    // ---- Stage 2b: coverage sweep on the same cached context (only new findings are kept) ----
    // Incremental PR mode skips it: the main-branch audit already swept the repo.
    if (!incremental) try {
      const brief = drafts.map((d) => `- ${d.id}: ${d.title} | ${d.chain.provisions.map((p) => `${p.law_id} ${p.article}`).join(", ")} | ${d.chain.evidence.map((e) => `${e.file}:${e.line_start}`).join(", ")}`).join("\n");
      const sw = await o.gateway.structured({
        ...common, parent_id: span2.id, name: "stage2-sweep", schema: Stage2Output, maxOutputTokens: STAGE2_MAX_TOKENS,
        task: prompts.render("sweep", { today, profile_json: JSON.stringify(profile, null, 2), findings_brief: brief || "(none)", diff_block: diffBlock }),
      });
      const seen = new Set(drafts.map((d) => fingerprint(d as Finding)));
      for (const d of sw.object.findings) {
        const fp = fingerprint(d as Finding);
        if (seen.has(fp)) continue;
        seen.add(fp);
        drafts.push(d);
      }
    } catch {
      /* the sweep only adds coverage; stage-2 findings stand on their own */
    }
    endObservation(o.db, span2.id, { output: { findings: drafts.length }, latency_ms: Date.now() - t2 });

    // ---- Verify + one repair round ----
    emit({ type: "stage", stage: "verify2" });
    drafts = drafts.map((d, i) => ({ ...d, id: `F-${String(i + 1).padStart(3, "0")}` })); // unique before repair
    const checked = drafts.map((d) => checkFinding(o.pack, o.corpus, d));
    const failing = checked.filter((c) => c.problems.some((p) => !p.startsWith("every cited provision is from a draft")));
    let findings = checked.map((c) => c.finding);
    if (failing.length) {
      const span3 = startObservation(o.db, trace.id, { type: "span", name: "repair" });
      const t3 = Date.now();
      try {
        const r = await o.gateway.structured({
          ...common, parent_id: span3.id, name: "repair", schema: Stage2Output, maxOutputTokens: STAGE2_MAX_TOKENS,
          task: prompts.render("repair", {
            today,
            diff_block: diffBlock,
            findings_json: JSON.stringify(failing.map((c) => c.finding), null, 2),
            problems: failing.map((c) => `${c.finding.id}: ${c.problems.join("; ")}`).join("\n"),
          }),
        });
        const repaired = new Map(r.object.findings.map((d) => [d.id, checkFinding(o.pack, o.corpus, d).finding]));
        findings = findings
          .map((f) => {
            const fix = repaired.get(f.id);
            if (!fix) return f;
            // model says no legal support: drop — except in PR mode, where the repair may simply not see the PR's code well
            if (!fix.chain.provisions.length) return o.diff ? f : null;
            return okCount(fix) >= okCount(f) ? fix : f;
          })
          .filter((f): f is Finding => f !== null);
        endObservation(o.db, span3.id, { output: { repaired: repaired.size }, latency_ms: Date.now() - t3 });
      } catch (e) {
        endObservation(o.db, span3.id, { level: "error", status_message: String((e as Error).message), latency_ms: Date.now() - t3 });
      }
    }
    findings = renumber(findings);
    for (const f of findings) emit({ type: "finding", finding: f });

    const n = findings.length || 1;
    addScore(o.db, { trace_id: trace.id, name: "citation.evidence_validity", value: findings.filter((f) => f.citation_check.evidence_ok).length / n, data_type: "numeric", source: "deterministic" });
    addScore(o.db, { trace_id: trace.id, name: "citation.quote_validity", value: findings.filter((f) => f.citation_check.quotes_ok).length / n, data_type: "numeric", source: "deterministic" });
    addScore(o.db, { trace_id: trace.id, name: "findings.count", value: findings.length, data_type: "numeric", source: "deterministic" });

    const u = traceUsage(o.db, trace.id);
    const usage: Usage = { ...u };
    emit({ type: "usage", usage });
    if (!o.trace_id) endTrace(o.db, trace.id);
    emit({ type: "stage", stage: "done" });
    return {
      profile, findings, trace_id: trace.id, cacheKey: pre.cacheKey, promptVersion: prompts.version,
      corpusVersion: o.corpus.version, estTokens: pre.estTokens, usage,
    };
  } catch (e) {
    emit({ type: "error", message: String((e as Error).message ?? e) });
    if (!o.trace_id) endTrace(o.db, trace.id);
    throw e;
  }
}
