/**
 * SAMPLE DATA for building the interface before the engine's endpoints exist.
 * Code, file names and numbers are invented for HireFlow (the demo app, not built yet).
 * Law quotes are verbatim from corpus/. Nothing here is a real audit result.
 */
import {
  type AnnotationQueueItem,
  DISCLAIMER,
  type AuditRecord,
  type DatasetItem,
  type Experiment,
  type Finding,
  type Observation,
  type Score,
  type Trace,
} from "./contract";

const GDPR_URL = "https://eur-lex.europa.eu/eli/reg/2016/679/oj";
const AIA_URL = "https://eur-lex.europa.eu/eli/reg/2024/1689/oj";
const DFA_URL = "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:52026PC1100";

export const mockFindings: Finding[] = [
  {
    id: "F-001",
    title: "CV ranking is a high-risk AI system with no human review step",
    severity: "critical",
    jurisdictions: ["EU"],
    applies_because:
      "HireFlow builds and runs the ranking model (provider), and it filters job applications (Annex III point 4(a)).",
    chain: {
      evidence: [
        {
          file: "services/ranking/score.ts",
          line_start: 8,
          line_end: 14,
          snippet:
            "export async function rankCandidates(jobId: string) {\n  const applicants = await db.applications.forJob(jobId);\n  const scored = await model.score(applicants);\n  const shortlist = scored.filter((a) => a.score >= 0.72);\n  await db.applications.reject(scored.filter((a) => a.score < 0.72));\n  return shortlist;\n}",
        },
      ],
      applicability: {
        profile_fields: ["ai_features.cv-ranking"],
        explanation:
          "The profile classes cv-ranking as high-risk under Annex III point 4(a), with HireFlow as provider.",
      },
      provisions: [
        {
          law_id: "ai-act",
          article: "Annex III, point 4(a)",
          quote:
            "AI systems intended to be used for the recruitment or selection of natural persons, in particular to place targeted job advertisements, to analyse and filter job applications, and to evaluate candidates;",
          quote_en: null,
          layer: "eu",
          status: "in_force",
          url: AIA_URL,
        },
        {
          law_id: "ai-act",
          article: "Art. 14(1)",
          quote:
            "High-risk AI systems shall be designed and developed in such a way, including with appropriate human-machine interface tools, that they can be effectively overseen by natural persons during the period in which they are in use.",
          quote_en: null,
          layer: "eu",
          status: "in_force",
          url: AIA_URL,
        },
      ],
      finding:
        "Applicants scoring below 0.72 are rejected in the same function that scores them. No person can see, question or override the ranking before it takes effect.",
      fix: {
        description:
          "Stop auto-rejecting. Put the shortlist in a review queue where a recruiter confirms or overrides each decision, and log who decided.",
        patch:
          "-  await db.applications.reject(scored.filter((a) => a.score < 0.72));\n+  await reviewQueue.add(jobId, scored); // a recruiter confirms each decision",
      },
    },
    citation_check: { evidence_ok: true, quotes_ok: true, draft_only: false, refs_ok: true },
    confidence: 0.91,
  },
  {
    id: "F-002",
    title: "Rejections are decided by the model alone",
    severity: "high",
    jurisdictions: ["NL", "DE", "BG", "FR"],
    applies_because: "Candidates in NL, DE, BG and FR (locales/*.json) receive automatic rejections.",
    chain: {
      evidence: [
        {
          file: "services/ranking/score.ts",
          line_start: 12,
          line_end: 12,
          snippet: "  await db.applications.reject(scored.filter((a) => a.score < 0.72));",
        },
        {
          file: "emails/rejection.tsx",
          line_start: 4,
          line_end: 6,
          snippet: "<p>After careful review, we won't be moving forward with your application.</p>",
        },
      ],
      applicability: {
        profile_fields: ["jurisdictions", "gdpr_roles.candidate-profiles"],
        explanation: "HireFlow is controller for candidate profiles in every jurisdiction found.",
      },
      provisions: [
        {
          law_id: "gdpr",
          article: "Art. 22(1)",
          quote:
            "The data subject shall have the right not to be subject to a decision based solely on automated processing, including profiling, which produces legal effects concerning him or her or similarly significantly affects him or her.",
          quote_en: null,
          layer: "eu",
          status: "in_force",
          url: GDPR_URL,
        },
      ],
      finding:
        "Rejecting a job application significantly affects the candidate, and no person is involved. The email also says the application had a careful review, which isn't true.",
      fix: {
        description:
          "Route rejections through the recruiter review queue (see F-001), and reword the email so it describes the actual process.",
        patch: null,
      },
    },
    citation_check: { evidence_ok: true, quotes_ok: true, draft_only: false, refs_ok: true },
    confidence: 0.86,
  },
  {
    id: "F-003",
    title: "Candidates' accommodation needs are sent to analytics",
    severity: "high",
    jurisdictions: ["NL", "DE", "BG", "FR"],
    applies_because: "Sign-up is open to candidates in NL, DE, BG and FR (locales/*.json).",
    chain: {
      evidence: [
        {
          file: "app/signup/actions.ts",
          line_start: 14,
          line_end: 17,
          snippet:
            '  analytics.track("signup", {\n    email: c.email,\n    needs: form.accommodationNeeds,\n  });',
        },
      ],
      applicability: {
        profile_fields: ["jurisdictions", "gdpr_roles.candidate-profiles"],
        explanation: "Disability information about candidates is health data.",
      },
      provisions: [
        {
          law_id: "gdpr",
          article: "Art. 9(1)",
          quote:
            "Processing of personal data revealing racial or ethnic origin, political opinions, religious or philosophical beliefs, or trade union membership, and the processing of genetic data, biometric data for the purpose of uniquely identifying a natural person, data concerning health or data concerning a natural person's sex life or sexual orientation shall be prohibited.",
          quote_en: null,
          layer: "eu",
          status: "in_force",
          url: GDPR_URL,
        },
      ],
      finding:
        "form.accommodationNeeds is sent to a third-party analytics tool with no Article 9(2) condition in place.",
      fix: {
        description: "Remove the field from the analytics event.",
        patch: "-    needs: form.accommodationNeeds,",
      },
    },
    citation_check: { evidence_ok: true, quotes_ok: true, draft_only: false, refs_ok: true },
    confidence: 0.94,
  },
  {
    id: "F-004",
    title: "Sign-up age of 14 is too low for France, Germany and the Netherlands",
    severity: "medium",
    jurisdictions: ["FR", "DE", "NL"],
    applies_because: "Minors can sign up (age gate at 14) and the profile finds users in FR, DE and NL.",
    chain: {
      evidence: [
        {
          file: "config/signup.ts",
          line_start: 3,
          line_end: 3,
          snippet: "export const MIN_SIGNUP_AGE = 14;",
        },
      ],
      applicability: {
        profile_fields: ["minors", "jurisdictions.FR", "jurisdictions.DE", "jurisdictions.NL"],
        explanation:
          "Bulgaria sets 14 (ЗЗЛД чл. 25в), so BG is fine. France sets 15; Germany and the Netherlands keep the GDPR default of 16.",
      },
      provisions: [
        {
          law_id: "gdpr",
          article: "Art. 8(1)",
          quote:
            "Where point (a) of Article 6(1) applies, in relation to the offer of information society services directly to a child, the processing of the personal data of a child shall be lawful where the child is at least 16 years old.",
          quote_en: null,
          layer: "eu",
          status: "in_force",
          url: GDPR_URL,
        },
        {
          law_id: "bg-zzld",
          article: "чл. 25в",
          quote:
            "Обработването на данни на субект на данни - лице, ненавършило 14 години, въз основа на съгласие по смисъла на чл. 4, т. 11 от Регламент (ЕС) 2016/679 […] е законосъобразно само ако съгласие",
          quote_en:
            "Processing the data of a data subject under 14, based on consent within the meaning of Art. 4(11) of Regulation (EU) 2016/679 […], is lawful only if consent",
          layer: "national",
          status: "in_force",
          url: "https://cpdp.bg/",
        },
      ],
      finding:
        "14- and 15-year-olds in France, and 14- and 15-year-olds in Germany and the Netherlands, can sign up without a parent's consent.",
      fix: {
        description: "Set the age per country, or ask for a parent's consent below the local age.",
        patch: "-export const MIN_SIGNUP_AGE = 14;\n+export const MIN_SIGNUP_AGE = { BG: 14, FR: 15, DE: 16, NL: 16 } as const;",
      },
    },
    citation_check: { evidence_ok: true, quotes_ok: true, draft_only: false, refs_ok: true },
    confidence: 0.88,
  },
  {
    id: "F-005",
    title: "The assistant doesn't tell candidates it's an AI",
    severity: "medium",
    jurisdictions: ["EU"],
    applies_because: "HireFlow deploys a chat assistant that talks to candidates directly.",
    chain: {
      evidence: [
        {
          file: "components/AssistantWidget.tsx",
          line_start: 22,
          line_end: 25,
          snippet: '  <header>\n    <Avatar src="/team/sanne.png" />\n    <span>Sanne from HireFlow</span>\n  </header>',
        },
      ],
      applicability: {
        profile_fields: ["ai_features.assistant"],
        explanation: "The profile classes the assistant as a transparency case under Art. 50(1).",
      },
      provisions: [
        {
          law_id: "ai-act",
          article: "Art. 50(1)",
          quote:
            "Providers shall ensure that AI systems intended to interact directly with natural persons are designed and developed in such a way that the natural persons concerned are informed that they are interacting with an AI system, unless this is obvious from the point of view of a natural person who is reasonably well-informed, observant and circumspect, taking into account the circumstances and the context of use.",
          quote_en: null,
          layer: "eu",
          status: "in_force",
          url: AIA_URL,
        },
      ],
      finding: "The widget presents the assistant as a named person with a photo and never says it's an AI.",
      fix: {
        description: "Label the assistant as an AI in the header and in its first message.",
        patch: '-    <span>Sanne from HireFlow</span>\n+    <span>HireFlow assistant (AI)</span>',
      },
    },
    citation_check: { evidence_ok: true, quotes_ok: true, draft_only: false, refs_ok: true },
    confidence: 0.83,
  },
  {
    id: "F-006",
    title: "Premium trial turns into a paid plan without a reminder",
    severity: "low",
    jurisdictions: ["EU"],
    applies_because: "Candidates are consumers, and Premium starts with a free trial.",
    chain: {
      evidence: [
        {
          file: "billing/trial.ts",
          line_start: 30,
          line_end: 33,
          snippet:
            "if (daysSince(trial.startedAt) >= 14) {\n  await billing.charge(user, PLANS.premium);\n}",
        },
      ],
      applicability: {
        profile_fields: ["business_model"],
        explanation: "The candidate side is B2C.",
      },
      provisions: [
        {
          law_id: "digital-fairness-act-com-2026-1100-draft",
          article: "Recital (69)",
          quote:
            "The practice whereby after a free trial period a paid period starts automatically without informing the consumer unduly restricts consumers’ freedom of choice.",
          quote_en: null,
          layer: "eu",
          status: "draft",
          url: DFA_URL,
        },
      ],
      finding: "The trial converts to a paid plan on day 14 without telling the candidate first.",
      fix: {
        description: "Send a reminder before the paid period starts, with the price and how to cancel.",
        patch: null,
      },
    },
    citation_check: { evidence_ok: true, quotes_ok: true, draft_only: true, refs_ok: true },
    confidence: 0.62,
  },
];

