# ADR-0041: Multi-tenant partner gateway

- Status: Accepted
- Date: 2026-02-18
- Deciders: platform guild

## Context

Partner integrations were bespoke and hard to operate.

## Decision

Partners are tenants in `partner-gateway` with their own API clients, scopes and webhook configs. Usage is metered per tenant and billed monthly.

## Consequences

- (+) Uniform onboarding of partners.
- (−) Tenant isolation must be enforced in every query.

## Alternatives considered

Per-partner deployments.

Tracking: QL-7000
