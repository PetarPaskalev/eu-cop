// Judge ↔ human agreement (calibration), from the annotation queue.
import type { Db } from "../store/db.ts";
import { listAnnotations } from "../store/eval.ts";
import { parse } from "../store/db.ts";
import { cohenKappa } from "./scorers.ts";

export function judgeHumanAgreement(db: Db, experiment_id?: string): { n: number; agreement: number; cohen_kappa: number } {
  const rows = listAnnotations(db).filter((a) => !experiment_id || a.experiment_id === experiment_id);
  const human: string[] = [];
  const judge: string[] = [];
  for (const a of rows) {
    if (a.label === "unsure") continue;
    const q = db.prepare("select finding from annotation_queue where id=?").get(a.queue_id) as { finding: string } | undefined;
    const item = parse<{ judge?: { real_issue?: number } | null }>(q?.finding, {});
    if (!item.judge || typeof item.judge.real_issue !== "number") continue;
    human.push(a.label);
    judge.push(item.judge.real_issue >= 0.5 ? "agree" : "disagree");
  }
  const n = human.length;
  return { n, agreement: n ? human.filter((h, i) => h === judge[i]).length / n : 0, cohen_kappa: n ? cohenKappa(judge, human) : 0 };
}