const usage = {
  prompt_tokens: 1_912_448,
  cached_tokens: 1_874_016,
  completion_tokens: 14_230,
  reasoning_tokens: 9_812,
  latency_ms: 47_300,
  cost_usd: 0.0336,
};

export const mockAudits: AuditRecord[] = [
  {
    id: "aud_7Q2k",
    revision: 2,
    target: "auditor",
    status: "done",
    stage: "done",
    source: { kind: "path", value: "demo/hireflow" },
    profile: {
      jurisdictions: [
        { code: "NL", confidence: 0.95, evidence: [{ file: "locales/nl.json", line_start: 1, line_end: 1, snippet: '{ "signup.title": "Maak een account" }' }], reasoning: "Dutch locale and EUR pricing." },
        { code: "DE", confidence: 0.92, evidence: [{ file: "locales/de.json", line_start: 1, line_end: 1, snippet: '{ "signup.title": "Konto erstellen" }' }], reasoning: "German locale." },
        { code: "BG", confidence: 0.81, evidence: [{ file: "locales/bg.json", line_start: 1, line_end: 1, snippet: '{ "signup.title": "Създай акаунт" }' }], reasoning: "Bulgarian locale." },
        { code: "FR", confidence: 0.58, evidence: [{ file: "locales/fr.json", line_start: 1, line_end: 1, snippet: '{ "signup.title": "Créer un compte" }' }], reasoning: "French locale but no French pricing page." },
      ],
      business_model: { value: "both", confidence: 0.9, evidence: [{ file: "billing/plans.ts", line_start: 5, line_end: 18, snippet: "employer: { seats: true }, premium: { audience: 'candidate' }" }], reasoning: "Employers buy seats; candidates can buy Premium." },
      minors: { value: "possible", age_gates: [{ threshold: 14, evidence: [{ file: "config/signup.ts", line_start: 3, line_end: 3, snippet: "export const MIN_SIGNUP_AGE = 14;" }] }], confidence: 0.88, evidence: [], reasoning: "Sign-up allows 14-year-olds, for internships." },
      ai_features: [
        { id: "cv-ranking", name: "CV ranking", ai_act_role: "provider", risk_class: "high_risk", legal_basis: "Annex III point 4(a)", evidence: [{ file: "services/ranking/score.ts", line_start: 8, line_end: 14, snippet: "rankCandidates(jobId)" }], confidence: 0.93, reasoning: "Filters job applications with an in-house model." },
        { id: "assistant", name: "Candidate assistant", ai_act_role: "deployer", risk_class: "transparency", legal_basis: "Art. 50(1)", evidence: [{ file: "components/AssistantWidget.tsx", line_start: 1, line_end: 40, snippet: "AssistantWidget" }], confidence: 0.84, reasoning: "Chat assistant built on a third-party model." },
      ],
      gdpr_roles: [
        { data_flow: "candidate-profiles", role: "controller", evidence: [{ file: "app/signup/actions.ts", line_start: 12, line_end: 13, snippet: "db.candidates.create(form)" }], confidence: 0.9, reasoning: "HireFlow decides why and how candidate data is used." },
        { data_flow: "employer-uploads", role: "processor", evidence: [{ file: "app/employer/import.ts", line_start: 4, line_end: 9, snippet: "importApplicants(csv)" }], confidence: 0.74, reasoning: "Employers upload their own applicant lists." },
      ],
      conflicts: [
        { description: "French locale exists, but there's no French pricing page.", resolution: "Treated FR as a possible jurisdiction (confidence 0.58).", evidence: [{ file: "locales/fr.json", line_start: 1, line_end: 1, snippet: "" }] },
      ],
      overrides: [{ field: "business_model", value: "both", note: "Confirmed by the team: candidates can buy Premium." }],
    },
    findings: mockFindings,
    overrides: [{ field: "business_model", value: "both", note: "Confirmed by the team: candidates can buy Premium." }],
    usage,
    context_tokens: null,
    corpus_version: "corpus-2026-12-14",
    prompt_version: "auditor@p3",
    cache_key: "hireflow:1f9c",
    error: null,
    created_at: "2026-12-14T20:58:00Z",
    updated_at: "2026-12-14T21:03:00Z",
    disclaimer: DISCLAIMER,
  },
  {
    id: "aud_9Xm1",
    revision: 1,
    target: "auditor",
    status: "stage1",
    stage: "stage1",
    source: { kind: "git", value: "https://github.com/example/hireflow-flip-age-16" },
    profile: null,
    findings: [],
    overrides: [],
    usage: { prompt_tokens: 1_908_112, cached_tokens: 0, completion_tokens: 0, reasoning_tokens: 0, latency_ms: 0, cost_usd: 0 },
    context_tokens: null,
    corpus_version: "corpus-2026-12-14",
    prompt_version: "auditor@p3",
    cache_key: null,
    error: null,
    created_at: "2026-12-14T21:10:00Z",
    // Started 48 s ago, so the sample progress view shows a running clock.
    updated_at: new Date(Date.now() - 48_000).toISOString(),
    disclaimer: DISCLAIMER,
  },
];

