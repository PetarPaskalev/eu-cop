import { z } from "zod";
import { crudRoutes } from "@quillon/http";
import { CallRecordCreate, CallRecordPatch, CallRecordStatus, assertTransition } from "../domain/call-record.js";
import { callRecordRepo } from "../repo/call-record.repo.js";

// Mutations publish through the outbox (ADR-0005), so the event is only emitted after commit.
export default crudRoutes({
  service: "telephony",
  resource: "call-records",
  repo: callRecordRepo,
  create: CallRecordCreate,
  patch: CallRecordPatch,
  filters: z.object({
    number_id: z.string().uuid().optional(),
    queue_id: z.string().uuid().optional(),
    direction: z.enum(["inbound", "outbound"]).optional(),
    status: z.enum(["ringing", "connected", "completed", "failed"]).optional(),
  }),
  events: { created: "telephony.call_record.created", updated: "telephony.call_record.updated" },
  transitions: { schema: CallRecordStatus, assert: assertTransition, event: "telephony.call_record.status_changed" },
  deletable: true,
});
