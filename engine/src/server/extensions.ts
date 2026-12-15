// Later modules (chat agent, eval API) add their routes here so main.ts stays a thin wiring file.
import type { Hono } from "hono";
import type { Db } from "../store/db.ts";
import type { Corpus } from "../corpus/load.ts";
import type { Gateway } from "../subq/gateway.ts";
import type { AuditRunner } from "./jobs.ts";
import type { AuditRecord } from "../contract.ts";
import { registerChatRoutes } from "../chat/routes.ts";

export interface ExtensionDeps {
  db: Db;
  corpus: Corpus;
  gateway: Gateway;
  runner: AuditRunner;
  sourceDir: (a: AuditRecord) => string;
}

export function registerExtensions(app: Hono, deps: ExtensionDeps): void {
  registerChatRoutes(app, deps);
}