// ---------- Eval ----------

export const mockExperiments: Experiment[] = [
  {
    id: "exp_auditor_p3",
    dataset_id: "hireflow",
    target: "auditor",
    prompt_version: "auditor@p3",
    status: "done",
    aggregate: { precision: 0.83, recall: 0.78, f1: 0.8, f1_strict: 0.71, decoy_fp: 0, "profile.overall": 0.9, "citation.quote_validity": 0.97, "judge.real_issue": 0.86, "usage.cost_usd": 1.42 },
    created_at: "2026-12-14T19:40:00Z",
  },
  {
    id: "exp_rag_v1",
    dataset_id: "hireflow",
    target: "rag",
    prompt_version: "rag-baseline@v1",
    status: "done",
    aggregate: { precision: 0.61, recall: 0.44, f1: 0.51, f1_strict: 0.38, decoy_fp: 2, "profile.overall": 0.65, "citation.quote_validity": 0.88, "judge.real_issue": 0.58, "usage.cost_usd": 0.21 },
    created_at: "2026-12-14T19:55:00Z",
  },
  {
    id: "exp_auditor_p2",
    dataset_id: "hireflow",
    target: "auditor",
    prompt_version: "auditor@p2",
    status: "done",
    aggregate: { precision: 0.74, recall: 0.7, f1: 0.72, f1_strict: 0.62, decoy_fp: 1, "profile.overall": 0.85, "citation.quote_validity": 0.93, "judge.real_issue": 0.79, "usage.cost_usd": 1.38 },
    created_at: "2026-12-14T17:20:00Z",
  },
];

