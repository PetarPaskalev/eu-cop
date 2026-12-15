"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

import { Dumbbell, Legend, PairBars, StatPair } from "@/components/app/charts";
import { JudgeTag, METRICS, TargetPill, fmtMetric } from "@/components/app/metrics";
import { ErrorNote, Loading, PageHeader } from "@/components/app/ui";
import { itemFailed, useDatasets, useExperimentDetail, useExperiments, type ExperimentItem } from "@/lib/api";
import type { Experiment } from "@/lib/contract";
import { fmtDate } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Plain names for the test cases; unknown ids fall back to the id itself. */
const CASE_NAMES: Record<string, string> = {
  "hireflow-base": "Base app",
  "hireflow-no-consumer-plan": "No consumer plan",
  "hireflow-no-bg-locale": "No Bulgarian locale",
  "hireflow-no-student-jobs": "No student jobs",
  "hireflow-emotion-flag-on": "Emotion flag on",
  "quillon-base": "Base monorepo",
  "quillon-no-fr-market": "No French market",
  "quillon-workforce-affect-off": "Staff emotion scoring off",
  "quillon-eu-llm-region": "LLM hosted in the EU",
  "quillon-no-teen": "No teen accounts",
};
const DATASET_NAMES: Record<string, string> = { hireflow: "HireFlow", quillon: "Quillon" };
const datasetName = (id: string) => DATASET_NAMES[id] ?? id;
const caseName = (id: string) => CASE_NAMES[id] ?? id;

const ROWS = [
  { key: "f1", label: "Overall", hint: "F1, balance of the two below" },
  { key: "recall", label: "Finds the real issues", hint: "Recall" },
  { key: "precision", label: "Right when it flags", hint: "Precision" },
  { key: "profile.overall", label: "Picks the right laws", hint: "Which laws apply" },
  // Only in datasets with issues whose evidence sits in two or more files (Quillon); hidden otherwise.
  { key: "recall_cross_file", label: "Finds issues that span files", hint: "Recall where the evidence is in 2+ files" },
];

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

/** Latest full-context run for the dataset, and the RAG run with the same prompt version when there is one. */
function pickPair(list: Experiment[], dataset: string | undefined) {
  const live = list
    .filter((e) => e.status !== "error" && e.dataset_id === dataset)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  const full = live.find((e) => e.target === "auditor");
  const rag = live.find((e) => e.target === "rag" && e.prompt_version === full?.prompt_version) ?? live.find((e) => e.target === "rag");
  return { full, rag };
}

/** Datasets with a run, newest first; the default is the newest one with a finished full-context run. */
function datasetsOf(list: Experiment[]) {
  const live = list.filter((e) => e.status !== "error").sort((a, b) => b.created_at.localeCompare(a.created_at));
  const ids = [...new Set(live.map((e) => e.dataset_id))];
  const settled = live.find((e) => e.target === "auditor" && e.status === "done")?.dataset_id;
  const running = new Set(live.filter((e) => e.status === "running").map((e) => e.dataset_id));
  return { ids, initial: settled ?? ids[0], running };
}

