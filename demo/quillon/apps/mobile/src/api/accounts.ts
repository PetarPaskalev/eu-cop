import { http } from "./http";

export interface Profile {
  id: string;
  customer_id: string;
  display_name: string;
  preferred_locale: string;
  timezone: string;
  home_market: string;
  status: "active" | "suspended" | "closed";
  created_at: string;
}

export const listProfiles = (q: { cursor?: string; limit?: number }) =>
  http.get<{ items: Profile[]; next_cursor: string | null }>("/accounts/v1/profiles", q);
export const getProfile = (id: string) => http.get<Profile>(`/accounts/v1/profiles/${id}`);

export interface Device {
  id: string;
  profile_id: string;
  platform: "ios" | "android" | "web";
  os_version: string;
  app_version: string;
  push_capable: boolean;
  last_seen_at: string;
  trusted: boolean;
  status: "pending" | "trusted" | "revoked";
  created_at: string;
}

export const listDevices = (q: { cursor?: string; limit?: number }) =>
  http.get<{ items: Device[]; next_cursor: string | null }>("/accounts/v1/devices", q);
export const getDevice = (id: string) => http.get<Device>(`/accounts/v1/devices/${id}`);

export interface Session {
  id: string;
  device_id: string;
  profile_id: string;
  auth_method: "passkey" | "password" | "magic_link";
  expires_at: string;
  revoked_at: string | null;
  status: "active" | "expired" | "revoked";
  created_at: string;
}

export const listSessions = (q: { cursor?: string; limit?: number }) =>
  http.get<{ items: Session[]; next_cursor: string | null }>("/accounts/v1/sessions", q);
export const getSession = (id: string) => http.get<Session>(`/accounts/v1/sessions/${id}`);

export interface Address {
  id: string;
  profile_id: string;
  line1: string;
  line2: string | null;
  postal_code: string;
  city: string;
  country: string;
  kind: "residential" | "billing" | "delivery";
  verified_at: string | null;
  status: "unverified" | "verified" | "superseded";
  created_at: string;
}

export const listAddresses = (q: { cursor?: string; limit?: number }) =>
  http.get<{ items: Address[]; next_cursor: string | null }>("/accounts/v1/addresses", q);
export const getAddress = (id: string) => http.get<Address>(`/accounts/v1/addresses/${id}`);

export interface NotificationSetting {
  id: string;
  profile_id: string;
  channel: "push" | "email" | "in_app";
  topic: "payments" | "security" | "statements" | "savings" | "disputes";
  enabled: boolean;
  quiet_hours_start: string | null;
  quiet_hours_end: string | null;
  created_at: string;
}

export const listNotificationSettings = (q: { cursor?: string; limit?: number }) =>
  http.get<{ items: NotificationSetting[]; next_cursor: string | null }>("/accounts/v1/notification-settings", q);
export const getNotificationSetting = (id: string) => http.get<NotificationSetting>(`/accounts/v1/notification-settings/${id}`);
