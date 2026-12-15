"use client";

import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { useSWRConfig } from "swr";

import { eventsUrl } from "@/lib/api";
import type { AuditRecord, Usage } from "@/lib/contract";
import { fmtTokens } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * The engine's stages, in order. Stage 1 is one SubQ Savant read of the whole context; stage 2 is a
 * second read plus the coverage sweep on the same cached context. `est` is the median from 20 local
 * full audits (stage 1: 3–13 min, stage 2 with sweep: 2–33 min); Savant's reasoning sets the pace.
 */
const STEPS = [
  { key: "pack", label: "Pack your code and the law" },
  { key: "stage1", label: "Work out which laws apply", est: 300 },
  { key: "verify1", label: "Check that profile" },
  { key: "stage2", label: "Find what breaks them", est: 900 },
  { key: "verify2", label: "Check every quote and line" },
] as const;

/** Short label for a running audit's stage, for lists. */
export function stageLabel(stage: string) {
  if (stage === "queued") return "Waiting to start";
  const i = stepIndex(stage);
  return i >= 0 ? `${i + 1}/${STEPS.length} ${STEPS[i].label.toLowerCase()}` : stage;
}

function stepIndex(stage: string): number {
  return STEPS.findIndex((s) => s.key === stage);
}

/** Follows /events while an audit runs. Without an engine (sample data) it reads the record's stage. */
function useAuditEvents(audit: AuditRecord) {
  const { mutate } = useSWRConfig();
  const [stage, setStage] = useState<string>(audit.stage);
  const [since, setSince] = useState<number>(() => Date.parse(audit.updated_at));
  const [usage, setUsage] = useState<Usage | null>(null);
  const [tokens, setTokens] = useState<PackTokens | null>(null);
  const initial = useRef(audit.stage);

  useEffect(() => {
    const url = eventsUrl(audit.id);
    if (!url) return;
    const es = new EventSource(url);
    const finish = () => {
      es.close();
      void mutate(`/api/audits/${audit.id}`);
      void mutate("/api/audits");
    };
    es.addEventListener("stage", (e) => {
      const { stage: s, tokens: t } = JSON.parse((e as MessageEvent).data) as { stage: string; tokens?: PackTokens };
      if (s === "done") return finish();
      if (t) setTokens(t);
      setStage(s);
      // History replays on connect; keep the record's timestamp for the stage it was already in.
      if (s !== initial.current) setSince(Date.now());
    });
    es.addEventListener("usage", (e) => setUsage((JSON.parse((e as MessageEvent).data) as { usage: Usage }).usage));
    es.addEventListener("error", (e) => {
      // A named "error" event carries data; a dropped connection doesn't, and EventSource retries on its own.
      if ((e as MessageEvent).data) finish();
    });
    return () => {
      es.close();
    };
  }, [audit.id, mutate]);

  return { stage, since, usage, tokens };
}

/** Sent with the pack stage, before any SubQ call. */
type PackTokens = { code: number; law: number; total: number; window: number };

/** What goes into the one SubQ Savant request: the repo and the law, against the 4M window. */
function ContextBreakdown({ t, rag }: { t: PackTokens; rag: boolean }) {
  const pct = (n: number) => `${Math.min((n / t.window) * 100, 100)}%`;
  return (
    <figure className="mt-6 rounded-xl border border-rule bg-surface p-4">
      <div className="flex items-baseline justify-between">
        <figcaption className="text-[0.85rem] font-medium text-eu">
          {rag ? "Retrieved excerpts sent to SubQ Savant" : "One SubQ Savant request"}
        </figcaption>
        <span className="text-[0.85rem] tabular-nums">
          <span className="font-semibold">{fmtTokens(t.total)}</span>
          <span className="text-quiet"> / {t.window % 1_000_000 === 0 ? `${t.window / 1_000_000}M` : fmtTokens(t.window)} tokens</span>
        </span>
      </div>
      <div
        className="mt-2.5 flex h-3 overflow-hidden rounded-full bg-eu/10"
        role="img"
        aria-label={`${fmtTokens(t.code)} tokens of code and ${fmtTokens(t.law)} of law, out of ${fmtTokens(t.window)}`}
      >
        <span className="h-full bg-eu" style={{ width: pct(t.code) }} />
        <span className="h-full bg-gold" style={{ width: pct(t.law) }} />
      </div>
      <dl className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1 text-[0.8rem]">
        <Legend swatch="bg-eu" label="Code" value={fmtTokens(t.code)} />
        <Legend swatch="bg-gold" label="Law" value={fmtTokens(t.law)} />
        <Legend swatch="bg-eu/10" label="Free" value={fmtTokens(Math.max(t.window - t.total, 0))} />
      </dl>
    </figure>
  );
}

