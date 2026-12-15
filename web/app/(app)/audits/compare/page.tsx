"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { TargetPill } from "@/components/app/metrics";
import { Chip, ErrorNote, Loading, More, PageHeader, severityStyle } from "@/components/app/ui";
import { startFlip, useAudit, useContextTokens, useFlip } from "@/lib/api";
import type { AuditRecord, Finding } from "@/lib/contract";
import { fmtMs, fmtTokens, fmtUsd } from "@/lib/format";
import { lawLabel } from "@/lib/laws";
import { cn } from "@/lib/utils";

const WINDOW = 4_000_000;

export default function CompareAuditsPage() {
  return (
    <Suspense fallback={<Loading />}>
      <CompareAudits />
    </Suspense>
  );
}

function CompareAudits() {
  const params = useSearchParams();
  const a = useAudit(params.get("a") ?? "");
  const b = useAudit(params.get("b") ?? "");
  if (a.error || b.error) return <ErrorNote error={a.error ?? b.error} />;
  if (!a.data || !b.data) return <Loading />;
  const hasRag = a.data.target === "rag" || b.data.target === "rag";
  if (!hasRag) return <Comparison left={a.data} right={b.data} mode="flip" />;
  // Full context on the left, whichever order they were picked in.
  const [full, rag] = a.data.target === "rag" && b.data.target !== "rag" ? [b.data, a.data] : [a.data, b.data];
  return <Comparison left={full} right={rag} mode="rag" />;
}

/** Normalised "law + article" key, e.g. gdpr|art.9 for "Art. 9(1)". */
function articleKeys(f: Finding) {
  return new Set(f.chain.provisions.map((p) => `${p.law_id}|${p.article.toLowerCase().replace(/\s+/g, "").split("(")[0]}`));
}
const laws = (f: Finding) => new Set(f.chain.provisions.map((p) => p.law_id));
const files = (f: Finding) => new Set(f.chain.evidence.map((e) => e.file));
const overlaps = <T,>(x: Set<T>, y: Set<T>) => [...x].some((v) => y.has(v));

/**
 * One-to-one matching: same law, and the same article or the same file. Greedy by score, so each finding
 * pairs with its closest counterpart at most once.
 */
function match(full: Finding[], rag: Finding[]) {
  const pairs: { score: number; i: number; j: number }[] = [];
  full.forEach((f, i) =>
    rag.forEach((r, j) => {
      if (!overlaps(laws(f), laws(r))) return;
      const sameArticle = overlaps(articleKeys(f), articleKeys(r));
      const sameFile = overlaps(files(f), files(r));
      if (sameArticle || sameFile) pairs.push({ score: (sameArticle ? 2 : 0) + (sameFile ? 1 : 0), i, j });
    })
  );
  pairs.sort((x, y) => y.score - x.score);
  const usedF = new Set<number>();
  const usedR = new Set<number>();
  const both: [Finding, Finding][] = [];
  for (const p of pairs) {
    if (usedF.has(p.i) || usedR.has(p.j)) continue;
    usedF.add(p.i);
    usedR.add(p.j);
    both.push([full[p.i], rag[p.j]]);
  }
  return {
    both,
    onlyFull: full.filter((_, i) => !usedF.has(i)),
    onlyRag: rag.filter((_, j) => !usedR.has(j)),
  };
}

/**
 * rag: the same repo read two ways (whole context vs retrieved excerpts).
 * flip: two full-context audits, e.g. a repo and a variant of it, and Savant explains what changed.
 */
function Comparison({ left, right, mode }: { left: AuditRecord; right: AuditRecord; mode: "rag" | "flip" }) {
  const running = [left, right].some((x) => x.status !== "done");
  const m = match(left.findings, right.findings);
  const names = mode === "rag" ? ["full context", "RAG"] : ["the first", "the second"];

  return (
    <>
      <PageHeader title={mode === "rag" ? "Full context vs RAG" : "What changed"}>
        <span className="truncate font-mono text-[0.82rem] text-quiet">
          {mode === "rag" || left.source.value === right.source.value ? left.source.value : `${tail(left.source.value)} vs ${tail(right.source.value)}`}
        </span>
      </PageHeader>

      <div className="mx-auto max-w-5xl space-y-8 p-6">
        {running && (
          <p className="rounded-lg border border-rule bg-white px-4 py-3 text-[0.88rem] text-quiet" aria-live="polite">
            One of these audits is still running. This page fills in when both finish.
          </p>
        )}

        <section aria-label="Side by side" className="grid gap-4 md:grid-cols-2">
          <Side audit={left} label={mode === "flip" ? tail(left.source.value) : undefined} />
          <Side audit={right} label={mode === "flip" ? tail(right.source.value) : undefined} />
        </section>

        {mode === "flip" && !running && <FlipPanel base={left} variant={right} />}

        <section aria-label="Findings, matched">
          <h2 className="text-[1.05rem] font-semibold">Findings, matched</h2>
          <p className="mt-1 text-[0.85rem] text-quiet">
            Paired when they cite the same law and the same article or file.
          </p>
          <div className="mt-4 space-y-6">
            <Group title={`Only ${names[0]} found`} tone="eu" findings={m.onlyFull} audit={left} showReach={mode === "rag"} />
            <Group title="Both found" tone="plain" findings={m.both.map(([f]) => f)} audit={left} />
            <Group title={`Only ${names[1]} found`} tone="plain" findings={m.onlyRag} audit={right} />
          </div>
        </section>

        <p className="text-[0.78rem] text-quiet">{left.disclaimer}</p>
      </div>
    </>
  );
}

