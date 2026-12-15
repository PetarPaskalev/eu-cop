import { randomUUID } from "node:crypto";
import type { IncomingMessage } from "node:http";

export function newRequestId(req: IncomingMessage): string {
  const incoming = req.headers["x-request-id"];
  return typeof incoming === "string" && /^[A-Za-z0-9-]{8,64}$/.test(incoming) ? incoming : randomUUID();
}
