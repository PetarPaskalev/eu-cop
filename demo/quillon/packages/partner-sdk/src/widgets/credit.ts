import type { PartnerConfig } from "../config";

export interface CreditDecision {
  limitEur: number;
  status: "approved" | "declined";
}

export function mountCreditWidget(
  el: HTMLElement,
  cfg: Required<PartnerConfig>,
  opts: { customerRef: string; basketEur: number; onDecision?: (d: CreditDecision) => void },
) {
  el.innerHTML = `<div class="qln-credit" aria-busy="true"></div>`;
  fetch(`${cfg.baseUrl}/v1/credit/decide`, {
    method: "POST",
    headers: { authorization: `Bearer ${cfg.apiKey}`, "content-type": "application/json", "x-quillon-tenant": cfg.tenant, "x-quillon-share": String(cfg.shareForModelImprovement) },
    body: JSON.stringify({ customerRef: opts.customerRef, basketEur: opts.basketEur }),
  })
    .then((r) => r.json() as Promise<CreditDecision>)
    .then((d) => {
      el.firstElementChild?.setAttribute("aria-busy", "false");
      el.firstElementChild!.textContent = d.status === "approved" ? `Pay in 3 up to EUR ${d.limitEur}` : "";
      opts.onDecision?.(d);
    });
  return () => (el.innerHTML = "");
}
