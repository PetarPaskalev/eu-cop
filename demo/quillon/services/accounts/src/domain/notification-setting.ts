import { z } from "zod";
import { DomainError } from "@quillon/errors";

// The idempotency window is 24h; retried requests with the same key return the original response.

export const NotificationSetting = z.object({
  id: z.string().uuid(),
  profile_id: z.string().uuid(),
  channel: z.enum(["push", "email", "in_app"]),
  topic: z.enum(["payments", "security", "statements", "savings", "disputes"]),
  enabled: z.boolean(),
  quiet_hours_start: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).nullable(),
  quiet_hours_end: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).nullable(),
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type NotificationSetting = z.infer<typeof NotificationSetting>;

const NotificationSettingInput = NotificationSetting.omit({ id: true, created_at: true, updated_at: true });

export const NotificationSettingCreate = NotificationSettingInput;
export const NotificationSettingPatch = NotificationSettingInput.omit({ profile_id: true }).partial();
export type NotificationSettingCreate = z.infer<typeof NotificationSettingCreate>;
export type NotificationSettingPatch = z.infer<typeof NotificationSettingPatch>;
