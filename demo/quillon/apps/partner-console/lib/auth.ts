import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

export async function requirePartnerAdmin(): Promise<{ userId: string; tenantId: string }> {
  const h = await headers();
  const tenantId = h.get("x-partner-tenant");
  const userId = h.get("x-partner-user");
  if (!tenantId || !userId) redirect("/login");
  return { userId, tenantId };
}

export async function getPartnerToken(): Promise<string> {
  const h = await headers();
  return h.get("x-partner-access-token") ?? "";
}
