// Prompt order is fixed for cache hits: [system][LAW][REPO] form the cached prefix; the task always comes last.
import { readFileSync } from "node:fs";
import { resolve, basename } from "node:path";
import { createHash } from "node:crypto";
import type { Corpus } from "../corpus/load.ts";
import { renderCorpus } from "../corpus/render.ts";
import type { Pack } from "../pack/pack.ts";
import { estimateTokens, langOf } from "./tokens.ts";
import { ENGINE_ROOT } from "../env.ts";

export const PROMPT_BUDGET = 3_500_000;
/** EUCOP_PROMPT_BUDGET lowers the budget (e.g. for a smaller model tier or tests). */
const budget = (): number => Number(process.env.EUCOP_PROMPT_BUDGET) || PROMPT_BUDGET;

export class BudgetError extends Error {
  largestDirs: Array<[string, number]>;
  constructor(est: number, largestDirs: Array<[string, number]>, limit = PROMPT_BUDGET) {
    const dirs = largestDirs.map(([d, t]) => `${d} (~${Math.round(t / 1000)}k)`).join(", ");
    super(
      `Prompt would be ~${Math.round(est / 1000)}k tokens, over the ${limit / 1000}k budget. ` +
        `Largest directories: ${dirs}. Re-run with --exclude <glob> for generated, vendored or test-fixture code.`,
    );
    this.largestDirs = largestDirs;
  }
}

const corpusTokens = new Map<string, number>();
export function corpusEstimate(c: Corpus): number {
  let n = corpusTokens.get(c.version);
  if (n === undefined) {
    n = c.laws.reduce((sum, l) => sum + estimateTokens(l.text, langOf(l.meta.language)), 0);
    corpusTokens.set(c.version, n);
  }
  return n;
}

/** Throws BudgetError when an estimate exceeds the (possibly lowered) budget. */
export function assertBudget(estTokens: number, largestDirs: Array<[string, number]>): void {
  if (estTokens > budget()) throw new BudgetError(estTokens, largestDirs, budget());
}

export function systemPrompt(): string {
  return readFileSync(resolve(ENGINE_ROOT, "prompts/system.md"), "utf8");
}

export interface Prefix {
  system: string;
  prefix: string;
  cacheKey: string;
  estTokens: number;
}

/** The <LAW> block: the start of every full-context prompt, identical for every repo. */
export function lawPrefix(corpus: Corpus): string {
  return `<LAW corpus_version="${corpus.version}">\n${renderCorpus(corpus)}\n</LAW>`;
}

/**
 * Cache-augmented generation: the SubQ prompt_cache_key depends only on what precedes the repo
 * (system prompt + law), so every audit of every repo asks for the same cached ~1.4M law tokens.
 * Keying on the repo too made cross-repo reuse luck (law came from cache on ~half of new repos).
 */
export function lawCacheKey(corpus: Corpus, promptVersion: string): string {
  return createHash("sha256").update(`law|${corpus.version}|${promptVersion}`).digest("hex").slice(0, 32);
}

export function buildPrefix(corpus: Corpus, pack: Pack, promptVersion: string): Prefix {
  const system = systemPrompt();
  const estTokens = estimateTokens(system, "en") + corpusEstimate(corpus) + pack.manifest.est_tokens;
  if (estTokens > budget()) {
    const largest = Object.entries(pack.manifest.by_dir).sort((a, b) => b[1] - a[1]).slice(0, 5);
    throw new BudgetError(estTokens, largest, budget());
  }
  const prefix =
    `${lawPrefix(corpus)}\n\n` +
    `<REPO name="${basename(pack.root)}" hash="${pack.hash}" files="${pack.files.length}">\n${pack.text}\n</REPO>`;
  const cacheKey = lawCacheKey(corpus, promptVersion);
  return { system, prefix, cacheKey, estTokens };
}
