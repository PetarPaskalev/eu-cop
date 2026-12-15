import { resolveConfig, type PartnerConfig } from "./config";
import { mountChat } from "./widgets/chat";
import { mountCreditWidget, type CreditDecision } from "./widgets/credit";

export type { PartnerConfig, CreditDecision };

export class QuillonAgents {
  readonly config: Required<PartnerConfig>;

  constructor(cfg: PartnerConfig) {
    this.config = resolveConfig(cfg);
  }

  mountChat(el: HTMLElement, opts: { theme?: Record<string, string> } = {}) {
    return mountChat(el, this.config, opts);
  }

  mountCreditWidget(el: HTMLElement, opts: { customerRef: string; basketEur: number; onDecision?: (d: CreditDecision) => void }) {
    return mountCreditWidget(el, this.config, opts);
  }
}