export const mockDatasetItems: DatasetItem[] = [
  { id: "item_base", dataset_id: "hireflow", variant: "base", input: { repo_path: "demo/hireflow", patch: null }, expected_ref: "eval/answer-keys/base.json", metadata: { planted_findings: 6, decoys: 3 } },
  { id: "item_flip_age16", dataset_id: "hireflow", variant: "flip-age-16", input: { repo_path: "demo/hireflow", patch: "-export const MIN_SIGNUP_AGE = 14;\n+export const MIN_SIGNUP_AGE = 16;" }, expected_ref: "eval/answer-keys/flip-age-16.json", metadata: { expect: "F-004 disappears" } },
  { id: "item_flip_human_review", dataset_id: "hireflow", variant: "flip-human-review", input: { repo_path: "demo/hireflow", patch: "+  await reviewQueue.add(jobId, scored);" }, expected_ref: "eval/answer-keys/flip-human-review.json", metadata: { expect: "F-001 and F-002 disappear" } },
  { id: "item_decoy_consent", dataset_id: "hireflow", variant: "decoy-consent-present", input: { repo_path: "demo/hireflow", patch: "+  if (!form.healthConsent) delete form.accommodationNeeds;" }, expected_ref: "eval/answer-keys/decoy-consent.json", metadata: { expect: "No Art. 9 finding" } },
  { id: "item_flip_b2b", dataset_id: "hireflow", variant: "flip-b2b-only", input: { repo_path: "demo/hireflow", patch: "-  premium: { audience: 'candidate' }," }, expected_ref: "eval/answer-keys/flip-b2b.json", metadata: { expect: "F-006 disappears" } },
];

