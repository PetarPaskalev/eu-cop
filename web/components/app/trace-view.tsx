"use client";

import { useState } from "react";

import { JudgeTag } from "@/components/app/metrics";
import { Chip, ErrorNote, Loading, More, PageHeader } from "@/components/app/ui";
import { useTrace } from "@/lib/api";
import type { Observation, Score } from "@/lib/contract";
import { fmtMs, fmtTokens, fmtUsd } from "@/lib/format";
import { cn } from "@/lib/utils";

export function TraceView({ id }: { id: string }) {
  const { data, error, isLoading } = useTrace(id);
  const [selected, setSelected] = useState<string | null>(null);
  if (error) return <ErrorNote error={error} />;
  if (isLoading || !data) return <Loading />;

  const { observations, scores, ...trace } = data;
  const start = Date.parse(trace.created_at);
  const end = trace.ended_at ? Date.parse(trace.ended_at) : Math.max(...observations.map((o) => Date.parse(o.ended_at ?? o.started_at)));
  const span = Math.max(end - start, 1);
  const ordered = orderTree(observations);
  const obs = observations.find((o) => o.id === selected) ?? ordered[0]?.o;
  const totals = observations.reduce(
    (acc, o) => ({
      tokens: acc.tokens + (o.usage?.prompt_tokens ?? 0),
      cached: acc.cached + (o.usage?.cached_tokens ?? 0),
      cost: acc.cost + (o.cost_usd ?? 0),
    }),
    { tokens: 0, cached: 0, cost: 0 }
  );

  return (
    <>
      <PageHeader title={trace.name}>
        <dl className="flex divide-x divide-rule text-[0.8rem] tabular-nums">
          {[
            ["Time", fmtMs(span)],
            ["Tokens", fmtTokens(totals.tokens)],
            ["Cached", fmtTokens(totals.cached)],
            ["Cost", fmtUsd(totals.cost)],
          ].map(([k, v]) => (
            <div key={k} className="px-3">
              <dt className="text-quiet">{k}</dt>
              <dd className="font-medium">{v}</dd>
            </div>
          ))}
        </dl>
      </PageHeader>

      {observations.length === 0 ? (
        <p className="p-6 text-quiet">This trace has no spans yet.</p>
      ) : (
        <div className="grid lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <ul className="border-b border-rule bg-surface lg:border-r lg:border-b-0" aria-label="Spans">
            {ordered.map(({ o, depth }) => {
              const s = Date.parse(o.started_at) - start;
              const d = (o.ended_at ? Date.parse(o.ended_at) : end) - Date.parse(o.started_at);
              return (
                <li key={o.id}>
                  <button
                    onClick={() => setSelected(o.id)}
                    aria-current={obs?.id === o.id}
                    className={cn(
                      "grid w-full grid-cols-[minmax(0,13rem)_minmax(0,1fr)_4.5rem] items-center gap-3 border-b border-rule/70 px-4 py-2.5 text-left",
                      obs?.id === o.id ? "bg-eu/[0.04]" : "hover:bg-paper"
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-1.5 text-[0.85rem]" style={{ paddingLeft: depth * 14 }}>
                      <span
                        className={cn("size-1.5 shrink-0 rounded-full", o.level === "error" ? "bg-violation" : o.type === "generation" ? "bg-gold" : "bg-eu")}
                        aria-hidden
                      />
                      <span className="truncate">{o.name}</span>
                    </span>
                    <span className="relative h-2 rounded-full bg-paper">
                      <span
                        className={cn("absolute inset-y-0 rounded-full", o.type === "generation" ? "bg-gold" : "bg-eu/70", o.level === "error" && "bg-violation")}
                        style={{ left: `${(s / span) * 100}%`, width: `${Math.max((d / span) * 100, 0.8)}%` }}
                      />
                    </span>
                    <span className="text-right text-[0.8rem] tabular-nums text-quiet">{fmtMs(o.latency_ms)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          {obs && <ObservationDetail o={obs} />}
        </div>
      )}

      {scores.length > 0 && (
        <section className="border-t border-rule bg-surface px-6 py-4">
          <h2 className="mb-2 text-[0.82rem] font-medium text-quiet">Scores</h2>
          <ScoreList
            scores={scores}
            judgeModel={typeof trace.metadata.judge_model === "string" ? trace.metadata.judge_model : null}
            selfJudged={trace.metadata.self_judge === true}
          />
        </section>
      )}
    </>
  );
}

function orderTree(obs: Observation[]) {
  const out: { o: Observation; depth: number }[] = [];
  const walk = (parent: string | null, depth: number) =>
    obs
      .filter((o) => o.parent_id === parent)
      .sort((a, b) => Date.parse(a.started_at) - Date.parse(b.started_at))
      .forEach((o) => {
        out.push({ o, depth });
        walk(o.id, depth + 1);
      });
  walk(null, 0);
  return out;
}

function ObservationDetail({ o }: { o: Observation }) {
  const rows: [string, string][] = [
    ["Type", o.type],
    ...(o.model ? ([["Model", o.model]] as [string, string][]) : []),
    ...(o.prompt_version ? ([["Prompt", o.prompt_version]] as [string, string][]) : []),
    ["Latency", fmtMs(o.latency_ms)],
    ...(o.usage
      ? ([
          ["Input tokens", fmtTokens(o.usage.prompt_tokens)],
          ["Cached", fmtTokens(o.usage.cached_tokens)],
          ["Output", fmtTokens(o.usage.completion_tokens)],
          ["Reasoning", fmtTokens(o.usage.reasoning_tokens)],
        ] as [string, string][])
      : []),
    ...(o.cost_usd != null ? ([["Cost", fmtUsd(o.cost_usd)]] as [string, string][]) : []),
  ];
  return (
    <section className="p-5" aria-label={`Span ${o.name}`}>
      <h2 className="text-[1rem] font-semibold">{o.name}</h2>
      {o.status_message && (
        <p className={cn("mt-2 rounded-lg px-3 py-2 text-[0.85rem]", o.level === "error" ? "bg-violation/5 text-violation" : "bg-paper")}>
          {o.status_message}
        </p>
      )}
      <dl className="mt-3 grid grid-cols-[7rem_1fr] gap-y-1.5 text-[0.85rem]">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-quiet">{k}</dt>
            <dd className="tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-4 space-y-3">
        <More label="Input">
          <Json value={o.input} />
        </More>
        <More label="Output">
          <Json value={o.output} />
        </More>
      </div>
    </section>
  );
}

function Json({ value }: { value: unknown }) {
  return (
    <pre className="max-h-72 overflow-auto rounded-lg border border-rule bg-surface p-3 font-mono text-[0.75rem] leading-relaxed">
      {JSON.stringify(value, null, 2) ?? "null"}
    </pre>
  );
}

function ScoreList({ scores, judgeModel, selfJudged }: { scores: Score[]; judgeModel: string | null; selfJudged: boolean }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {scores.map((s) => (
        <li key={s.id} className="rounded-lg border border-rule px-3 py-2 text-[0.82rem]" title={s.comment ?? undefined}>
          <span className="flex items-center gap-1.5">
            <span className="font-medium">{s.name}</span>
            {s.finding_id && <Chip>{s.finding_id}</Chip>}
            {s.source === "llm_judge" ? <JudgeTag model={judgeModel} self={selfJudged} /> : <span className="text-[0.72rem] text-quiet">{s.source}</span>}
          </span>
          <span className="tabular-nums">{String(s.value)}</span>
        </li>
      ))}
    </ul>
  );
}
