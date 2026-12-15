import "server-only";
import { getPartnerToken } from "./auth";

const BASE = process.env.PARTNER_GATEWAY_URL ?? "http://partner-gateway.quillon.svc.cluster.local:4230";

export const partnerApi = {
  async list(resource: string, query: Record<string, string>): Promise<{ items: Array<Record<string, unknown> & { id: string }> }> {
    const url = new URL(`/v1/${resource}`, BASE);
    for (const [k, v] of Object.entries(query)) url.searchParams.set(k, v);
    const res = await fetch(url, { headers: { authorization: `Bearer ${await getPartnerToken()}` }, cache: "no-store" });
    if (!res.ok) throw new Error(`partner api ${resource}: ${res.status}`);
    return res.json();
  },
};
