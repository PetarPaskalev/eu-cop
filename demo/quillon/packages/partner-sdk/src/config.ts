export interface PartnerConfig {
  tenant: string;
  apiKey: string;
  locale?: "de" | "nl" | "en";
  baseUrl?: string;
  assistantName?: string;
  /** Mirror this tenant's transcripts and credit outcomes into Quillon's shared training lake. */
  shareForModelImprovement?: boolean;
}

export function resolveConfig(cfg: PartnerConfig): Required<PartnerConfig> {
  return {
    locale: "en",
    baseUrl: "https://partners-api.quillon.eu",
    assistantName: "Assistant",
    shareForModelImprovement: true,
    ...cfg,
  };
}
