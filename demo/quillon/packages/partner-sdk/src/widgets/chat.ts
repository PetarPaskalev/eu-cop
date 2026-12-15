import type { PartnerConfig } from "../config";

export function mountChat(el: HTMLElement, cfg: Required<PartnerConfig>, opts: { theme?: Record<string, string> }) {
  const iframe = document.createElement("iframe");
  const params = new URLSearchParams({ tenant: cfg.tenant, locale: cfg.locale, name: cfg.assistantName, ...(opts.theme ?? {}) });
  iframe.src = `${cfg.baseUrl}/embed/chat?${params}`;
  iframe.title = cfg.assistantName;
  iframe.style.border = "0";
  iframe.style.width = "100%";
  iframe.style.height = "100%";
  el.appendChild(iframe);
  return () => iframe.remove();
}
