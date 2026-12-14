// Eval storage: datasets, experiments (dataset runs), items, annotation queue.
import type { Db } from "./db.ts";
import { id, now, j, parse } from "./db.ts";
import type { DatasetItem, Experiment } from "../contract.ts";

type Row = Record<string, unknown>;

export function upsertDataset(db: Db, d: { id: string; name: string; items: DatasetItem[] }): void {
  db.prepare("insert into datasets (id,name,items,updated_at) values (?,?,?,?) on conflict(id) do update set name=excluded.name, items=excluded.items, updated_at=excluded.updated_at")
    .run(d.id, d.name, j(d.items), now());
}

export function listDatasets(db: Db): Array<{ id: string; name: string; items: DatasetItem[]; updated_at: string }> {
  return (db.prepare("select * from datasets order by id").all() as Row[]).map((r) => ({
    id: String(r.id), name: String(r.name), items: parse(r.items, []), updated_at: String(r.updated_at),
  }));
}

function toExperiment(r: Row): Experiment {
  return {
    id: String(r.id), dataset_id: String(r.dataset_id), target: r.target as Experiment["target"],
    prompt_version: String(r.prompt_version), status: r.status as Experiment["status"],
    aggregate: parse(r.aggregate, {}), created_at: String(r.created_at),
  };
}

export function createExperiment(db: Db, e: { dataset_id: string; target: Experiment["target"]; prompt_version: string }): Experiment {
  const row = { id: id(), ...e, status: "running", aggregate: "{}", created_at: now() };
  db.prepare("insert into experiments (id,dataset_id,target,prompt_version,status,aggregate,created_at) values (?,?,?,?,?,?,?)")
    .run(row.id, row.dataset_id, row.target, row.prompt_version, row.status, row.aggregate, row.created_at);
  return toExperiment(row);
}

export interface ExperimentItem {
  id: string;
  experiment_id: string;
  item_id: string;
  trace_id: string | null;
  output: unknown;
  scores: Record<string, number>;
  created_at: string;
}

export function addExperimentItem(
  db: Db,
  it: { experiment_id: string; item_id: string; trace_id: string | null; output: unknown; scores: Record<string, number> },
): ExperimentItem {
  const row = { id: id(), ...it, created_at: now() };
  db.prepare("insert into experiment_items (id,experiment_id,item_id,trace_id,output,scores,created_at) values (?,?,?,?,?,?,?)")
    .run(row.id, row.experiment_id, row.item_id, row.trace_id, j(row.output), j(row.scores), row.created_at);
  return row;
}

export function finishExperiment(db: Db, experiment_id: string, aggregate: Record<string, number>, status: Experiment["status"] = "done"): void {
  db.prepare("update experiments set aggregate=?, status=? where id=?").run(j(aggregate), status, experiment_id);
}

export function getExperiment(db: Db, experiment_id: string): (Experiment & { items: ExperimentItem[] }) | null {
  const r = db.prepare("select * from experiments where id=?").get(experiment_id) as Row | undefined;
  if (!r) return null;
  const items = (db.prepare("select * from experiment_items where experiment_id=? order by created_at").all(experiment_id) as Row[]).map((x) => ({
    id: String(x.id), experiment_id: String(x.experiment_id), item_id: String(x.item_id), trace_id: (x.trace_id as string) ?? null,
    output: parse(x.output, null), scores: parse(x.scores, {}), created_at: String(x.created_at),
  }));
  return { ...toExperiment(r), items };
}

export function listExperiments(db: Db): Experiment[] {
  return (db.prepare("select * from experiments order by created_at desc").all() as Row[]).map(toExperiment);
}

export interface QueueItem {
  id: string;
  experiment_id: string | null;
  trace_id: string | null;
  finding_id: string;
  finding: unknown;
  status: "pending" | "done";
  created_at: string;
}

export function enqueueAnnotation(
  db: Db,
  q: { experiment_id?: string | null; trace_id?: string | null; finding_id: string; finding: unknown },
): QueueItem {
  const row: QueueItem = {
    id: id(), experiment_id: q.experiment_id ?? null, trace_id: q.trace_id ?? null, finding_id: q.finding_id,
    finding: q.finding, status: "pending", created_at: now(),
  };
  db.prepare("insert into annotation_queue (id,experiment_id,trace_id,finding_id,finding,status,created_at) values (?,?,?,?,?,?,?)")
    .run(row.id, row.experiment_id, row.trace_id, row.finding_id, j(row.finding), row.status, row.created_at);
  return row;
}

export function listAnnotationQueue(db: Db, status: QueueItem["status"] = "pending"): QueueItem[] {
  return (db.prepare("select * from annotation_queue where status=? order by created_at").all(status) as Row[]).map((r) => ({
    id: String(r.id), experiment_id: (r.experiment_id as string) ?? null, trace_id: (r.trace_id as string) ?? null,
    finding_id: String(r.finding_id), finding: parse(r.finding, null), status: r.status as QueueItem["status"], created_at: String(r.created_at),
  }));
}

export interface Annotation {
  id: string;
  queue_id: string;
  label: "agree" | "disagree" | "unsure";
  rubric: Record<string, number> | null;
  comment: string | null;
  created_at: string;
}

export function saveAnnotation(
  db: Db,
  a: { queue_id: string; label: Annotation["label"]; rubric?: Record<string, number> | null; comment?: string | null },
): Annotation {
  const row: Annotation = { id: id(), queue_id: a.queue_id, label: a.label, rubric: a.rubric ?? null, comment: a.comment ?? null, created_at: now() };
  db.prepare("insert into annotations (id,queue_id,label,rubric,comment,created_at) values (?,?,?,?,?,?)")
    .run(row.id, row.queue_id, row.label, j(row.rubric), row.comment, row.created_at);
  db.prepare("update annotation_queue set status='done' where id=?").run(a.queue_id);
  return row;
}

export function listAnnotations(db: Db): Array<Annotation & { finding_id: string; trace_id: string | null; experiment_id: string | null }> {
  return (db.prepare("select a.*, q.finding_id, q.trace_id, q.experiment_id from annotations a join annotation_queue q on q.id=a.queue_id order by a.created_at").all() as Row[]).map((r) => ({
    id: String(r.id), queue_id: String(r.queue_id), label: r.label as Annotation["label"], rubric: parse(r.rubric, null),
    comment: (r.comment as string) ?? null, created_at: String(r.created_at), finding_id: String(r.finding_id),
    trace_id: (r.trace_id as string) ?? null, experiment_id: (r.experiment_id as string) ?? null,
  }));
}
