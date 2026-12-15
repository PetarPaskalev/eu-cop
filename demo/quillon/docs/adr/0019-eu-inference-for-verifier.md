# ADR-0019: EU-hosted inference for Verifier

- Status: accepted (2025-06-02)
- Deciders: team-core, security, privacy

## Context

Verifier reads ID documents and income proofs. Our default LLM provider (northwind) runs in the US.

## Decision

Verifier uses `mistral-eu` (Mistral AI SAS, EU endpoint). Documents and extracted fields never leave the
EU. The provider is pinned in `agents/kyc/agent.yaml` (`model.provider: mistral-eu`); `@quillon/llm`
honours the manifest.

## Consequences

- Slightly lower extraction accuracy on handwritten payslips (-1.8 pp), accepted.
- Other agents stay on the default provider; revisit when northwind offers an EU region.
