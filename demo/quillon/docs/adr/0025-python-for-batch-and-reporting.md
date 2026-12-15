# ADR-0025: Python for batch and reporting services

- Status: Accepted
- Date: 2025-06-14
- Deciders: app platform

## Context

Finance and risk analysts work in Python and need to own their jobs.

## Decision

Batch and reporting services (`fx`, `fraud`, `tax-reports`, `reporting`) are FastAPI services with asyncpg. They follow the same API conventions and deployment model as the TypeScript services.

## Consequences

- (+) Analysts can contribute directly.
- (−) Two toolchains in CI.

## Alternatives considered

Rewrite everything in TypeScript.

Tracking: QL-3751
