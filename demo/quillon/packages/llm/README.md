# @quillon/llm

One client for every agent. Picks the provider from the agent manifest (`agents/<name>/agent.yaml`,
`model.provider`), adds retries, token accounting and tracing.

| Provider id | Company | Endpoint | Used by |
|---|---|---|---|
| `northwind` | Northwind AI Inc. | see `src/providers.ts` | Quill, Lena, Credit Copilot, Adjuster, Growth, memory threads |
| `mistral-eu` | Mistral AI SAS | `api.mistral.ai` (EU) | Verifier |

Local development uses the northwind sandbox key from 1Password.
