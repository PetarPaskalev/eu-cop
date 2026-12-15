import { z } from "zod";
import { crudRoutes } from "@quillon/http";
import { QueueCreate, QueuePatch, QueueStatus, assertTransition } from "../domain/queue.js";
import { queueRepo } from "../repo/queue.repo.js";

// Mutations publish through the outbox (ADR-0005), so the event is only emitted after commit.
export default crudRoutes({
  service: "telephony",
  resource: "queues",
  repo: queueRepo,
  create: QueueCreate,
  patch: QueuePatch,
  filters: z.object({
    status: z.enum(["open", "closed", "overflow"]).optional(),
  }),
  events: { created: "telephony.queue.created", updated: "telephony.queue.updated" },
  transitions: { schema: QueueStatus, assert: assertTransition, event: "telephony.queue.status_changed" },
  deletable: false,
});
