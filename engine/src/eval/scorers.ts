import type { AnswerKey, ApplicabilityProfile, Finding } from "../contract.ts";

type ExpProfile = AnswerKey["expected_profile"];

export function scoreProfile(p: ApplicabilityProfile, e: ExpProfile): { field_accuracy: Record<string, number>; overall: number } {
  const pred = new Set(p.jurisdictions.map((j) => j.code.toUpperCase()));
  const want = new Set(e.jurisdictions.map((j) => j.toUpperCase()));
  const inter = [...want].filter((x) => pred.has(x)).length;
  const union = new Set([...pred, ...want]).size;
  const jurisdictions = union ? inter / union : 1;
  const business_model = p.business_model.value === e.business_model ? 1 : 0;
  const minors = p.minors.value === e.minors ? 1 : (p.minors.value === "possible" || e.minors === "possible") ? 0.5 : 0;
  const used = new Set<number>();
  const ai_features = e.ai_features.length
    ? e.ai_features.reduce((sum, want) => {
        let best = 0;
        let bestIdx = -1;
        p.ai_features.forEach((f, i) => {
          if (used.has(i)) return;
          const s = f.risk_class === want.risk_class ? (f.ai_act_role === want.ai_act_role ? 1 : 0.5) : 0;
          if (s > best) { best = s; bestIdx = i; }
        });
        if (bestIdx >= 0) used.add(bestIdx);
        return sum + best;
      }, 0) / e.ai_features.length
    : (p.ai_features.length ? 0.5 : 1);
  const roles = p.gdpr_roles.map((g) => g.role);
  const gdpr_roles = e.gdpr_roles.length
    ? e.gdpr_roles.filter((g) => roles.includes(g.role)).length / e.gdpr_roles.length
    : 1;
  const field_accuracy = { jurisdictions, business_model, minors, ai_features, gdpr_roles };
  const vals = Object.values(field_accuracy);
  return { field_accuracy, overall: vals.reduce((a, b) => a + b, 0) / vals.length };
}

export function scoreCitations(findings: Finding[]): { evidence_valid: number; quotes_valid: number } {
  if (!findings.length) return { evidence_valid: 1, quotes_valid: 1 };
  return {
    evidence_valid: findings.filter((f) => f.citation_check.evidence_ok).length / findings.length,
    quotes_valid: findings.filter((f) => f.citation_check.quotes_ok).length / findings.length,
  };
}

/** Cohen's kappa for two raters over the same items. */
export function cohenKappa(a: string[], b: string[]): number {
  const n = Math.min(a.length, b.length);
  if (!n) return 0;
  const labels = [...new Set([...a, ...b])];
  const po = a.slice(0, n).filter((x, i) => x === b[i]).length / n;
  const pe = labels.reduce((s, l) => s + (a.slice(0, n).filter((x) => x === l).length / n) * (b.slice(0, n).filter((x) => x === l).length / n), 0);
  return pe === 1 ? 1 : Math.round(((po - pe) / (1 - pe)) * 1e6) / 1e6;
}
