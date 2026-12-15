# ADR-0011: Zod schemas as the source of truth for payloads

- Status: Accepted
- Date: 2024-08-24
- Deciders: payments + platform

## Context

TypeScript types, runtime validation and OpenAPI drifted apart.

## Decision

Request and response shapes are defined once as zod schemas in each service's `src/domain`. Types are inferred; OpenAPI specs in `openapi/` are checked against the schemas in CI by the contract test job.

## Consequences

- (+) One definition, checked at runtime.
- (−) OpenAPI files still need manual descriptions.

## Alternatives considered

OpenAPI-first with generated types.

Tracking: QL-6758