const tail = (path: string) => path.split("/").filter(Boolean).pop() ?? path;

function Side({ audit, label }: { audit: AuditRecord; label?: string }) {
  const u = audit.usage;
  const found = audit.findings.length;
  const context = useContextTokens(audit);
  const cachedShare = u.prompt_tokens ? u.cached_tokens / u.prompt_tokens : 0;
  const isRag = audit.target === "rag";
  return (
    <Link
      href={`/audits/${audit.id}`}
      className={cn(
        "block rounded-xl border bg-white p-5 hover:border-eu/40",
        isRag ? "border-rule" : "border-eu/40 shadow-[0_10px_28px_-20px_rgb(0_36_107/0.5)]"
      )}
    >
      <div className="flex items-center justify-between">
        {label ? <span className="font-mono text-[0.85rem] font-medium">{label}</span> : <TargetPill target={audit.target} />}
        <span className="text-[0.75rem] text-quiet">Rev {audit.revision}</span>
      </div>

      <div className="mt-4">
        <div className="flex items-baseline justify-between text-[0.8rem]">
          <span className="text-quiet">{isRag ? "Excerpts in one request" : "Repo and law in one request"}</span>
          <span className="tabular-nums">
            <span className="font-semibold">{context ? fmtTokens(context) : "\u2013"}</span>
            <span className="text-quiet"> / 4M</span>
          </span>
        </div>
        <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-[#0033991A]" aria-hidden>
          <span
            className={cn("block h-full", isRag ? "bg-quiet/50" : "bg-eu")}
            style={{ width: `${Math.min(((context ?? 0) / WINDOW) * 100, 100)}%` }}
          />
        </div>
      </div>

      <p className="mt-1.5 text-[0.75rem] text-quiet">
        {fmtTokens(u.prompt_tokens)} read across all calls, {Math.round(cachedShare * 100)}% from SubQ&rsquo;s cache
      </p>

      <dl className="mt-5 grid grid-cols-3 gap-3 text-[0.8rem]">
        <div>
          <dt className="text-quiet">Findings</dt>
          <dd className="text-[1.5rem] font-semibold tabular-nums leading-tight">{found}</dd>
        </div>
        <div>
          <dt className="text-quiet">Cost</dt>
          <dd className="text-[1.05rem] font-medium tabular-nums">{fmtUsd(u.cost_usd)}</dd>
        </div>
        <div>
          <dt className="text-quiet">Time</dt>
          <dd className="text-[1.05rem] font-medium tabular-nums">{fmtMs(u.latency_ms)}</dd>
        </div>
      </dl>
    </Link>
  );
}

function Group({
  title,
  tone,
  findings,
  audit,
  showReach,
}: {
  title: string;
  tone: "eu" | "plain";
  findings: Finding[];
  audit: AuditRecord;
  showReach?: boolean;
}) {
  return (
    <div>
      <h3 className={cn("mb-2 text-[0.85rem] font-medium", tone === "eu" ? "text-eu" : "text-quiet")}>
        {title} <span className="tabular-nums">{findings.length}</span>
      </h3>
      {findings.length === 0 ? (
        <p className="text-[0.85rem] text-quiet">None</p>
      ) : (
        <ul className={cn("divide-y divide-rule rounded-xl border bg-white", tone === "eu" ? "border-eu/30" : "border-rule")}>
          {findings.map((f) => {
            const fileCount = files(f).size;
            const lawIds = [...laws(f)];
            return (
              <li key={f.id} className="px-4 py-3">
                <div className="flex gap-3">
                  <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", severityStyle[f.severity].dot)} aria-hidden />
                  <div className="min-w-0 flex-1">
                    <Link href={`/audits/${audit.id}`} className="text-[0.92rem] font-medium leading-snug hover:underline">
                      {f.title}
                    </Link>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1">
                      {showReach && (fileCount > 1 || lawIds.length > 1) && (
                        <Chip tone="eu">
                          {fileCount} file{fileCount === 1 ? "" : "s"}, {lawIds.length} law{lawIds.length === 1 ? "" : "s"}
                        </Chip>
                      )}
                      {lawIds.map((l) => (
                        <Chip key={l}>{lawLabel(l)}</Chip>
                      ))}
                      {f.citation_check.draft_only && <Chip tone="draft">Draft law</Chip>}
                    </div>
                    <More label="Evidence">
                      <ul className="space-y-0.5 font-mono text-[0.78rem] text-quiet">
                        {f.chain.evidence.map((e, i) => (
                          <li key={i}>
                            {e.file}:{e.line_start}
                            {e.line_end !== e.line_start && `-${e.line_end}`}
                          </li>
                        ))}
                      </ul>
                    </More>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** One SubQ Savant request with the law and both repo versions: why did the legal picture change? */
function FlipPanel({ base, variant }: { base: AuditRecord; variant: AuditRecord }) {
  const [flipId, setFlipId] = useState<string | null>(null);
  const [startError, setStartError] = useState<string | null>(null);
  const { data: job } = useFlip(flipId);
  const r = job?.result;

  return (
    <section aria-label="Why it changed" className="rounded-xl border border-eu/30 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[1.05rem] font-semibold">Why the legal picture changed</h2>
        {!flipId && (
          <button
            onClick={async () => {
              setStartError(null);
              try {
                setFlipId((await startFlip(base.id, variant.id)).flip_id);
              } catch (e) {
                setStartError((e as Error).message);
              }
            }}
            className="rounded-lg bg-eu px-3.5 py-1.5 text-[0.88rem] font-medium text-white hover:bg-eu-deep"
          >
            Explain what changed
          </button>
        )}
      </div>
      <p className="mt-1 text-[0.85rem] text-quiet">
        {job?.est_tokens
          ? `SubQ Savant read the law and both versions of the repo in one request: ${fmtTokens(job.est_tokens)} tokens.`
          : "SubQ Savant reads the law and both versions of the repo in one request."}
      </p>
      {startError && <p role="alert" className="mt-3 text-[0.85rem] text-violation">{startError}</p>}
      {job?.status === "running" && (
        <p className="mt-4 text-[0.88rem] text-eu" aria-live="polite">Reading both versions…</p>
      )}
      {job?.status === "error" && <p className="mt-4 text-[0.88rem] text-violation">{job.error}</p>}

      {r && (
        <div className="mt-5 space-y-6">
          <p className="max-w-[70ch] text-[0.95rem] leading-relaxed">{r.narrative}</p>

          {r.changed_signals.length > 0 && (
            <div>
              <h3 className="mb-2 text-[0.82rem] font-medium text-quiet">Code that changed it</h3>
              <ul className="space-y-3">
                {r.changed_signals.map((c, i) => (
                  <li key={i} className="overflow-hidden rounded-lg border border-rule">
                    <p className="border-b border-rule bg-paper px-3 py-1.5 font-mono text-[0.78rem] text-quiet">
                      {c.file}:{c.line}
                    </p>
                    <pre className="overflow-x-auto px-3 py-2 font-mono text-[0.8rem] leading-relaxed">
                      <span className="block text-violation">- {c.before}</span>
                      <span className="block text-eu">+ {c.after}</span>
                    </pre>
                    <p className="border-t border-rule px-3 py-2 text-[0.85rem]">{c.why_it_matters}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {r.profile_changes.length > 0 && (
            <div>
              <h3 className="mb-2 text-[0.82rem] font-medium text-quiet">Which laws apply</h3>
              <ul className="divide-y divide-rule rounded-lg border border-rule text-[0.88rem]">
                {r.profile_changes.map((p, i) => (
                  <li key={i} className="grid gap-1 px-3 py-2 sm:grid-cols-[10rem_1fr]">
                    <span className="font-medium">{p.field}</span>
                    <span>
                      <span className="text-quiet line-through">{p.before}</span> {p.after}
                      <span className="mt-0.5 block text-[0.82rem] text-quiet">{p.reasoning}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            <FlipList title="Findings added" items={r.findings_added} tone="violation" />
            <FlipList title="Findings removed" items={r.findings_removed} tone="eu" />
          </div>
        </div>
      )}
    </section>
  );
}

function FlipList({ title, items, tone }: { title: string; items: { title: string; provisions: string[]; why: string }[]; tone: "eu" | "violation" }) {
  return (
    <div>
      <h3 className={cn("mb-2 text-[0.82rem] font-medium", tone === "eu" ? "text-eu" : "text-violation")}>
        {title} <span className="tabular-nums">{items.length}</span>
      </h3>
      {items.length === 0 ? (
        <p className="text-[0.85rem] text-quiet">None</p>
      ) : (
        <ul className="space-y-2">
          {items.map((f, i) => (
            <li key={i} className="rounded-lg border border-rule px-3 py-2">
              <p className="text-[0.9rem] font-medium">{f.title}</p>
              <p className="mt-0.5 text-[0.82rem] text-quiet">{f.why}</p>
              <div className="mt-1.5 flex flex-wrap gap-1">
                {f.provisions.map((p) => (
                  <Chip key={p}>{p}</Chip>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
