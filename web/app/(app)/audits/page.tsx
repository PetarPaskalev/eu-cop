"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { stageLabel } from "@/components/app/audit-progress";
import { TargetPill } from "@/components/app/metrics";
import { ErrorNote, Loading, PageHeader, severityStyle } from "@/components/app/ui";
import { startAudit, useAudits } from "@/lib/api";
import { isLive } from "@/lib/config";
import type { AuditRecord, Severity } from "@/lib/contract";
import { fmtDate, repoName } from "@/lib/format";
import { cn } from "@/lib/utils";

const order: Severity[] = ["critical", "high", "medium", "low"];

export default function AuditsPage() {
  const { data, error, isLoading } = useAudits();
  const router = useRouter();
  const live = isLive("/api/audits");
  const [source, setSource] = useState("");
  const [target, setTarget] = useState<"auditor" | "rag">("auditor");
  const [skipOpen, setSkipOpen] = useState(false);
  const [skip, setSkip] = useState("");
  const exclude = skip.split(/[\s,]+/).filter(Boolean).slice(0, 50);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id].slice(-2)));

  return (
    <>
      <PageHeader title="Audits">
        <form
          className="flex w-full max-w-2xl flex-wrap gap-2 sm:w-auto sm:flex-nowrap"
          onSubmit={async (e) => {
            e.preventDefault();
            const value = source.trim();
            if (!value) return;
            setStarting(true);
            setStartError(null);
            try {
              const kind = /^https?:\/\//.test(value) ? "git" : "path";
              const { audit_id } = await startAudit({ kind, value }, { target, exclude });
              router.push(`/audits/${audit_id}`);
            } catch (err) {
              setStartError((err as Error).message);
              setStarting(false);
            }
          }}
        >
          <label htmlFor="source" className="sr-only">
            Repository path or Git URL
          </label>
          <input
            id="source"
            value={source}
            onChange={(e) => setSource(e.target.value)}
            placeholder="Repo path or Git URL"
            className="h-9 min-w-0 flex-1 rounded-lg border border-rule bg-surface px-3 text-[0.9rem] outline-none focus:border-eu/50 sm:w-72"
          />
          <div role="radiogroup" aria-label="How to read the repo" className="flex h-9 shrink-0 rounded-lg border border-rule bg-surface p-0.5 text-[0.8rem]">
            {(
              [
                ["auditor", "Full context", "The whole repo and every law in one SubQ Savant request"],
                ["rag", "RAG", "Baseline: only retrieved excerpts, for comparison"],
              ] as const
            ).map(([t, label, hint]) => (
              <button
                key={t}
                type="button"
                role="radio"
                aria-checked={target === t}
                title={hint}
                onClick={() => setTarget(t)}
                className={cn("rounded-md px-2.5", target === t ? "bg-ink text-paper" : "text-quiet hover:text-ink")}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            aria-expanded={skipOpen}
            aria-controls="skip-row"
            onClick={() => setSkipOpen((o) => !o)}
            className={cn(
              "h-9 shrink-0 rounded-lg border px-2.5 text-[0.8rem]",
              exclude.length ? "border-eu/30 text-eu" : "border-rule text-quiet hover:text-ink"
            )}
          >
            {exclude.length ? `Skipping ${exclude.length}` : "Skip files"}
          </button>
          <button
            type="submit"
            disabled={!live || starting || !source.trim()}
            title={live ? undefined : "Starts once the engine is connected"}
            className="h-9 rounded-lg bg-eu px-3.5 text-[0.9rem] font-medium text-white disabled:opacity-40"
          >
            {starting ? "Starting…" : "Run audit"}
          </button>
        </form>
      </PageHeader>
      {skipOpen && (
        <div id="skip-row" className="flex flex-wrap items-center gap-3 border-b border-rule bg-surface px-6 py-2.5 text-[0.85rem]">
          <label htmlFor="skip" className="text-quiet">
            Leave out
          </label>
          <input
            id="skip"
            value={skip}
            onChange={(e) => setSkip(e.target.value)}
            placeholder="tests/**, **/*.test.*, notebooks/**"
            className="h-8 min-w-0 flex-1 rounded-md border border-rule px-2.5 font-mono text-[0.8rem] outline-none focus:border-eu/50"
          />
          <span className="text-[0.8rem] text-quiet">Globs, comma separated. Keys and .env files are always left out.</span>
        </div>
      )}
      {picked.length > 0 && (
        <div className="flex items-center justify-between border-b border-rule bg-surface px-6 py-2 text-[0.85rem]">
          <span className="text-quiet">{picked.length === 2 ? "Two picked" : "Pick one more to compare, e.g. a full-context and a RAG run of the same repo"}</span>
          {picked.length === 2 && (
            <Link href={`/audits/compare?a=${picked[0]}&b=${picked[1]}`} className="rounded-lg bg-eu px-3 py-1.5 font-medium text-white">
              Compare
            </Link>
          )}
        </div>
      )}
      {startError && (
        <p role="alert" className="border-b border-violation/30 bg-violation/5 px-6 py-2.5 text-[0.85rem] text-violation">
          {startError}
        </p>
      )}

      {error ? (
        <ErrorNote error={error} />
      ) : isLoading || !data ? (
        <Loading />
      ) : data.length === 0 ? (
        <p className="px-6 py-10 text-[0.9rem] text-quiet">No audits yet. Paste a repo path or Git URL above.</p>
      ) : (
        <ul className="divide-y divide-rule">
          {data.map((a) => (
            <AuditRow key={a.id} a={a} picked={picked.includes(a.id)} onPick={() => toggle(a.id)} />
          ))}
        </ul>
      )}
    </>
  );
}

function AuditRow({ a, picked, onPick }: { a: AuditRecord; picked: boolean; onPick: () => void }) {
  const counts = order.map((s) => [s, a.findings.filter((f) => f.severity === s).length] as const);
  const running = a.status !== "done" && a.status !== "error";
  return (
    <li className="flex items-center bg-surface hover:bg-paper">
      <label className="grid place-items-center self-stretch pl-5" title="Pick to compare">
        <input type="checkbox" checked={picked} onChange={onPick} className="size-4 accent-eu" aria-label={`Compare ${repoName(a.source)}`} />
      </label>
      <Link href={`/audits/${a.id}`} className="flex min-w-0 flex-1 flex-wrap items-center gap-x-6 gap-y-2 py-4 pr-6 pl-4">
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="truncate font-mono text-[0.88rem]" title={a.source.value}>{repoName(a.source)}</span>
            {a.target === "rag" && <TargetPill target="rag" />}
          </span>
          <span className="text-[0.8rem] text-quiet">
            Revision {a.revision}, {fmtDate(a.updated_at)}
          </span>
        </span>
        {running ? (
          <span className="inline-flex items-center gap-2 text-[0.85rem] text-eu">
            <span className="size-2 animate-pulse rounded-full bg-eu motion-reduce:animate-none" aria-hidden />
            {stageLabel(a.stage)}
          </span>
        ) : a.status === "error" ? (
          <span className="text-[0.85rem] text-violation">Failed</span>
        ) : (
          <span className="flex items-center gap-3" aria-label={`${a.findings.length} findings`}>
            {counts.map(([s, n]) =>
              n ? (
                <span key={s} className="inline-flex items-center gap-1.5 text-[0.85rem] tabular-nums">
                  <span className={`size-2 rounded-full ${severityStyle[s].dot}`} aria-hidden />
                  {n} {severityStyle[s].label.toLowerCase()}
                </span>
              ) : null
            )}
          </span>
        )}
      </Link>
    </li>
  );
}
