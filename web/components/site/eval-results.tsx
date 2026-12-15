"use client";

import Link from "next/link";
import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { REPO_URL } from "@/lib/config";
import { cn } from "@/lib/utils";

type Row = { label: string; full: string; rag: string; better?: "full" | "rag" };

type Experiment = { id: string; tab: string; caption: string; rows: Row[]; summary: ReactNode; links: ReactNode };

const link = "text-eu hover:underline";

/**
 * Means over 5 test cases, one run each, judged by SubQ Snap (15 Dec 2026).
 * Quillon: eval/results/2026-12-15-quillon-summary.md. HireFlow: eval/results/2026-12-15-summary.md.
 */
const experiments: Experiment[] = [
  {
    id: "quillon",
    tab: "Quillon",
    caption: "Quillon: 776k tokens of code, 17 problems that each span two to four folders. 5 test cases, one run each.",
    rows: [
      { label: "F1 against the answer key", full: "0.83", rag: "0.70", better: "full" },
      { label: "Recall: problems found", full: "0.89", rag: "0.60", better: "full" },
      { label: "Precision", full: "0.79", rag: "0.87", better: "rag" },
      { label: "Flip consistency", full: "0.85", rag: "0.60", better: "full" },
      { label: "Law quotes verified", full: "98.1%", rag: "98.7%", better: "rag" },
      { label: "Decoys flagged, all 5 cases", full: "2", rag: "0", better: "rag" },
      { label: "Tokens sent per case, all passes", full: "7.93M", rag: "0.66M" },
      { label: "Cost per case", full: "$0.27", rag: "$0.08", better: "rag" },
      { label: "Time per case", full: "30 min", rag: "37 min", better: "full" },
    ],
    summary: (
      <>
        <span className="font-medium text-ink">Full context wins where the problems span folders.</span> Every
        Quillon problem does, so recall here is cross-file recall. It scored higher in 4 of 5 cases, one of them
        nearly a tie. The price is precision: it flagged 2 compliant decoys, retrieval none.
      </>
    ),
    links: (
      <>
        <Link href="/inside#experiments" className={link}>
          About this test
        </Link>
        <Link href="/inside#graded" className={link}>
          How we grade it
        </Link>
      </>
    ),
  },
  {
    id: "hireflow",
    tab: "HireFlow",
    caption: "HireFlow: 70k tokens of code with planted problems. 5 test cases, one run each.",
    rows: [
      { label: "F1 against the answer key", full: "0.68", rag: "0.75", better: "rag" },
      { label: "Recall: problems found", full: "0.71", rag: "0.74", better: "rag" },
      { label: "Precision", full: "0.82", rag: "0.79", better: "full" },
      { label: "Flip consistency", full: "0.63", rag: "0.74", better: "rag" },
      { label: "Law quotes verified", full: "100%", rag: "98.3%", better: "full" },
      { label: "Decoys flagged, all 5 cases", full: "0", rag: "0" },
      { label: "Tokens sent per case, all passes", full: "5.87M", rag: "0.66M" },
      { label: "Cost per case", full: "$0.23", rag: "$0.07", better: "rag" },
      { label: "Time per case", full: "29 min", rag: "22 min", better: "rag" },
    ],
    summary: (
      <>
        <span className="font-medium text-ink">Retrieval is ahead on HireFlow.</span> Its 70k tokens of code fit
        inside retrieval&apos;s 100k code budget, so this mostly tests the whole law against retrieved law. One
        full-context case is an outlier with 2 findings; without it, full context averages 0.80 against 0.77. The
        outlier stays in the headline.
      </>
    ),
    links: (
      <>
        <a href={`${REPO_URL}/blob/main/eval/results/2026-12-15-summary.md`} className={link}>
          Full results
        </a>
        <Link href="/inside#graded" className={link}>
          How we grade it
        </Link>
      </>
    ),
  },
];

/** The full-context vs retrieval results, one tab per test app. Quillon first: it is the cross-file test. */
export function EvalResults() {
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const e = experiments[active];

  const onKey = (ev: KeyboardEvent) => {
    const step = ev.key === "ArrowRight" ? 1 : ev.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    ev.preventDefault();
    const next = (active + step + experiments.length) % experiments.length;
    setActive(next);
    tabs.current[next]?.focus();
  };

  return (
    <div className="rounded-xl border border-rule bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rule px-5 py-3">
        <div
          role="tablist"
          aria-label="Test app"
          onKeyDown={onKey}
          className="inline-flex rounded-lg border border-rule bg-surface p-0.5 text-[0.85rem]"
        >
          {experiments.map((x, i) => (
            <button
              key={x.id}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              id={`eval-tab-${x.id}`}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-controls={`eval-panel-${x.id}`}
              tabIndex={i === active ? 0 : -1}
              onClick={() => setActive(i)}
              className={cn(
                "rounded-md px-3 py-1 transition-colors",
                i === active ? "bg-eu text-white" : "text-quiet hover:text-ink",
              )}
            >
              {x.tab}
            </button>
          ))}
        </div>
        <p className="text-[0.8rem] text-quiet">Better value in bold</p>
      </div>

      <div role="tabpanel" id={`eval-panel-${e.id}`} aria-labelledby={`eval-tab-${e.id}`}>
        <p className="px-5 pt-3 text-[0.85rem] leading-[1.5] text-quiet">{e.caption}</p>
        <table className="w-full border-collapse text-[0.95rem]">
          <thead>
            <tr className="border-b border-rule text-left text-[0.85rem] text-quiet">
              <th scope="col" className="px-5 py-3 font-normal">
                Mean per case
              </th>
              <th scope="col" className="w-28 px-3 py-3 text-right font-normal">
                Full context
              </th>
              <th scope="col" className="w-24 py-3 pl-3 pr-5 text-right font-normal">
                RAG
              </th>
            </tr>
          </thead>
          <tbody>
            {e.rows.map((r) => (
              <tr key={r.label} className="border-b border-rule/70 last:border-0">
                <th scope="row" className="px-5 py-2.5 text-left font-normal">
                  {r.label}
                </th>
                <td className={cn("px-3 py-2.5 text-right", r.better === "full" ? "font-semibold" : "text-quiet")}>
                  {r.full}
                </td>
                <td className={cn("py-2.5 pl-3 pr-5 text-right", r.better === "rag" ? "font-semibold" : "text-quiet")}>
                  {r.rag}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="space-y-2 border-t border-rule px-5 py-4 text-[0.85rem] leading-[1.55] text-quiet">
          <p>{e.summary}</p>
          <p>One run per case, judged by SubQ Snap. Not legal advice.</p>
          <p className="flex flex-wrap gap-x-5 gap-y-1">{e.links}</p>
        </div>
      </div>
    </div>
  );
}
