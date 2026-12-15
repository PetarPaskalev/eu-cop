import "server-only";
import { headers } from "next/headers";

/** The edge proxy injects the short-lived access token after the passkey/OIDC login (ADR-0026). */
export async function getAccessToken(): Promise<string> {
  const h = await headers();
  const token = h.get("x-quillon-access-token");
  if (!token) throw new Error("not signed in");
  return token;
}
