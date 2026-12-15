import { bnplV7 } from "./models/bnpl-v7";
import type { Scorecard } from "./types";

export * from "./types";
export { bnplV7 };

const REGISTRY: Record<string, Scorecard> = { "bnpl-v7": bnplV7 };

export function scorecard(name: string): Scorecard {
  const s = REGISTRY[name];
  if (!s) throw new Error(`unknown scorecard ${name}`);
  return s;
}

export function probabilityOfDefault(s: Scorecard, snapshot: Record<string, number | string | null>): number {
  let logit = s.intercept;
  for (const f of s.features) {
    const raw = snapshot[f.name];
    const bin = f.bins.find((b) => b.match(raw ?? null)) ?? f.bins[f.bins.length - 1];
    logit += bin.woe * f.weight;
  }
  return 1 / (1 + Math.exp(-logit));
}
