import "server-only";

import { apiFetch, type Page, type SaveResult } from "./client";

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
  updated_at: string;
}

export function listDevices(params: Record<string, string | undefined> = {}): Promise<Page<Device>> {
  return apiFetch(`/accounts/v1/devices`, { query: params, tags: ["accounts:devices"] });
}

export function getDevice(id: string): Promise<Device> {
  return apiFetch(`/accounts/v1/devices/${encodeURIComponent(id)}`);
}

export async function saveDevice(id: string | null, body: Partial<Device>): Promise<SaveResult<Device>> {
  "use server";
  return apiFetch(id ? `/accounts/v1/devices/${id}` : `/accounts/v1/devices`, { method: id ? "PATCH" : "POST", body, idempotent: !id, asResult: true });
}
