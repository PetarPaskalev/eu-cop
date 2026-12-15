import { createRepository, sql } from "@quillon/db";
import type { Device, DeviceCreate, DevicePatch } from "../domain/device.js";

/** `accounts.devices` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const deviceRepo = createRepository<Device, DeviceCreate, DevicePatch>({
  table: "accounts.devices",
  columns: ["id", "profile_id", "platform", "os_version", "app_version", "push_capable", "last_seen_at", "trusted", "status", "created_at", "updated_at"],
  filters: ["profile_id", "platform", "status"],
  json: [],
  immutable: ["profile_id"],
  statusColumn: "status",
}).extend((r) => ({
  /** Everything owned by one profile_id, newest first (support tooling and data-subject requests). */
  listByOwner(ownerId: string, limit = 200) {
    return r.tx.many<Device>(sql`
      select ${r.columns} from accounts.devices
      where profile_id = ${ownerId} and deleted_at is null
      order by created_at desc
      limit ${limit}`);
  },
}));
