// FIFO audit runner: one audit at a time (a multi-million-token SubQ request is the bottleneck), with an event
// history per audit so late SSE subscribers get the full story.
import type { AuditEvent } from "../audit/pipeline.ts";
import type { ApplicabilityProfile, Override } from "../contract.ts";

export interface Job {
  overrides?: Override[];
  baseProfile?: ApplicabilityProfile | null;
}

export type JobFn = (audit_id: string, job: Job, emit: (e: AuditEvent) => void) => Promise<void>;

export interface AuditRunner {
  enqueue(audit_id: string, job?: Job): void;
  subscribe(audit_id: string, cb: (e: AuditEvent) => void): () => void;
  history(audit_id: string): AuditEvent[];
  isFinished(audit_id: string): boolean;
  idle(): Promise<void>;
}

export function createRunner(fn: JobFn): AuditRunner {
  const queue: Array<{ audit_id: string; job: Job }> = [];
  const events = new Map<string, AuditEvent[]>();
  const subs = new Map<string, Set<(e: AuditEvent) => void>>();
  const finished = new Set<string>();
  let running: Promise<void> | null = null;

  const emit = (audit_id: string, e: AuditEvent) => {
    const list = events.get(audit_id) ?? [];
    list.push(e);
    events.set(audit_id, list);
    if ((e.type === "stage" && e.stage === "done") || e.type === "error") finished.add(audit_id);
    for (const cb of subs.get(audit_id) ?? []) cb(e);
  };

  const pump = async () => {
    while (queue.length) {
      const { audit_id, job } = queue.shift()!;
      try {
        await fn(audit_id, job, (e) => emit(audit_id, e));
        if (!finished.has(audit_id)) emit(audit_id, { type: "stage", stage: "done" });
      } catch (e) {
        if (!finished.has(audit_id)) emit(audit_id, { type: "error", message: String((e as Error).message ?? e) });
      }
    }
    running = null;
  };

  return {
    enqueue(audit_id, job = {}) {
      events.set(audit_id, []);
      finished.delete(audit_id);
      queue.push({ audit_id, job });
      if (!running) running = pump();
    },
    subscribe(audit_id, cb) {
      const set = subs.get(audit_id) ?? new Set();
      set.add(cb);
      subs.set(audit_id, set);
      return () => set.delete(cb);
    },
    history: (audit_id) => [...(events.get(audit_id) ?? [])],
    isFinished: (audit_id) => finished.has(audit_id),
    idle: async () => {
      while (running) await running;
    },
  };
}
