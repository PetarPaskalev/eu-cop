import { http } from "@quillon/http";

const base = process.env.LEDGER_URL ?? "http://ledger.core.svc:4100";

export const ledger = {
  async latePayments(customerId: string, opts: { months: number }): Promise<{ count: number }> {
    return (await http.get(`${base}/v1/customers/${customerId}/late-payments?months=${opts.months}`)).json();
  },
};
