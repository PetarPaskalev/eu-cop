"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";

import { JudgeTag, METRICS, TargetPill, fmtDelta, fmtMetric } from "@/components/app/metrics";
import { ErrorNote, Loading, PageHeader } from "@/components/app/ui";
import { itemFailed, useExperimentDetail, useExperiments } from "@/lib/api";
import { cn } from "@/lib/utils";

export default function ComparePage() {
  return (
    <Suspense fallback={<Loading />}>
      <Compare />
    </Suspense>
  );
}

const mean = (xs: number[]) => (xs.length ? xs.reduce((x, y) => x + y, 0) / xs.length : undefined);

function Compare() {
  const params = useSearchParams();
  const { data, error, isLoading } = useExperiments();
  const da = useExperimentDetail(params.get("a"));
  const db = useExperimentDetail(params.get("b"));
  if (error) return <ErrorNote error={error} />;
  if (isLoading || !data) return <Loading />;

  const a = data.find((e) => e.id === params.get("a"));
  const b = data.find((e) => e.id === params.get("b"));
  if (!a || !b) return <p className="p-6 text-quiet">Pick two experiments on the Experiments page.</p>;

  // A run that is still going has no aggregate yet: compare both on the test cases they have both finished.
  // Failed test cases (SubQ error, timeout) have no scores: leave them out of the common set.
  const ia = new Map((da.data?.items ?? []).filter((i) => !itemFailed(i)).map((i) => [i.item_id, i.scores]));
  const ib = new Map((db.data?.items ?? []).filter((i) => !itemFailed(i)).map((i) => [i.item_id, i.scores]));
  const both = [...ia.keys()].filter((k) => ib.has(k));
  const partial = a.status === "running" || b.status === "running";
  const value = (items: Map<string, Record<string, number>>, agg: Record<string, number>, key: string) =>
    partial && both.length
      ? mean(both.map((k) => items.get(k)![key]).filter((v): v is number => typeof v === "number"))
      : agg[key];

  return (
    <>
      <PageHeader title="Compare" back={{ href: "/evals", label: "Experiments" }} />
      <div className="mx-auto max-w-4xl p-6">
        {partial && (
          <p className="mb-4 text-[0.85rem] text-quiet">
            {both.length
              ? `Still running: average over the ${both.length} test case${both.length === 1 ? "" : "s"} both have finished.`
              : "Still running: no test case has finished in both yet."}
          </p>
        )}
        <div className="grid grid-cols-[10rem_1fr_1fr_5rem] items-end gap-4 pb-3 text-[0.85rem]">
          <span />
          {[a, b].map((e) => (
            <span key={e.id} className="space-y-1">
              <TargetPill target={e.target} />
              <span className="block font-mono text-[0.8rem]">{e.prompt_version}</span>
            </span>
          ))}
          <span className="text-right text-quiet">Change</span>
        </div>
        <ul className="divide-y divide-rule rounded-xl border border-rule bg-surface">
          {METRICS.map((m) => {
            const va = value(ia, a.aggregate, m.key) ?? 0;
            const vb = value(ib, b.aggregate, m.key) ?? 0;
            const max = m.scale === "ratio" ? 1 : Math.max(va, vb, 1e-9);
            const delta = vb - va;
            const better = m.lowerBetter ? delta < 0 : delta > 0;
            const worse = m.lowerBetter ? delta > 0 : delta < 0;
            return (
              <li key={m.key} className="grid grid-cols-[10rem_1fr_1fr_5rem] items-center gap-4 px-4 py-3.5">
                <span className="inline-flex items-center gap-1.5 text-[0.88rem]">
                  {m.label} {m.judged && <JudgeTag model="subq-snap" />}
                </span>
                {[
                  { v: va, e: a },
                  { v: vb, e: b },
                ].map(({ v, e }) => (
                  <span key={e.id} className="flex items-center gap-2">
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-paper">
                      <span
                        className={cn("block h-full rounded-full", e.target === "auditor" ? "bg-eu" : "bg-quiet/50")}
                        style={{ width: `${(v / max) * 100}%` }}
                      />
                    </span>
                    <span className="w-14 text-right text-[0.85rem] tabular-nums">{fmtMetric(v, m.scale)}</span>
                  </span>
                ))}
                <span className={cn("text-right text-[0.85rem] font-medium tabular-nums", better ? "text-eu" : worse ? "text-violation" : "text-quiet")}>
                  {fmtDelta(delta, m.scale)}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}
