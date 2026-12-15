"use client";

import { useState } from "react";
import Link from "next/link";

import { Chip, ErrorNote, Loading, PageHeader } from "@/components/app/ui";
import { useTraces } from "@/lib/api";
import type { Trace } from "@/lib/contract";
import { fmtDate, fmtMs } from "@/lib/format";
import { cn } from "@/lib/utils";

const KINDS: { kind: Trace["kind"] | "all"; label: string }[] = [
  { kind: "all", label: "All" },
  { kind: "audit", label: "Audits" },
  { kind: "chat", label: "Chat" },
  { kind: "experiment_item", label: "Experiment items" },
  { kind: "judge", label: "Judge" },
];

const HOUR = 3_600_000;

export default function TracesPage() {
  const { data, error, isLoading } = useTraces();
  const [kind, setKind] = useState<Trace["kind"] | "all">("all");
  // No clock in render: an open trace more than an hour older than the newest trace was never closed.
  const now = Math.max(0, ...(data ?? []).map((t) => Date.parse(t.created_at)));
  const list = (data ?? []).filter((t) => kind === "all" || t.kind === kind);
  const duration = (t: Trace) => (t.ended_at ? Date.parse(t.ended_at) - Date.parse(t.created_at) : null);
  // One scale for the whole visible list, so bars compare across rows.
  const longest = Math.max(1, ...list.map((t) => duration(t) ?? 0));

  return (
    <>
      <PageHeader title="Traces">
        <div role="radiogroup" aria-label="Kind" className="flex flex-wrap gap-1">
          {KINDS.map((k) => {
            const n = k.kind === "all" ? (data?.length ?? 0) : (data ?? []).filter((t) => t.kind === k.kind).length;
            if (k.kind !== "all" && n === 0) return null;
            return (
              <button
                key={k.kind}
                role="radio"
                aria-checked={kind === k.kind}
                onClick={() => setKind(k.kind)}
                className={cn(
                  "rounded-md px-2 py-1 text-[0.8rem]",
                  kind === k.kind ? "bg-ink text-paper" : "text-quiet hover:bg-paper hover:text-ink"
                )}
              >
                {k.label} <span className="opacity-70">{n}</span>
              </button>
            );
          })}
        </div>
      </PageHeader>
      {error ? (
        <ErrorNote error={error} />
      ) : isLoading || !data ? (
        <Loading />
      ) : (
        <ul className="divide-y divide-rule bg-surface">
          {list.map((t) => {
            const ms = duration(t);
            const stale = ms == null && now - Date.parse(t.created_at) > HOUR;
            return (
              <li key={t.id}>
                <Link href={`/evals/traces/${t.id}`} className="flex items-center gap-4 px-6 py-3 hover:bg-paper">
                  <Chip tone={t.kind === "audit" ? "eu" : "plain"} className="w-32 justify-center">
                    {t.kind.replace("_", " ")}
                  </Chip>
                  <span className="min-w-0 flex-1 truncate text-[0.9rem]">{t.name}</span>
                  <span aria-hidden className="hidden h-1.5 w-40 overflow-hidden rounded-full bg-rule/50 md:block">
                    {ms != null && (
                      <span
                        className={cn("block h-full rounded-full", t.kind === "audit" ? "bg-eu" : "bg-eu/45")}
                        style={{ width: `${Math.max((ms / longest) * 100, 2)}%` }}
                      />
                    )}
                  </span>
                  <span className={cn("w-32 text-right text-[0.85rem]", ms == null && !stale ? "text-eu" : "text-quiet")}>
                    {ms != null ? fmtMs(ms) : stale ? "no end recorded" : "running"}
                  </span>
                  <span className="hidden w-32 text-right text-[0.85rem] text-quiet sm:block">{fmtDate(t.created_at)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
