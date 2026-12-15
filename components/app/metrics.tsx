import { cn } from "@/lib/utils";

type Scale = "ratio" | "count" | "usd";

/** Aggregate metric names as the engine reports them. lowerBetter flips the colour of a change. */
export const METRICS: { key: string; label: string; scale: Scale; judged?: boolean; lowerBetter?: boolean }[] = [
  { key: "f1", label: "F1", scale: "ratio" },
  { key: "precision", label: "Precision", scale: "ratio" },
  { key: "recall", label: "Recall", scale: "ratio" },
  { key: "f1_strict", label: "F1, exact lines", scale: "ratio" },
  { key: "decoy_fp", label: "False alarms on decoys", scale: "count", lowerBetter: true },
  { key: "profile.overall", label: "Which laws apply", scale: "ratio" },
  { key: "citation.quote_validity", label: "Quotes match the law", scale: "ratio" },
  { key: "judge.real_issue", label: "Real issue, per judge", scale: "ratio", judged: true },
  { key: "usage.cost_usd", label: "Cost", scale: "usd", lowerBetter: true },
];

export function fmtMetric(v: number | undefined, scale: Scale) {
  if (v == null) return "\u2013";
  if (scale === "ratio") return `${Math.round(v * 100)}%`;
  if (scale === "usd") return `$${v.toFixed(2)}`;
  return Number.isInteger(v) ? String(v) : v.toFixed(2);
}

export function fmtDelta(d: number, scale: Scale) {
  const sign = d > 0 ? "+" : d < 0 ? "\u2212" : "";
  const a = Math.abs(d);
  if (scale === "ratio") return `${sign}${Math.round(a * 100)} pts`;
  if (scale === "usd") return `${sign}$${a.toFixed(2)}`;
  return `${sign}${Number.isInteger(a) ? a : a.toFixed(2)}`;
}

const MODEL_NAMES: Record<string, string> = { "subq-snap": "SubQ Snap", "subq-savant-1.4": "SubQ Savant" };

/**
 * Who graded it. The default judge is SubQ Snap, a different model from the auditor (Savant), so it is not
 * self-judged; the "self-judged" label appears only when the engine says so.
 */
export function JudgeTag({ model, self }: { model?: string | null; self?: boolean }) {
  const name = model ? (MODEL_NAMES[model] ?? model) : "LLM judge";
  return (
    <span
      title={self ? "Savant grades its own findings. Human review calibrates it." : `Graded by ${name}. Human review calibrates it.`}
      className={cn(
        "rounded border px-1 text-[0.68rem] font-medium text-ink",
        self ? "border-gold bg-[#FFCC0026]" : "border-rule bg-white"
      )}
    >
      {self ? "self-judged" : name}
    </span>
  );
}

export function TargetPill({ target }: { target: "auditor" | "rag" }) {
  return (
    <span
      className={cn(
        "rounded-md px-1.5 py-0.5 text-[0.75rem] font-medium",
        target === "auditor" ? "bg-eu text-white" : "bg-[#56607A1A] text-ink"
      )}
    >
      {target === "auditor" ? "Full context" : "RAG baseline"}
    </span>
  );
}
