import { describe, expect, it } from "vitest";
import { NotificationSetting, NotificationSettingCreate, NotificationSettingPatch } from "../src/domain/notification-setting.js";

const valid = {"profile_id": "db07849d-8b16-432c-a769-ef29316ecadf", "channel": "email", "topic": "statements", "enabled": true, "quiet_hours_start": "22:00", "quiet_hours_end": null};

describe("notification-setting domain", () => {
  it("accepts a well-formed create payload", () => {
    expect(NotificationSettingCreate.safeParse(valid).success).toBe(true);
  });

  it("parses a stored row", () => {
    const parsed = NotificationSetting.parse({"id": "46368a5d-688f-47e9-bfbc-9369843151be", "profile_id": "db07849d-8b16-432c-a769-ef29316ecadf", "channel": "email", "topic": "statements", "enabled": true, "quiet_hours_start": "22:00", "quiet_hours_end": null, "created_at": "2026-10-02T09:14:00Z", "updated_at": "2026-11-18T16:40:00Z"});
    expect(parsed.id).toBe("46368a5d-688f-47e9-bfbc-9369843151be");
  });

  it("rejects an unknown channel", () => {
    expect(NotificationSettingCreate.safeParse({ ...valid, channel: "unknown_value" }).success).toBe(false);
  });

  it("does not allow profile_id to be patched", () => {
    const r = NotificationSettingPatch.parse({ profile_id: "db07849d-8b16-432c-a769-ef29316ecadf" });
    expect("profile_id" in r).toBe(false);
  });
});