function Legend({ swatch, label, value }: { swatch: string; label: string; value: string }) {
  return (
    <div className="inline-flex items-center gap-1.5">
      <span className={cn("size-2.5 rounded-sm", swatch)} aria-hidden />
      <dt className="text-quiet">{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}

function useNow(running: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      clearInterval(t);
    };
  }, [running]);
  return now;
}

function clock(seconds: number) {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function AuditProgress({ audit }: { audit: AuditRecord }) {
  const { stage, since, usage, tokens: packTokens } = useAuditEvents(audit);
  const now = useNow(true);
  const current = stepIndex(stage);
  const rerun = audit.revision > 1;
  const tokens = packTokens?.total || usage?.prompt_tokens || audit.usage.prompt_tokens;
  const elapsed = (now - since) / 1000;
  const isKept = (key: string) => rerun && (key === "stage1" || key === "verify1");
  // Seconds left: the estimate for every SubQ read not yet finished, minus time spent in the current one.
  let remaining = 0;
  STEPS.forEach((s, i) => {
    if (!("est" in s) || isKept(s.key) || i < current) return;
    remaining += i === current ? Math.max(s.est - elapsed, 0) : s.est;
  });

  return (
    <div className="mx-auto mt-14 w-full max-w-lg px-6" aria-live="polite">
      <h2 className="text-[1.15rem] font-semibold tracking-[-0.01em]">
        {current < 0 ? "Waiting to start" : "Reading your code against EU law"}
      </h2>
      <p className="mt-1 text-[0.88rem] text-quiet">
        {audit.target === "rag"
          ? "RAG baseline: only retrieved excerpts of the repo and the law go to SubQ Savant. "
          : tokens
            ? `${fmtTokens(tokens)} tokens of code and law in one SubQ Savant context. `
            : "Your whole repo and the law go into one SubQ Savant context. "}
        {current >= 0 && remaining > 20 && `About ${Math.ceil(remaining / 60)} min left.`}
      </p>

      {packTokens && <ContextBreakdown t={packTokens} rag={audit.target === "rag"} />}

      <ol className="mt-7 space-y-1">
        {STEPS.map((s, i) => {
          const kept = isKept(s.key);
          const done = kept || i < current;
          const active = !kept && i === current;
          return (
            <li
              key={s.key}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5",
                active && "bg-surface shadow-[inset_3px_0_0_var(--eu)] ring-1 ring-rule"
              )}
            >
              <span
                className={cn(
                  "grid size-6 shrink-0 place-items-center rounded-full border text-[0.72rem] font-semibold",
                  done && "border-eu bg-eu text-white",
                  active && "border-eu text-eu",
                  !done && !active && "border-rule text-quiet"
                )}
                aria-hidden
              >
                {done ? <Check className="size-3.5" /> : i + 1}
              </span>
              <span className={cn("flex-1 text-[0.9rem]", active ? "font-medium" : done ? "text-ink" : "text-quiet")}>
                {s.label}
                {kept && <span className="ml-2 text-[0.78rem] text-quiet">kept from revision {audit.revision - 1}</span>}
              </span>
              {"est" in s && !done && (
                <span className="text-[0.78rem] tabular-nums text-quiet">
                  {active ? (elapsed > s.est ? clock(elapsed) : `${clock(elapsed)} / ~${Math.round(s.est / 60)} min`) : `~${Math.round(s.est / 60)} min`}
                </span>
              )}
              {active && !("est" in s) && (
                <span className="size-1.5 animate-pulse rounded-full bg-eu motion-reduce:animate-none" aria-hidden />
              )}
            </li>
          );
        })}
      </ol>

      <p className="mt-6 text-[0.8rem] text-quiet">You can leave this page. The audit keeps running.</p>
      <span className="sr-only">Current step: {current >= 0 ? STEPS[current].label : "waiting"}</span>
    </div>
  );
}
