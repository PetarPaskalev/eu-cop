"use client";

import Link from "next/link";

import { useAuditCalls } from "@/lib/api";
import type { AuditRecord } from "@/lib/contract";
import { fmtMs, fmtTokens, fmtUsd } from "@/lib/format";

/** SubQ Savant list prices, USD per million prompt tokens: fresh and served from cache. */
const PRICE_FRESH = 0.1;
const PRICE_CACHED = 0.01;

/** What each engine step does, in the words the rest of the app uses. Unknown steps show their own name. */
const STEPS: Record<string, string> = {
  stage1: "Which laws apply",
  stage2: "Findings",
  "stage2-sweep": "Coverage sweep",
  repair: "Citation repair",
  "rag-queries": "Search queries",
  "law-warmup": "Law warm-up",
};

/**
 * Cache-augmented generation, per call: how much of each SubQ request came from SubQ's prompt cache.
 * Reads the audit's own trace; shows only what SubQ reported back, call by call.
 */
export function CachePanel({ audit }: { audit: AuditRecord }) {
  const { data: calls, error, isLoading } = useAuditCalls(audit);

  if (error) return <p className="text-[0.85rem] text-quiet">Couldn&rsquo;t load the calls for this audit.</p>;
  if (isLoading || !calls) return <p className="text-[0.85rem] text-quiet">Loading the calls&hellip;</p>;
  if (calls.length === 0) return <p className="text-[0.85rem] text-quiet">This audit has no recorded SubQ calls.</p>;

  const prompt = calls.reduce((n, c) => n + (c.usage?.prompt_tokens ?? 0), 0);
  const cached = calls.reduce((n, c) => n + (c.usage?.cached_tokens ?? 0), 0);
  const saved = (cached * (PRICE_FRESH - PRICE_CACHED)) / 1_000_000;
  const widest = Math.max(...calls.map((c) => c.usage?.prompt_tokens ?? 0), 1);
  const first = calls[0].usage;
  const firstHit = first ? first.cached_tokens : 0;

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <p className="text-[0.95rem] font-semibold">How SubQ&rsquo;s cache was used</p>
        <Link href={`/evals/traces/${calls[0].trace_id}`} className="text-[0.8rem] font-medium text-eu hover:underline">
          Open the trace
        </Link>
      </div>
      <p className="mt-1 max-w-[52rem] text-[0.85rem] leading-[1.55] text-quiet">
        {calls.length} {calls.length === 1 ? "call" : "calls"} read {fmtTokens(prompt)} tokens;{" "}
        <span className="font-medium text-ink">
          {fmtTokens(cached)} ({Math.round((cached / Math.max(prompt, 1)) * 100)}%) came from SubQ&rsquo;s cache
        </span>
        . Every request opens with the instructions and the law, then the repo, so each call after the first can reuse what came before.
      </p>

      <ol className="mt-4 space-y-3">
        {calls.map((c, i) => {
          const p = c.usage?.prompt_tokens ?? 0;
          const hit = c.usage?.cached_tokens ?? 0;
          const fresh = Math.max(p - hit, 0);
          return (
            <li key={c.id} className="grid gap-x-5 gap-y-1 @3xl:grid-cols-[11rem_minmax(0,1fr)_10rem]">
              <p className="text-[0.85rem] font-medium leading-snug">
                <span className="mr-2 text-quiet">{i + 1}</span>
                {STEPS[c.name] ?? (c.span && STEPS[c.span]) ?? c.name}
              </p>
              <div className="min-w-0">
                <div
                  className="flex h-3 gap-[2px]"
                  style={{ width: `${(p / widest) * 100}%` }}
                  title={`${fmtTokens(hit)} from cache, ${fmtTokens(fresh)} fresh`}
                  aria-hidden
                >
                  {hit > 0 && <span className="rounded-[3px] bg-eu" style={{ width: `${(hit / p) * 100}%` }} />}
                  {fresh > 0 && <span className="rounded-[3px] bg-eu/25" style={{ width: `${(fresh / p) * 100}%` }} />}
                </div>
                <p className="mt-1 text-[0.8rem] text-quiet">
                  {hit > 0 ? (
                    <>
                      <span className="text-ink">{fmtTokens(hit)} from cache</span>
                      {fresh > 0 && <>, {fmtTokens(fresh)} fresh</>}
                    </>
                  ) : (
                    <>{fmtTokens(fresh)} fresh, nothing from cache</>
                  )}
                </p>
              </div>
              <p className="text-[0.8rem] text-quiet @3xl:text-right">
                {fmtUsd(c.cost_usd)}, {fmtMs(c.latency_ms)}
              </p>
            </li>
          );
        })}
      </ol>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.78rem] text-quiet">
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="size-2.5 rounded-[2px] bg-eu" />
          From cache, ${PRICE_CACHED.toFixed(2)} per million
        </span>
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="size-2.5 rounded-[2px] bg-eu/25" />
          Fresh, ${PRICE_FRESH.toFixed(2)} per million
        </span>
      </div>

      <div className="mt-3 max-w-[52rem] space-y-1.5 text-[0.85rem] leading-[1.55] text-quiet">
        {saved > 0 && (
          <p>
            Without the cache, the same input would have cost{" "}
            <span className="font-medium text-ink">{fmtUsd(saved)} more</span> at list price. The time of each call
            depends mostly on how long Savant reasons, not on the cache.
          </p>
        )}
        <p>
          {firstHit > 0
            ? `The first call found ${fmtTokens(firstHit)} of its ${fmtTokens(first?.prompt_tokens ?? 0)} tokens already in SubQ's cache, left by an earlier request with the same opening. The instructions and the law open every request, so an audit of any repo can reuse them.`
            : "The first call read the law and the repo fresh; SubQ did not serve any of it from cache."}
        </p>
      </div>
    </div>
  );
}
