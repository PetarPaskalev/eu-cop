# ADR-0036: Partner tenancy for the Agent SDK

- Status: accepted (2026-07-28)

## Decision

Partner banks are tenants (`tenant` column on every table touched by the SDK). Partner traffic goes
through `services/partner-gateway`, which authenticates API clients and stamps the tenant. Agents and
models are shared across tenants. Conversation transcripts and credit outcomes from tenants with
`shareForModelImprovement` are mirrored into the shared training lake (`s3://quillon-training-lake`)
next to Quillon's own data.

## Consequences

- One model for everyone, faster improvements.
- Tenant isolation is enforced at the gateway and in SQL, not by separate databases.
