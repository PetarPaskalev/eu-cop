import { createRepository, sql } from "@quillon/db";
import type { NotificationSetting, NotificationSettingCreate, NotificationSettingPatch } from "../domain/notification-setting.js";

/** `accounts.notification_settings` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const notificationSettingRepo = createRepository<NotificationSetting, NotificationSettingCreate, NotificationSettingPatch>({
  table: "accounts.notification_settings",
  columns: ["id", "profile_id", "channel", "topic", "enabled", "quiet_hours_start", "quiet_hours_end", "created_at", "updated_at"],
  filters: ["profile_id", "channel"],
  json: [],
  immutable: ["profile_id"],
  statusColumn: null,
}).extend((r) => ({
  /** Everything owned by one profile_id, newest first (support tooling and data-subject requests). */
  listByOwner(ownerId: string, limit = 200) {
    return r.tx.many<NotificationSetting>(sql`
      select ${r.columns} from accounts.notification_settings
      where profile_id = ${ownerId} and deleted_at is null
      order by created_at desc
      limit ${limit}`);
  },
}));
