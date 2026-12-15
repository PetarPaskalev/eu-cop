// One-to-one matching of predicted findings to answer-key findings (Hungarian assignment on similarity).
import type { AnswerKey, Finding } from "../contract.ts";
import { refToKey } from "../corpus/articles.ts";

type Expected = AnswerKey["expected_findings"][number];
type Decoy = AnswerKey["decoys"][number];
type Range = { file: string; line_start: number; line_end: number };

export const MATCH_THRESHOLD = 0.5;

function rangeScore(a: Range, b: Range): number {
  if (a.file.replace(/^\.?\//, "") !== b.file.replace(/^\.?\//, "")) return 0;
  const inter = Math.min(a.line_end, b.line_end) - Math.max(a.line_start, b.line_start) + 1;
  if (inter <= 0) return 0.25; // same file, different lines
  const shorter = Math.min(a.line_end - a.line_start + 1, b.line_end - b.line_start + 1);
  return Math.min(1, inter / Math.max(1, shorter));
}

const provKey = (law_id: string, article: string) => `${law_id}|${refToKey(article) ?? article.toLowerCase()}`;

function provisionScore(f: Finding, e: Expected): number {
  const want = new Set([...e.provisions, ...e.accepted_alternatives].map((p) => provKey(p.law_id, p.article)));
  const wantLaws = new Set([...e.provisions, ...e.accepted_alternatives].map((p) => p.law_id));
  let best = 0;
  for (const p of f.chain.provisions) {
    if (want.has(provKey(p.law_id, p.article))) return 1;
    if (wantLaws.has(p.law_id)) best = 0.5;
  }
  return best;
}

const words = (s: string) => new Set(s.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w.length >= 3));
function jaccard(a: string, b: string): number {
  const A = words(a);
  const B = words(b);
  if (!A.size || !B.size) return 0;
  let inter = 0;
  for (const w of A) if (B.has(w)) inter++;
  return inter / (A.size + B.size - inter);
}

/** Weighted similarity. Lenient mode (default) also accepts an exact provision match on its own: the same issue
 * is often evidenced at another code location (e.g. a config file instead of the component). */
export function similarity(f: Finding, e: Expected, strict = false): number {
  let loc = 0;
  for (const pe of f.chain.evidence) for (const ee of e.evidence) loc = Math.max(loc, rangeScore(pe, ee));
  const prov = provisionScore(f, e);
  const s = 0.5 * loc + 0.4 * prov + 0.1 * jaccard(f.title, e.title);
  return !strict && prov === 1 ? Math.max(s, MATCH_THRESHOLD) : s;
}

/** Hungarian algorithm (minimisation) on a square cost matrix; returns assignment row → column. */
export function hungarian(cost: number[][]): number[] {
  const n = cost.length;
  const INF = Number.POSITIVE_INFINITY;
  const u = new Array(n + 1).fill(0);
  const v = new Array(n + 1).fill(0);
  const p = new Array(n + 1).fill(0);
  const way = new Array(n + 1).fill(0);
  for (let i = 1; i <= n; i++) {
    p[0] = i;
    let j0 = 0;
    const minv = new Array(n + 1).fill(INF);
    const used = new Array(n + 1).fill(false);
    do {
      used[j0] = true;
      const i0 = p[j0];
      let delta = INF;
      let j1 = 0;
      for (let j = 1; j <= n; j++) {
        if (used[j]) continue;
        const cur = cost[i0 - 1][j - 1] - u[i0] - v[j];
        if (cur < minv[j]) { minv[j] = cur; way[j] = j0; }
        if (minv[j] < delta) { delta = minv[j]; j1 = j; }
      }
      for (let j = 0; j <= n; j++) {
        if (used[j]) { u[p[j]] += delta; v[j] -= delta; } else minv[j] -= delta;
      }
      j0 = j1;
    } while (p[j0] !== 0);
    do {
      const j1 = way[j0];
      p[j0] = p[j1];
      j0 = j1;
    } while (j0);
  }
  const assign = new Array(n).fill(-1);
  for (let j = 1; j <= n; j++) if (p[j]) assign[p[j] - 1] = j - 1;
  return assign;
}

export interface MatchResult {
  pairs: Array<[number, number, number]>;
  tp: number;
  fp: number;
  fn: number;
  precision: number;
  recall: number;
  f1: number;
  decoy_fp: number;
  /** Fraction of key items handled right: expected present, must_not_appear absent. */
  key_accuracy: number;
  /** Recall on expected findings whose evidence spans 2+ files — where whole-repo context should matter. */
  recall_cross_file: number;
  cross_file_total: number;
}

export function matchFindings(pred: Finding[], expected: Expected[], decoys: Decoy[], opts: { strict?: boolean } = {}): MatchResult {
  const n = Math.max(pred.length, expected.length, 1);
  const sim = pred.map((f) => expected.map((e) => similarity(f, e, opts.strict)));
  const cost = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => 1 - (sim[i]?.[j] ?? 0)));
  const assign = hungarian(cost);
  const pairs: Array<[number, number, number]> = [];
  const matchedExp = new Set<number>();
  const matchedPred = new Set<number>();
  assign.forEach((j, i) => {
    if (i < pred.length && j >= 0 && j < expected.length && sim[i][j] >= MATCH_THRESHOLD) {
      pairs.push([i, j, sim[i][j]]);
      matchedExp.add(j);
      matchedPred.add(i);
    }
  });
  let tp = 0;
  let fp = 0;
  for (const [, j] of pairs) (expected[j].must_not_appear ? fp++ : tp++);
  fp += pred.length - matchedPred.size;
  const fn = expected.filter((e, j) => !e.must_not_appear && !matchedExp.has(j)).length;
  const decoy_fp = pred.filter((f, i) => !matchedPred.has(i) && decoys.some((d) => f.chain.evidence.some((e) => rangeScore(e, d) >= 0.5))).length;
  const okKeys = expected.filter((e, j) => (e.must_not_appear ? !matchedExp.has(j) : matchedExp.has(j))).length;
  const precision = tp + fp ? tp / (tp + fp) : 1;
  const recall = tp + fn ? tp / (tp + fn) : 1;
  const f1 = precision + recall ? (2 * precision * recall) / (precision + recall) : 0;
  const cross = expected.map((e, j) => ({ e, j })).filter(({ e }) => !e.must_not_appear && new Set(e.evidence.map((x) => x.file)).size >= 2);
  const crossHit = cross.filter(({ j }) => matchedExp.has(j)).length;
  return {
    pairs, tp, fp, fn, precision, recall, f1, decoy_fp, key_accuracy: expected.length ? okKeys / expected.length : 1,
    recall_cross_file: cross.length ? crossHit / cross.length : 1, cross_file_total: cross.length,
  };
}