export const mockTraces: Trace[] = [
  { id: "tr_a1", name: "audit hireflow (rev 2)", kind: "audit", audit_id: "aud_7Q2k", metadata: { prompt_version: "auditor@p3", corpus_version: "corpus-2026-12-14" }, created_at: "2026-12-14T21:02:10Z", ended_at: "2026-12-14T21:03:00Z" },
  { id: "tr_a0", name: "audit hireflow (rev 1)", kind: "audit", audit_id: "aud_7Q2k", metadata: { prompt_version: "auditor@p3" }, created_at: "2026-12-14T20:58:00Z", ended_at: "2026-12-14T21:00:05Z" },
  { id: "tr_c1", name: "chat: Does the AI Act apply to our CV ranking?", kind: "chat", audit_id: "aud_7Q2k", metadata: {}, created_at: "2026-12-14T21:05:00Z", ended_at: "2026-12-14T21:05:04Z" },
  { id: "tr_j1", name: "judge F-001", kind: "judge", audit_id: "aud_7Q2k", metadata: { judge_model: "subq-snap", self_judge: false }, created_at: "2026-12-14T21:03:01Z", ended_at: "2026-12-14T21:03:09Z" },
  { id: "tr_e1", name: "experiment item flip-age-16", kind: "experiment_item", audit_id: null, metadata: { experiment_id: "exp_auditor_p3" }, created_at: "2026-12-14T19:41:00Z", ended_at: "2026-12-14T19:42:40Z" },
];

const t0 = Date.parse("2026-12-14T20:58:00Z");
const at = (s: number) => new Date(t0 + s * 1000).toISOString();