export default function ExperimentsPage() {
  const { data, error, isLoading } = useExperiments();
  const sets = useMemo(() => datasetsOf(data ?? []), [data]);
  const [picked, setPicked] = useState<string>();
  const dataset = picked && sets.ids.includes(picked) ? picked : sets.initial;
  const pair = useMemo(() => pickPair(data ?? [], dataset), [data, dataset]);

  return (
    <>
      <PageHeader title="Experiments">
        <div className="flex flex-wrap items-center gap-4">
          <span className="text-[0.85rem] text-quiet">Full context vs a RAG baseline, same test cases</span>
          {sets.ids.length > 1 && (
            <div role="radiogroup" aria-label="Test app" className="flex flex-wrap gap-1">
              {sets.ids.map((id) => (
                <button
                  key={id}
                  role="radio"
                  aria-checked={dataset === id}
                  onClick={() => setPicked(id)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[0.8rem]",
                    dataset === id ? "bg-ink text-paper" : "text-quiet hover:bg-paper hover:text-ink"
                  )}
                >
                  {datasetName(id)}
                  {sets.running.has(id) && (
                    <>
                      <span aria-hidden className="size-1.5 animate-pulse rounded-full bg-eu" />
                      <span className="sr-only">(running)</span>
                    </>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </PageHeader>
      {error ? (
        <ErrorNote error={error} />
      ) : isLoading || !data ? (
        <Loading />
      ) : (
        <div className="space-y-6">
          {pair.full || pair.rag ? (
            <Report key={dataset} full={pair.full} rag={pair.rag} />
          ) : (
            <p className="text-quiet">No experiments yet.</p>
          )}
          <AllRuns list={data} />
        </div>
      )}
    </>
  );
}

function Report({ full, rag }: { full?: Experiment; rag?: Experiment }) {
  const f = useExperimentDetail(full?.id);
  const r = useExperimentDetail(rag?.id);
  const { data: datasets } = useDatasets();
  const cases = datasets?.find((d) => d.id === (full ?? rag)?.dataset_id)?.items.map((i) => i.id) ?? [];

  // Every finished test case, and the ones that ran: a failed case (SubQ error, timeout) has no score and is left out.
  const fAll = new Map((f.data?.items ?? []).map((i) => [i.item_id, i]));
  const rAll = new Map((r.data?.items ?? []).map((i) => [i.item_id, i]));
  const fItems = new Map([...fAll].filter(([, i]) => !itemFailed(i)));
  const rItems = new Map([...rAll].filter(([, i]) => !itemFailed(i)));
  const both = [...fItems.keys()].filter((k) => rItems.has(k));
  const failed = [...fAll.values(), ...rAll.values()].filter(itemFailed).length;

  // Mean over the test cases both runs finished, so a run that is further along never looks better or worse for it.
  // Without per-case scores (sample mode), fall back to each run's own aggregate.
  const score = (items: Map<string, ExperimentItem>, exp: Experiment | undefined, key: string) =>
    both.length
      ? mean(both.map((k) => items.get(k)!.scores[key]).filter((v): v is number => typeof v === "number"))
      : (exp?.aggregate[key] ?? null);
  const s = (key: string) => ({ full: score(fItems, full, key), rag: score(rItems, rag, key) });

  const f1 = s("f1");
  // Where each one wins, case by case, so one outlier can't hide in the average (or carry it).
  const ahead = both.filter((k) => (fItems.get(k)!.scores.f1 ?? 0) > (rItems.get(k)!.scores.f1 ?? 0)).length;
  const gap = f1.full != null && f1.rag != null ? Math.round((f1.full - f1.rag) * 100) : null;
  const caseIds = cases.length ? cases : [...new Set([...fAll.keys(), ...rAll.keys()])];
  const reason = (i?: ExperimentItem) => i?.output?.error?.split(":").slice(0, 2).join(":");

  return (
    <>
      <section className="rounded-2xl border border-rule bg-surface p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-[1.35rem] font-semibold leading-tight">
              {headline(gap, both.length, caseIds.length)}
            </h2>
            <p className="mt-1 text-[0.85rem] text-quiet">
              {both.length
                ? `Average over the ${both.length} test case${both.length === 1 ? "" : "s"} both runs have finished.`
                : "Each run's own average."}{" "}
              Scored against answer keys, not by a model.
              {failed > 0 && ` ${failed} test case run${failed === 1 ? "" : "s"} failed to run and ${failed === 1 ? "is" : "are"} left out; hover a case for why.`}
            </p>
            {both.length > 1 && (
              <p className="mt-1 text-[0.85rem]">
                Full context is ahead on <span className="font-semibold">{ahead} of {both.length}</span> test cases.
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <RunChip exp={full} done={fAll.size} failed={fAll.size - fItems.size} total={caseIds.length} />
            <RunChip exp={rag} done={rAll.size} failed={rAll.size - rItems.size} total={caseIds.length} />
          </div>
        </div>
        <Legend className="mt-5" />
        <div className="mt-4">
          <PairBars
            rows={ROWS.map((row) => ({ ...row, ...s(row.key) })).filter(
              (row) => row.key !== "recall_cross_file" || row.full != null || row.rag != null
            )}
          />
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="rounded-2xl border border-rule bg-surface p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-[1.05rem] font-semibold">Overall score per test case</h2>
            <Legend />
          </div>
          <p className="mt-1 text-[0.8rem] text-quiet">Each case is the same app with one fact changed. The number is the gap in points.</p>
          <div className="mt-4">
            <Dumbbell
              rows={caseIds.map((id) => {
                const fi = fItems.get(id);
                const ff = fAll.has(id) && !fi ? fAll.get(id) : undefined;
                const rf = rAll.has(id) && !rItems.has(id) ? rAll.get(id) : undefined;
                const found = fi?.scores.tp ?? 0;
                return {
                  label: caseName(id),
                  full: fi?.scores.f1 ?? null,
                  rag: rItems.get(id)?.scores.f1 ?? null,
                  fullNote: ff ? "failed" : undefined,
                  ragNote: rf ? "failed" : undefined,
                  detail: fi
                    ? `full context found ${found} of ${found + (fi.scores.fn ?? 0)} real issues`
                    : ff
                      ? `full context failed (${reason(ff)})`
                      : rf
                        ? `RAG failed (${reason(rf)})`
                        : undefined,
                };
              })}
            />
          </div>
          <Link href="/evals/datasets" className="mt-4 inline-block text-[0.82rem] text-eu hover:underline">
            See the test cases
          </Link>
        </section>

        <section className="grid content-start gap-3">
          <h2 className="sr-only">Cost and speed, per test case</h2>
          <StatPair label="Tokens sent per test case, all passes" {...s("usage.prompt_tokens")} fmt={fmtTokens} />
          <StatPair label="Cost per test case" {...s("usage.cost_usd")} fmt={(v) => `$${v.toFixed(2)}`} />
          <StatPair label="Time per test case" {...s("usage.latency_ms")} fmt={(v) => `${(v / 60000).toFixed(1)} min`} />
          <StatPair label="Findings per test case" {...s("findings")} fmt={(v) => v.toFixed(1)} />
          <p className="px-1 text-[0.75rem] text-quiet">Full context first, RAG after “vs”.</p>
        </section>
      </div>
    </>
  );
}

/** The result in one line; until every test case has a score on both sides it says how few it rests on. */
function headline(gap: number | null, common: number, total: number) {
  if (gap == null) return "Waiting for the first test case to finish";
  const result =
    gap > 0 ? `full context scores ${gap} points higher` : gap < 0 ? `RAG scores ${-gap} points higher` : "both score the same";
  if (common === 1) return `On the one test case both have scored, ${result}`;
  if (common < total) return `So far, ${result}`;
  return `${result[0].toUpperCase()}${result.slice(1)} overall`;
}

function fmtTokens(v: number) {
  return v >= 1e6 ? `${(v / 1e6).toFixed(2)}M` : `${Math.round(v / 1e3)}k`;
}

function RunChip({ exp, done, failed, total }: { exp?: Experiment; done: number; failed: number; total: number }) {
  if (!exp) return null;
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-rule py-1 pl-1 pr-2.5 text-[0.78rem]">
      <TargetPill target={exp.target} />
      {exp.status === "running" ? (
        <span className="inline-flex items-center gap-1.5 text-quiet">
          <span aria-hidden className="size-1.5 animate-pulse rounded-full bg-eu" />
          <span>
            Running{total ? ` · ${done} of ${total}` : ""}
            {failed > 0 && <span className="text-violation">, {failed} failed</span>}
          </span>
        </span>
      ) : (
        <span className="text-quiet">
          Done{total ? ` · ${done} of ${total}` : ""}{failed > 0 && <span className="text-violation">, {failed} failed</span>}
        </span>
      )}
    </span>
  );
}

function AllRuns({ list }: { list: Experiment[] }) {
  const [picked, setPicked] = useState<string[]>([]);
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id].slice(-2)));
  return (
    <details className="group rounded-2xl border border-rule bg-surface">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-6 py-4">
        <span className="font-semibold">
          All runs <span className="font-normal text-quiet">({list.length})</span>
        </span>
        <span className="text-[0.85rem] text-quiet">
          <span className="group-open:hidden">Show</span>
          <span className="hidden group-open:inline">Hide</span>
        </span>
      </summary>
      <div className="border-t border-rule">
        <div className="flex items-center justify-between gap-3 px-6 py-3">
          <Link href="/evals/review" className="text-[0.85rem] text-eu hover:underline">
            Grade the judge&apos;s scores
          </Link>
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
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[56rem] border-collapse text-left text-[0.88rem]">
            <thead>
              <tr className="border-y border-rule text-[0.78rem] text-quiet">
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
              {list.map((e) => (
                <tr key={e.id} className={cn("border-b border-rule/70 last:border-b-0", picked.includes(e.id) && "bg-eu/[0.04]")}>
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
                    <span className="text-[0.75rem] text-quiet">
                      {e.dataset_id}, {e.status === "error" ? "failed" : e.status}
                    </span>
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
      </div>
    </details>
  );
}
