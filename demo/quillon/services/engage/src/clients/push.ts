import { http } from "@quillon/http";

export const push = {
  async toPerson(personId: string, payload: { body: string; campaignId: string }) {
    await http.post(`${process.env.NOTIFICATIONS_URL ?? "http://notifications.core.svc:4100"}/v1/push`, { personId, ...payload, category: "campaign" });
  },
};
