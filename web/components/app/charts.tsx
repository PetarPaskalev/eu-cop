"use client";

import { cn } from "@/lib/utils";

/**
 * Small, dependency-free charts for comparing the full-context auditor with the RAG baseline.
 * Form: emphasis (full context in EU blue is the point; RAG in quiet grey is the context), so identity is never
 * colour alone: every chart has a legend and direct value labels, and every mark has a hover/focus tooltip.
 */

export type Side = "full" | "rag";
const FILL: Record<Side, string> = { full: "bg-eu", rag: "bg-quiet/60" };
const DOT: Record<Side, string> = { full: "bg-eu ring-surface", rag: "bg-quiet ring-surface" };
export const SIDE_LABEL: Record<Side, string> = { full: "Full context", rag: "RAG baseline" };

export function Legend({ className }: { className?: string }) {
  return (
    <ul className={cn("flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.8rem] text-quiet", className)}>
      {(["full", "rag"] as const).map((s) => (
        <li key={s} className="inline-flex items-center gap-1.5">
          <span aria-hidden className={cn("size-2.5 rounded-[3px]", FILL[s])} />
          {SIDE_LABEL[s]}
        </li>
      ))}
    </ul>
  );
}

const pct = (v: number) => `${Math.round(v * 100)}%`;

/** One row per metric, two bars each (meter list): the same 0–100% scale for every row. */
export function PairBars({ rows }: { rows: { label: string; hint: string; full: number | null; rag: number | null }[] }) {
  return (
    <ul className="space-y-4">
      {rows.map((r) => (
        <li key={r.label} className="group relative grid grid-cols-[minmax(8rem,11rem)_1fr] items-center gap-x-4 gap-y-1 rounded-md" tabIndex={0}>
          <span>
            <span className="block text-[0.9rem] font-medium">{r.label}</span>
            <span className="block text-[0.75rem] text-quiet">{r.hint}</span>
          </span>
          <span className="space-y-[2px]">
            {(["full", "rag"] as const).map((s) => {
              const v = r[s];
              return (
                <span key={s} className="flex items-center gap-2">
                  <span className="relative h-3 flex-1 overflow-hidden rounded-r-[4px] bg-rule/40">
                    {v != null && (
                      <span
                        className={cn("absolute inset-y-0 left-0 rounded-r-[4px]", FILL[s])}
                        style={{ width: `${Math.max(v * 100, 1)}%` }}
                      />
                    )}
                  </span>
                  <span className={cn("w-10 text-right text-[0.8rem] tabular-nums", s === "full" ? "font-semibold" : "text-quiet")}>
                    {v == null ? "–" : pct(v)}
                  </span>
                </span>
              );
            })}
          </span>
          <Tip>
            {r.label}: {SIDE_LABEL.full} {r.full == null ? "–" : pct(r.full)} · {SIDE_LABEL.rag} {r.rag == null ? "–" : pct(r.rag)}
          </Tip>
        </li>
      ))}
    </ul>
  );
}

/** Dumbbell per test case: where each approach scored, and the gap between them, on one 0–100% axis. */
type DumbbellRow = {
  label: string;
  full: number | null;
  rag: number | null;
  /** What a missing value means: still "running" (default) or "failed". */
  fullNote?: string;
  ragNote?: string;
  detail?: string;
};

export function Dumbbell({ rows }: { rows: DumbbellRow[] }) {
  return (
    <div>
      <ul className="space-y-1">
        {rows.map((r) => {
          const lo = Math.min(r.full ?? r.rag ?? 0, r.rag ?? r.full ?? 0);
          const hi = Math.max(r.full ?? r.rag ?? 0, r.rag ?? r.full ?? 0);
          return (
            <li key={r.label} tabIndex={0} className="group relative grid grid-cols-[minmax(8rem,11rem)_1fr_3.5rem] items-center gap-4 rounded-md py-1.5 hover:bg-paper">
              <span className="truncate text-[0.88rem]" title={r.label}>
                {r.label}
                <span className="sr-only">
                  : {SIDE_LABEL.full} {r.full == null ? (r.fullNote ?? "running") : pct(r.full)}, {SIDE_LABEL.rag}{" "}
                  {r.rag == null ? (r.ragNote ?? "running") : pct(r.rag)}
                </span>
              </span>
              <span className="relative h-4">
                <span aria-hidden className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-rule" />
                {r.full != null && r.rag != null && (
                  <span
                    aria-hidden
                    className="absolute top-1/2 h-[2px] -translate-y-1/2 bg-quiet/40"
                    style={{ left: `${lo * 100}%`, width: `${(hi - lo) * 100}%` }}
                  />
                )}
                {(["rag", "full"] as const).map((s) =>
                  r[s] == null ? null : (
                    <span
                      key={s}
                      aria-hidden
                      className={cn("absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2", DOT[s])}
                      style={{ left: `${(r[s] as number) * 100}%` }}
                    />
                  )
                )}
              </span>
              <span className="text-right text-[0.8rem] tabular-nums">
                {r.full != null && r.rag != null ? (
                  <Gap d={r.full - r.rag} />
                ) : (
                  <span className="text-quiet">{r.fullNote === "failed" || r.ragNote === "failed" ? "failed" : "running"}</span>
                )}
              </span>
              <Tip>
                {r.label}: {SIDE_LABEL.full} {r.full == null ? (r.fullNote ?? "running") : pct(r.full)} · {SIDE_LABEL.rag}{" "}
                {r.rag == null ? (r.ragNote ?? "running") : pct(r.rag)}
                {r.detail ? ` · ${r.detail}` : ""}
              </Tip>
            </li>
          );
        })}
      </ul>
      <div aria-hidden className="mt-1 grid grid-cols-[minmax(8rem,11rem)_1fr_3.5rem] gap-4 text-[0.7rem] text-quiet">
        <span />
        <span className="flex justify-between">
          <span>0%</span>
          <span>50%</span>
          <span>100%</span>
        </span>
        <span />
      </div>
    </div>
  );
}

function Gap({ d }: { d: number }) {
  const pts = Math.round(d * 100);
  return (
    <span className={cn(pts > 0 ? "font-semibold text-eu" : pts < 0 ? "text-violation" : "text-quiet")}>
      {pts > 0 ? "+" : pts < 0 ? "−" : "±"}
      {Math.abs(pts)}
    </span>
  );
}

/** Two values side by side (full context first) with a one-line ratio. */
export function StatPair({ label, full, rag, fmt }: { label: string; full: number | null; rag: number | null; fmt: (v: number) => string }) {
  const ratio = full != null && rag != null && rag > 0 ? full / rag : null;
  return (
    <div className="rounded-xl border border-rule bg-surface px-4 py-3.5">
      <p className="text-[0.8rem] text-quiet">{label}</p>
      <p className="mt-1.5 flex items-baseline gap-2.5">
        <span className="text-[1.5rem] font-semibold leading-none">{full == null ? "\u2013" : fmt(full)}</span>
        <span className="text-[0.9rem] text-quiet">vs {rag == null ? "\u2013" : fmt(rag)}</span>
        {ratio != null && <span className="ml-auto text-[0.75rem] text-quiet">{`${ratio.toFixed(1)}\u00d7 RAG`}</span>}
      </p>
    </div>
  );
}

function Tip({ children }: { children: React.ReactNode }) {
  return (
    <span
      role="tooltip"
      className="pointer-events-none absolute -top-8 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded-md border border-rule bg-surface px-2 py-1 text-[0.75rem] shadow-sm group-hover:block group-focus-visible:block"
    >
      {children}
    </span>
  );
}
