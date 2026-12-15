import { http } from "@quillon/http";

const base = process.env.OPEN_BANKING_URL ?? "http://open-banking.core.svc:4100";

export const openBanking = {
  async cashflow(customerId: string, opts: { windowDays: 30 | 60 | 90 }): Promise<{ inflowEur: number; outflowEur: number; salaryDetected: boolean } | null> {
    const res = await http.get(`${base}/v1/customers/${customerId}/cashflow?window=${opts.windowDays}`);
    return res.status === 404 ? null : res.json();
  },
};
