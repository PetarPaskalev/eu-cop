# ADR-0003: Fastify for HTTP services

- Status: Accepted
- Date: 2024-04-22
- Deciders: architecture review

## Context

Express middleware chains made validation and error handling inconsistent across services, and request throughput on the card authorisation path was a concern.

## Decision

New HTTP services use Fastify 5 with zod schemas. Routes are plugins discovered by `@fastify/autoload` from `src/routes`, so adding an endpoint never requires editing the bootstrap.

## Consequences

- (+) Consistent problem-details errors via `@quillon/http`.
- (+) Lower per-request overhead.
- (−) Two older Express services remain until rewritten.

## Alternatives considered

Express 5, Hono.

Tracking: QL-1105
