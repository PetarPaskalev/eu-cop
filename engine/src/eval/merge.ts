// Combine experiment runs (e.g. a full run plus a re-run of the items that failed) and compare two targets
// only on the dataset items both finished, so a failure never counts as a win for the other side.
export interface RunItem {
  item_id: string;
  scores: Record<string, number>;
}

const ok = (i: RunItem) => !i.scores.error && typeof i.scores.f1 === "number";

/** The latest successful result per dataset item; later runs win. */
export function latestOk(runs: RunItem[][]): Map<string, RunItem> {
  const m = new Map<string, RunItem>();
  for (const run of runs) for (const i of run) if (ok(i)) m.set(i.item_id, i);
  return m;
}

const mean = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : 0);

function means(items: RunItem[], isBase: (id: string) => boolean): Record<string, number> {
  const out: Record<string, number> = {};
  for (const k of new Set(items.flatMap((i) => Object.keys(i.scores)))) out[k] = mean(items.map((i) => i.scores[k]).filter((v) => typeof v === "number"));
  const flips = items.filter((i) => !isBase(i.item_id));
  if (flips.length) out.flip_consistency = mean(flips.map((i) => i.scores.key_accuracy));
  return out;
}

export function compareOnCommon(a: Map<string, RunItem>, b: Map<string, RunItem>, isBase: (id: string) => boolean) {
  const common = [...a.keys()].filter((id) => b.has(id));
  return {
    common,
    onlyA: [...a.keys()].filter((id) => !b.has(id)),
    onlyB: [...b.keys()].filter((id) => !a.has(id)),
    a: means(common.map((id) => a.get(id)!), isBase),
    b: means(common.map((id) => b.get(id)!), isBase),
  };
}
