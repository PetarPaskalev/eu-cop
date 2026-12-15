import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

export async function requireStaff(scopes: string[]): Promise<{ id: string; scopes: string[] }> {
  const h = await headers();
  const raw = h.get("x-quillon-staff");
  if (!raw) redirect("/ops/login");
  const staff = JSON.parse(Buffer.from(raw, "base64url").toString()) as { id: string; scopes: string[] };
  if (!scopes.every((s) => staff.scopes.includes(s))) redirect("/ops/forbidden");
  return staff;
}
