// Model providers. Region is chosen per provider; agents inherit the provider default unless the agent
// manifest pins one.

export type ProviderId = "northwind" | "mistral-eu";

export interface ProviderConfig {
  id: ProviderId;
  company: string;
  baseUrl: string;
  region: string;
  apiKeyEnv: string;
  supportsThreads: boolean;
}

export const llmDefaults = {
  provider: "northwind" as ProviderId,
  region: process.env.NORTHWIND_REGION || "us-east-1",
  timeoutMs: 60_000,
};

export const providers: Record<ProviderId, ProviderConfig> = {
  northwind: {
    id: "northwind",
    company: "Northwind AI Inc. (San Francisco, CA)",
    baseUrl: `https://${llmDefaults.region}.api.northwind.ai/v3`,
    region: llmDefaults.region,
    apiKeyEnv: "NORTHWIND_API_KEY",
    supportsThreads: true,
  },
  // Verifier stays on EU inference: ID documents never leave the EU (ADR-0019).
  "mistral-eu": {
    id: "mistral-eu",
    company: "Mistral AI SAS (Paris)",
    baseUrl: "https://api.mistral.ai/v1",
    region: "eu-west-3",
    apiKeyEnv: "MISTRAL_API_KEY",
    supportsThreads: false,
  },
};

export function providerFor(agentProvider?: string): ProviderConfig {
  return providers[(agentProvider as ProviderId) ?? llmDefaults.provider] ?? providers[llmDefaults.provider];
}
