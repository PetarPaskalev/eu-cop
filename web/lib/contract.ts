// Copied from engine/src/contract.ts on 2026-12-15. Re-copy when the backend changes it; don't import across folders.
// EU Cop API + data contract. Source of truth for the web app (copy into web/, don't import across folders).
import { z } from "zod";
import { CANARY } from "./canary.ts";

export const DISCLAIMER =
  "Not legal advice. EU Cop is an engineering aid; no findings does not mean compliant.";

const Confidence = z.number().min(0).max(1);

export const Evidence = z.object({
  file: z.string(),
  line_start: z.number().int(),
  line_end: z.number().int(),
  snippet: z.string(),
});
export type Evidence = z.infer<typeof Evidence>;

// ---------- Stage 1: applicability profile ----------
export const ProfileJurisdiction = z.object({
  code: z.string().describe("ISO 3166-1 alpha-2, e.g. NL, BG"),
  confidence: Confidence,
  evidence: z.array(Evidence),
  reasoning: z.string(),
});

export const BusinessModel = z.object({
  value: z.enum(["b2b", "b2c", "both"]),
  confidence: Confidence,
  evidence: z.array(Evidence),
  reasoning: z.string(),
});

export const AgeGate = z.object({
  threshold: z.number().int().nullable(),
  evidence: z.array(Evidence),
});

export const Minors = z.object({
  value: z.enum(["yes", "no", "possible"]),
  age_gates: z.array(AgeGate),
  confidence: Confidence,
  evidence: z.array(Evidence),
  reasoning: z.string(),
});

export const AiFeature = z.object({
  id: z.string(),
  name: z.string(),
  ai_act_role: z.enum(["provider", "deployer", "importer", "distributor"]),
  risk_class: z.enum(["prohibited", "high_risk", "transparency", "minimal"]),
  legal_basis: z.string().describe('e.g. "Annex III point 4(a)" or "Art. 50(1)"'),
  evidence: z.array(Evidence),
  confidence: Confidence,
  reasoning: z.string(),
});

export const GdprRole = z.object({
  data_flow: z.string(),
  role: z.enum(["controller", "processor", "joint_controller"]),
  evidence: z.array(Evidence),
  confidence: Confidence,
  reasoning: z.string(),
});

export const Conflict = z.object({
  description: z.string(),
  resolution: z.string(),
  evidence: z.array(Evidence),
});

export const Override = z.object({
  field: z.string().describe('profile path, e.g. "jurisdictions.BG" or "business_model"'),
  value: z.string(),
  note: z.string(),
});
export type Override = z.infer<typeof Override>;

export const ApplicabilityProfile = z.object({
  jurisdictions: z.array(ProfileJurisdiction),
  business_model: BusinessModel,
  minors: Minors,
  ai_features: z.array(AiFeature),
  gdpr_roles: z.array(GdprRole),
  conflicts: z.array(Conflict),
  overrides: z.array(Override),
});
export type ApplicabilityProfile = z.infer<typeof ApplicabilityProfile>;

// ---------- Stage 2: findings ----------
export const Severity = z.enum(["critical", "high", "medium", "low"]);
export type Severity = z.infer<typeof Severity>;

export const Provision = z.object({
  law_id: z.string().describe("corpus law id, e.g. gdpr, ai-act, bg-zzld"),
  article: z.string().describe('as written in the law, e.g. "Art. 50(1)", "чл. 25в", "§ 26"'),
  quote: z.string().describe("verbatim from the law text in context, original language"),
  quote_en: z.string().nullable(),
  layer: z.enum(["eu", "national"]),
  status: z.enum(["in_force", "draft", "repealed"]),
  url: z.string(),
});
export type Provision = z.infer<typeof Provision>;

const FindingBody = {
  id: z.string(),
  title: z.string(),
  severity: Severity,
  jurisdictions: z.array(z.string()),
  applies_because: z.string(),
  chain: z.object({
    evidence: z.array(Evidence),
    applicability: z.object({ profile_fields: z.array(z.string()), explanation: z.string() }),
    provisions: z.array(Provision),
    finding: z.string(),
    fix: z.object({ description: z.string(), patch: z.string().nullable() }),
  }),
  confidence: Confidence,
};

