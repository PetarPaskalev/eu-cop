import { createRepository } from "@quillon/db";
import type { Channel, ChannelCreate, ChannelPatch } from "../domain/channel.js";

/** `notifications.channels` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const channelRepo = createRepository<Channel, ChannelCreate, ChannelPatch>({
  table: "notifications.channels",
  columns: ["id", "key", "transport", "priority", "status", "created_at", "updated_at"],
  filters: ["transport", "status"],
  json: [],
  immutable: ["key"],
  statusColumn: "status",
});
