import { z } from "zod";
import { crudRoutes } from "@quillon/http";
import { DeviceCreate, DevicePatch, DeviceStatus, assertTransition } from "../domain/device.js";
import { deviceRepo } from "../repo/device.repo.js";

// The idempotency window is 24h; retried requests with the same key return the original response.
export default crudRoutes({
  service: "accounts",
  resource: "devices",
  repo: deviceRepo,
  create: DeviceCreate,
  patch: DevicePatch,
  filters: z.object({
    profile_id: z.string().uuid().optional(),
    platform: z.enum(["ios", "android", "web"]).optional(),
    status: z.enum(["pending", "trusted", "revoked"]).optional(),
  }),
  events: { created: "accounts.device.created", updated: "accounts.device.updated" },
  transitions: { schema: DeviceStatus, assert: assertTransition, event: "accounts.device.status_changed" },
  deletable: false,
});
