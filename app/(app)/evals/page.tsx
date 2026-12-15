"use client";

import { useState } from "react";
import Link from "next/link";

import { JudgeTag, METRICS, TargetPill, fmtMetric } from "@/components/app/metrics";
import { ErrorNote, Loading, PageHeader } from "@/components/app/ui";
import { useExperiments } from "@/lib/api";
import { fmtDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export default function ExperimentsPage() {
  const { data, error, isLoading } = useExperiments();
  const [picked, setPicked] = useState<string[]>([]);

  const toggle = (id: string) =>
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id].slice(-2)));

  return (
    <>
      <PageHeader title="Experiments">
        {picked.length === 2 ? (
          <Link
            href={`/evals/compare?a=${picked[0]}&b=${picked[1]}`}
            className="h-9 rounded-lg bg-eu px-3.5 text-[0.9rem] font-medium leading-9 text-white"
          >
            Compare 2
          </Link>
        ) : (
          <span className="text-[0.85rem] text-quiet">Pick two to compare</span>
        )}
      </PageHeader>

      {error ? (
        <ErrorNote error={error} />
      ) : isLoading || !data ? (
        <Loading />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[56rem] border-collapse bg-white text-left text-[0.88rem]">
            <thead>
              <tr className="border-b border-rule text-[0.78rem] text-quiet">
                <th scope="col" className="w-10 px-4 py-2.5 font-normal">
                  <span className="sr-only">Compare</span>
                </th>
                <th scope="col" className="px-2 py-2.5 font-normal">Run</th>
                {METRICS.map((m) => (
                  <th key={m.key} scope="col" className="px-3 py-2.5 text-right font-normal">
                    <span className="inline-flex items-center gap-1">
                      {m.label} {m.judged && <JudgeTag model="subq-snap" />}
                    </span>
                  </th>
                ))}
                <th scope="col" className="px-4 py-2.5 text-right font-normal">When</th>
              </tr>
            </thead>
            <tbody>
              {data.map((e) => (
                <tr key={e.id} className={cn("border-b border-rule/70", picked.includes(e.id) && "bg-[#0033990A]")}>
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      checked={picked.includes(e.id)}
                      onChange={() => toggle(e.id)}
                      aria-label={`Compare ${e.prompt_version}`}
                      className="size-4 accent-eu"
                    />
                  </td>
                  <td className="px-2 py-3">
                    <span className="flex items-center gap-2">
                      <TargetPill target={e.target} />
                      <span className="font-mono text-[0.8rem]">{e.prompt_version}</span>
                    </span>
                    <span className="text-[0.75rem] text-quiet">{e.dataset_id}</span>
                  </td>
                  {METRICS.map((m) => (
                    <td key={m.key} className={cn("px-3 py-3 text-right tabular-nums", m.key === "f1" && "font-semibold")}>
                      {fmtMetric(e.aggregate[m.key], m.scale)}
                    </td>
                  ))}
                  <td className="px-4 py-3 text-right text-quiet">{fmtDate(e.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
