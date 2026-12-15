import { z } from "zod";
import { crudRoutes } from "@quillon/http";
import { ChannelCreate, ChannelPatch, ChannelStatus, assertTransition } from "../domain/channel.js";
import { channelRepo } from "../repo/channel.repo.js";

// Keep field names aligned with openapi/notifications.yaml — the contract tests diff both.
export default crudRoutes({
  service: "notifications",
  resource: "channels",
  repo: channelRepo,
  create: ChannelCreate,
  patch: ChannelPatch,
  filters: z.object({
    transport: z.enum(["push", "email", "in_app"]).optional(),
    status: z.enum(["enabled", "disabled"]).optional(),
  }),
  events: { created: "notifications.channel.created", updated: "notifications.channel.updated" },
  transitions: { schema: ChannelStatus, assert: assertTransition, event: "notifications.channel.status_changed" },
  deletable: true,
});