/** What the model returns (no citation_check: that is computed by verify). */
export const FindingDraft = z.object(FindingBody);
export type FindingDraft = z.infer<typeof FindingDraft>;

export const CitationCheck = z.object({
  evidence_ok: z.boolean(),
  quotes_ok: z.boolean(),
  draft_only: z.boolean(),
  /** file:line references written inside applies_because exist in the audited repo. */
  refs_ok: z.boolean().optional(),
});

export const Finding = z.object({ ...FindingBody, citation_check: CitationCheck });
export type Finding = z.infer<typeof Finding>;

export const Stage2Output = z.object({ findings: z.array(FindingDraft) });

// ---------- Audits ----------
export const AuditStatus = z.enum(["queued", "stage1", "stage2", "done", "error"]);
export type AuditStatus = z.infer<typeof AuditStatus>;

export const Usage = z.object({
  prompt_tokens: z.number(),
  cached_tokens: z.number(),
  completion_tokens: z.number(),
  reasoning_tokens: z.number(),
  latency_ms: z.number(),
  cost_usd: z.number(),
});
export type Usage = z.infer<typeof Usage>;

export const AuditSource = z.object({ kind: z.enum(["path", "git"]), value: z.string(), exclude: z.array(z.string()).optional() });
export type AuditSource = z.infer<typeof AuditSource>;

export const AuditRecord = z.object({
  id: z.string(),
  revision: z.number().int(),
  status: AuditStatus,
  stage: z.string(),
  source: AuditSource,
  target: z.enum(["auditor", "rag"]).describe("auditor = whole repo + whole law in context; rag = retrieved excerpts baseline"),
  profile: ApplicabilityProfile.nullable(),
  findings: z.array(Finding),
  overrides: z.array(Override),
  usage: Usage,
  context_tokens: z.object({ code: z.number(), law: z.number(), total: z.number() }).nullable()
    .describe("estimated size of ONE SubQ request: code + law (usage sums all calls)"),
  corpus_version: z.string().nullable(),
  prompt_version: z.string().nullable(),
  cache_key: z.string().nullable(),
  error: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
  disclaimer: z.string(),
});
export type AuditRecord = z.infer<typeof AuditRecord>;

// ---------- Eval (Langfuse-inspired, our own) ----------
export const Trace = z.object({
  id: z.string(),
  name: z.string(),
  kind: z.enum(["audit", "chat", "experiment_item", "judge"]),
  audit_id: z.string().nullable(),
  metadata: z.record(z.string(), z.unknown()),
  created_at: z.string(),
  ended_at: z.string().nullable(),
});
export type Trace = z.infer<typeof Trace>;

export const Observation = z.object({
  id: z.string(),
  trace_id: z.string(),
  parent_id: z.string().nullable(),
  type: z.enum(["span", "generation"]),
  name: z.string(),
  input: z.unknown(),
  output: z.unknown(),
  usage: Usage.omit({ latency_ms: true, cost_usd: true }).nullable(),
  model: z.string().nullable(),
  prompt_version: z.string().nullable(),
  latency_ms: z.number().nullable(),
  cost_usd: z.number().nullable(),
  level: z.enum(["default", "error"]),
  status_message: z.string().nullable(),
  started_at: z.string(),
  ended_at: z.string().nullable(),
});
export type Observation = z.infer<typeof Observation>;

export const Score = z.object({
  id: z.string(),
  trace_id: z.string(),
  observation_id: z.string().nullable(),
  finding_id: z.string().nullable(),
  name: z.string(),
  value: z.union([z.number(), z.string(), z.boolean()]),
  data_type: z.enum(["numeric", "categorical", "boolean"]),
  source: z.enum(["deterministic", "llm_judge", "human"]),
  comment: z.string().nullable(),
  created_at: z.string(),
});
export type Score = z.infer<typeof Score>;

export const DatasetItem = z.object({
  id: z.string(),
  dataset_id: z.string(),
  variant: z.string(),
  input: z.object({ repo_path: z.string(), patch: z.string().nullable() }),
  expected_ref: z.string().describe("answer key path, relative to repo root; never packed"),
  metadata: z.record(z.string(), z.unknown()),
});
export type DatasetItem = z.infer<typeof DatasetItem>;

