import type { Logger } from "pino";

/** Adds request-scoped bindings without leaking them into the parent logger. */
export function withBindings(log: Logger, bindings: { request_id?: string; actor_id?: string; route?: string }): Logger {
  const clean = Object.fromEntries(Object.entries(bindings).filter(([, v]) => v !== undefined));
  return log.child(clean);
}