export const mockObservations: Observation[] = [
  { id: "ob_pack", trace_id: "tr_a0", parent_id: null, type: "span", name: "pack", input: { repo: "demo/hireflow", corpus: "corpus-2026-12-14" }, output: { files: 412, law_texts: 17, tokens: 1_908_112 }, usage: null, model: null, prompt_version: null, latency_ms: 2_100, cost_usd: null, level: "default", status_message: null, started_at: at(0), ended_at: at(2.1) },
  { id: "ob_s1", trace_id: "tr_a0", parent_id: null, type: "span", name: "stage1", input: null, output: { jurisdictions: ["NL", "DE", "BG", "FR"] }, usage: null, model: null, prompt_version: "auditor@p3", latency_ms: 46_800, cost_usd: null, level: "default", status_message: null, started_at: at(2.1), ended_at: at(48.9) },
  { id: "ob_s1_gen", trace_id: "tr_a0", parent_id: "ob_s1", type: "generation", name: "savant: applicability profile", input: { messages: "[system] + [repo + law, 1.9M tokens] + [stage 1 task]" }, output: { profile: "see audit" }, usage: { prompt_tokens: 1_908_112, cached_tokens: 0, completion_tokens: 6_420, reasoning_tokens: 4_100 }, model: "subq-savant-1.4", prompt_version: "auditor@p3", latency_ms: 46_500, cost_usd: 0.194, level: "default", status_message: null, started_at: at(2.3), ended_at: at(48.8) },
  { id: "ob_s2", trace_id: "tr_a0", parent_id: null, type: "span", name: "stage2", input: null, output: { findings: 7 }, usage: null, model: null, prompt_version: "auditor@p3", latency_ms: 61_000, cost_usd: null, level: "default", status_message: null, started_at: at(48.9), ended_at: at(109.9) },
  { id: "ob_s2_gen", trace_id: "tr_a0", parent_id: "ob_s2", type: "generation", name: "savant: findings", input: { messages: "[cached prefix 1.9M] + [profile] + [stage 2 task]" }, output: { findings: 7 }, usage: { prompt_tokens: 1_912_448, cached_tokens: 1_874_016, completion_tokens: 14_230, reasoning_tokens: 9_812 }, model: "subq-savant-1.4", prompt_version: "auditor@p3", latency_ms: 60_400, cost_usd: 0.0336, level: "default", status_message: null, started_at: at(49), ended_at: at(109.4) },
  { id: "ob_verify", trace_id: "tr_a0", parent_id: null, type: "span", name: "verify", input: { findings: 7 }, output: { kept: 6, dropped: 1, reason: "F-007 quote not found in law text" }, usage: null, model: null, prompt_version: null, latency_ms: 380, cost_usd: null, level: "error", status_message: "1 finding dropped: quote not found in gdpr.txt", started_at: at(109.9), ended_at: at(110.3) },
];

export const mockScores: Score[] = [
  { id: "sc1", trace_id: "tr_a0", observation_id: "ob_verify", finding_id: null, name: "citation.quote_validity", value: 0.97, data_type: "numeric", source: "deterministic", comment: null, created_at: at(111) },
  { id: "sc2", trace_id: "tr_a0", observation_id: null, finding_id: "F-001", name: "judge.real_issue", value: 0.94, data_type: "numeric", source: "llm_judge", comment: "Evidence and provision fit well; fix is concrete.", created_at: at(120) },
  { id: "sc3", trace_id: "tr_a0", observation_id: null, finding_id: "F-006", name: "judge.real_issue", value: 0.41, data_type: "numeric", source: "llm_judge", comment: "Relies only on a draft recital.", created_at: at(121) },
  { id: "sc4", trace_id: "tr_a0", observation_id: null, finding_id: "F-003", name: "human_agrees", value: true, data_type: "boolean", source: "human", comment: null, created_at: at(400) },
];

export const mockAnnotationQueue: AnnotationQueueItem[] = mockFindings.slice(0, 4).map((f, i) => ({
  id: `ann_${i + 1}`,
  audit_id: "aud_7Q2k",
  experiment_id: null,
  trace_id: "tr_a0",
  variant: null,
  finding: f,
  judge: {
    evidence: [5, 4, 5, 4][i],
    applicability: [5, 4, 4, 5][i],
    provision_fit: [4, 5, 5, 4][i],
    fix: [4, 3, 5, 4][i],
    real_issue: [0.94, 0.81, 0.9, 0.77][i],
    comment: [
      "Evidence shows the auto-reject clearly; both provisions fit.",
      "Art. 22 fits. The email wording point is a side note.",
      "Clear health-data flow to a third party.",
      "Correctly separates BG (14) from FR, DE and NL.",
    ][i],
    self_judge: false,
    model: "subq-snap",
  },
  expected: null,
  created_at: "2026-12-14T21:04:00Z",
}));

export const mockChatReply =
  "Likely yes, as high-risk. Annex III, point 4(a) of the AI Act covers AI systems used to analyse and filter job applications and to evaluate candidates, and services/ranking/score.ts (lines 8–14) does exactly that. As the provider, HireFlow must design it so people can effectively oversee it (Art. 14(1)); today it rejects applicants with no review step (see finding F-001). This is sample output while the engine isn't connected.";
