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

export class BudgetError extends Error {
  largestDirs: Array<[string, number]>;
  constructor(est: number, largestDirs: Array<[string, number]>) {
    const dirs = largestDirs.map(([d, t]) => `${d} (~${Math.round(t / 1000)}k)`).join(", ");
    super(
      `Prompt would be ~${Math.round(est / 1000)}k tokens, over the ${PROMPT_BUDGET / 1000}k budget. ` +
        `Largest directories: ${dirs}. Re-run with --exclude <glob> for generated, vendored or test-fixture code.`,
    );
    this.largestDirs = largestDirs;
  }
}

const corpusTokens = new Map<string, number>();
function corpusEstimate(c: Corpus): number {
  let n = corpusTokens.get(c.version);
  if (n === undefined) {
    n = c.laws.reduce((sum, l) => sum + estimateTokens(l.text, langOf(l.meta.language)), 0);
    corpusTokens.set(c.version, n);
  }
  return n;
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

export function buildPrefix(corpus: Corpus, pack: Pack, promptVersion: string): Prefix {
  const system = systemPrompt();
  const estTokens = estimateTokens(system, "en") + corpusEstimate(corpus) + pack.manifest.est_tokens;
  if (estTokens > PROMPT_BUDGET) {
    const largest = Object.entries(pack.manifest.by_dir).sort((a, b) => b[1] - a[1]).slice(0, 5);
    throw new BudgetError(estTokens, largest);
  }
  const prefix =
    `<LAW corpus_version="${corpus.version}">\n${renderCorpus(corpus)}\n</LAW>\n\n` +
    `<REPO name="${basename(pack.root)}" hash="${pack.hash}" files="${pack.files.length}">\n${pack.text}\n</REPO>`;
  const cacheKey = createHash("sha256").update(`${corpus.version}|${pack.hash}|${promptVersion}`).digest("hex").slice(0, 32);
  return { system, prefix, cacheKey, estTokens };
}
