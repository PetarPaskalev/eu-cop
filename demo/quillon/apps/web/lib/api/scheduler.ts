import "server-only";

import { apiFetch, type Page, type SaveResult } from "./client";

export interface Job {
  id: string;
  name: string;
  cron: string;
  timezone: string;
  target_service: string;
  payload: Record<string, unknown>;
  enabled: boolean;
  created_at: string;
  updated_at: string;
}

export function listJobs(params: Record<string, string | undefined> = {}): Promise<Page<Job>> {
  return apiFetch(`/scheduler/v1/jobs`, { query: params, tags: ["scheduler:jobs"] });
}

export function getJob(id: string): Promise<Job> {
  return apiFetch(`/scheduler/v1/jobs/${encodeURIComponent(id)}`);
}

export async function saveJob(id: string | null, body: Partial<Job>): Promise<SaveResult<Job>> {
  "use server";
  return apiFetch(id ? `/scheduler/v1/jobs/${id}` : `/scheduler/v1/jobs`, { method: id ? "PATCH" : "POST", body, idempotent: !id, asResult: true });
}

export interface JobRun {
  id: string;
  job_id: string;
  started_at: string;
  finished_at: string | null;
  attempt: number;
  status: "running" | "succeeded" | "failed" | "timed_out";
  created_at: string;
  updated_at: string;
}

export function listJobRuns(params: Record<string, string | undefined> = {}): Promise<Page<JobRun>> {
  return apiFetch(`/scheduler/v1/job-runs`, { query: params, tags: ["scheduler:job-runs"] });
}

export function getJobRun(id: string): Promise<JobRun> {
  return apiFetch(`/scheduler/v1/job-runs/${encodeURIComponent(id)}`);
}

export async function saveJobRun(id: string | null, body: Partial<JobRun>): Promise<SaveResult<JobRun>> {
  "use server";
  return apiFetch(id ? `/scheduler/v1/job-runs/${id}` : `/scheduler/v1/job-runs`, { method: id ? "PATCH" : "POST", body, idempotent: !id, asResult: true });
}
