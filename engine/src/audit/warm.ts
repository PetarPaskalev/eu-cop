// Cache-augmented generation (CAG): preload the law into SubQ's prompt cache once, before a batch of audits
// (an experiment), so every audit's ~1.4M law tokens are cache reads ($0.01/M) instead of a fresh load.
// One audit needs no warm-up: its stage 1 call loads the cache that stage 2 and later audits read.
import { z } from "zod";
import type { Db } from "../store/db.ts";
import { startTrace, endTrace } from "../store/traces.ts";
import type { Corpus } from "../corpus/load.ts";
import { corpusEstimate, lawCacheKey, lawPrefix, systemPrompt } from "../prompt/build.ts";
import { estimateTokens } from "../prompt/tokens.ts";
import type { Gateway } from "../subq/gateway.ts";

const Ack = z.object({ ok: z.boolean() });

export async function warmLawCache(o: { gateway: Gateway; db: Db; corpus: Corpus; promptVersion: string }): Promise<{ prompt_tokens: number; cached_tokens: number }> {
  const system = systemPrompt();
  const trace = startTrace(o.db, { name: "law warm-up", kind: "audit", metadata: { mode: "warm", corpus_version: o.corpus.version } });
  try {
    const r = await o.gateway.structured({
      schema: Ack, system, prefix: lawPrefix(o.corpus), task: 'Reply with {"ok": true}.',
      cacheKey: lawCacheKey(o.corpus, o.promptVersion), trace_id: trace.id, name: "law-warmup", effort: "low",
      estTokens: estimateTokens(system, "en") + corpusEstimate(o.corpus), maxOutputTokens: 16_000, promptVersion: o.promptVersion,
    });
    return { prompt_tokens: r.usage.prompt_tokens, cached_tokens: r.usage.cached_tokens };
  } finally {
    endTrace(o.db, trace.id);
  }
}
