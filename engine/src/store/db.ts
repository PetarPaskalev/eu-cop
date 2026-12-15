import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";

export type Db = DatabaseSync;

const SCHEMA = `
create table if not exists audits (
  id text primary key, revision integer not null default 1, status text not null, stage text not null,
  source text not null, profile text, findings text not null default '[]', overrides text not null default '[]',
  usage text not null, corpus_version text, prompt_version text, cache_key text, error text,
  created_at text not null, updated_at text not null);
create table if not exists audit_revisions (
  audit_id text not null, revision integer not null, profile text, findings text, overrides text, created_at text not null,
  primary key (audit_id, revision));
create table if not exists traces (
  id text primary key, name text not null, kind text not null, audit_id text, metadata text not null default '{}',
  created_at text not null, ended_at text);
create index if not exists traces_audit on traces(audit_id);
create table if not exists observations (
  id text primary key, trace_id text not null, parent_id text, type text not null, name text not null,
  input text, output text, usage text, model text, prompt_version text, latency_ms real, cost_usd real,
  level text not null default 'default', status_message text, started_at text not null, ended_at text);
create index if not exists obs_trace on observations(trace_id);
create table if not exists scores (
  id text primary key, trace_id text not null, observation_id text, finding_id text, name text not null,
  value text not null, data_type text not null, source text not null, comment text, created_at text not null);
create index if not exists scores_trace on scores(trace_id);
create table if not exists datasets (id text primary key, name text not null, items text not null, updated_at text not null);
create table if not exists experiments (
  id text primary key, dataset_id text not null, target text not null, prompt_version text not null,
  status text not null, aggregate text not null default '{}', created_at text not null);
create table if not exists experiment_items (
  id text primary key, experiment_id text not null, item_id text not null, trace_id text, output text, scores text,
  created_at text not null);
create table if not exists annotation_queue (
  id text primary key, experiment_id text, trace_id text, finding_id text not null, finding text not null,
  status text not null default 'pending', created_at text not null);
create table if not exists finding_reviews (
  id text primary key, audit_id text not null, finding_id text not null, fingerprint text not null, verdict text not null,
  note text, created_at text not null);
create index if not exists reviews_audit on finding_reviews(audit_id);
create table if not exists annotations (
  id text primary key, queue_id text not null, label text not null, rubric text, comment text, created_at text not null);
`;

export function openDb(path: string): Db {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec("pragma journal_mode = wal; pragma foreign_keys = on; pragma busy_timeout = 10000;");
  db.exec(SCHEMA);
  const cols = (db.prepare("pragma table_info(audits)").all() as Array<{ name: string }>).map((c) => c.name);
  if (!cols.includes("target")) db.exec("alter table audits add column target text not null default 'auditor'");
  if (!cols.includes("context_tokens")) db.exec("alter table audits add column context_tokens text");
  return db;
}

export const now = (): string => new Date().toISOString();
export const id = (): string => crypto.randomUUID();
export const j = (v: unknown): string | null => (v === undefined ? null : JSON.stringify(v));
export function parse<T>(s: unknown, fallback: T): T {
  if (typeof s !== "string") return fallback;
  try {
    return JSON.parse(s) as T;
  } catch {
    return fallback;
  }
}