export const Experiment = z.object({
  id: z.string(),
  dataset_id: z.string(),
  target: z.enum(["auditor", "rag"]),
  prompt_version: z.string(),
  status: z.enum(["running", "done", "error"]),
  aggregate: z.record(z.string(), z.number()),
  created_at: z.string(),
});
export type Experiment = z.infer<typeof Experiment>;

export const JudgeScores = z.object({
  evidence: z.number(), applicability: z.number(), provision_fit: z.number(), fix: z.number(),
  real_issue: z.number().describe("probability 0–1 that this is a real compliance problem"),
  comment: z.string(), self_judge: z.boolean(), model: z.string(),
});
export type JudgeScores = z.infer<typeof JudgeScores>;

/** GET /api/annotations/queue items. POST /api/annotations {item_id, agree: boolean|null, rubric?, comment?}. */
export const AnnotationQueueItem = z.object({
  id: z.string(),
  audit_id: z.string().nullable(),
  experiment_id: z.string().nullable(),
  trace_id: z.string().nullable(),
  variant: z.string().nullable(),
  finding: Finding,
  judge: JudgeScores.nullable(),
  expected: z.unknown().nullable(),
  created_at: z.string(),
});
export type AnnotationQueueItem = z.infer<typeof AnnotationQueueItem>;

/** POST /api/audits/:id/findings/:findingId/review {verdict, note?} → 201 FindingReview; GET /api/audits/:id/reviews → FindingReview[] (latest per finding). */
export const FindingReview = z.object({
  finding_id: z.string(),
  fingerprint: z.string().describe("stable across revisions: law + article + file"),
  verdict: z.enum(["right", "wrong", "unsure"]),
  note: z.string().nullable(),
  created_at: z.string(),
});
export type FindingReview = z.infer<typeof FindingReview>;

/** Chat card asking the user to pick: UI message data part type "data-clarify". Clicking an option sends it as the next user message. */
export const ClarifyCard = z.object({ question: z.string(), options: z.array(z.string()).min(2).max(4) });
export type ClarifyCard = z.infer<typeof ClarifyCard>;

const ArticleRef = z.object({ law_id: z.string(), article: z.string() });

export const AnswerKey = z.object({
  canary: z.literal(CANARY),
  variant: z.string(),
  expected_profile: z.object({
    jurisdictions: z.array(z.string()),
    business_model: z.enum(["b2b", "b2c", "both"]),
    minors: z.enum(["yes", "no", "possible"]),
    ai_features: z.array(z.object({
      id: z.string(),
      ai_act_role: z.enum(["provider", "deployer", "importer", "distributor"]),
      risk_class: z.enum(["prohibited", "high_risk", "transparency", "minimal"]),
    })),
    gdpr_roles: z.array(z.object({ data_flow: z.string(), role: z.enum(["controller", "processor", "joint_controller"]) })),
  }),
  expected_findings: z.array(z.object({
    key: z.string(),
    title: z.string(),
    severity: Severity,
    evidence: z.array(z.object({ file: z.string(), line_start: z.number().int(), line_end: z.number().int() })),
    provisions: z.array(ArticleRef),
    accepted_alternatives: z.array(ArticleRef),
    must_not_appear: z.boolean().optional(),
    contested: z.boolean(),
    rationale: z.string(),
  })),
  decoys: z.array(z.object({
    file: z.string(),
    line_start: z.number().int(),
    line_end: z.number().int(),
    why_not_a_finding: z.string(),
  })),
});
export type AnswerKey = z.infer<typeof AnswerKey>;

// ---------- JSON schema for SubQ strict structured outputs ----------
const DROP_KEYS = new Set(["$schema", "minimum", "maximum", "exclusiveMinimum", "exclusiveMaximum"]);

/** SubQ strict mode: root object, every property required, additionalProperties:false. */
export function toStrictJsonSchema(schema: z.ZodType): Record<string, unknown> {
  const js = z.toJSONSchema(schema, { io: "output" }) as Record<string, unknown>;
  const fix = (node: unknown): unknown => {
    if (Array.isArray(node)) return node.map(fix);
    if (!node || typeof node !== "object") return node;
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(node)) if (!DROP_KEYS.has(k)) out[k] = fix(v);
    if (out.type === "object" && out.properties && typeof out.properties === "object") {
      out.additionalProperties = false;
      out.required = Object.keys(out.properties);
    }
    return out;
  };
  return fix(js) as Record<string, unknown>;
}
