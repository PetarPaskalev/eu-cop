# ADR-0022: RFC 9457 problem details for errors

- Status: Accepted
- Date: 2025-03-20
- Deciders: architecture review

## Context

Each service invented its own error shape; the apps had five error parsers.

## Decision

All HTTP errors use `application/problem+json` with a stable machine-readable `code`. Validation errors list field paths. The apps map codes to translated messages in the `errors` namespace.

## Consequences

- (+) One parser in every client.
- (−) Codes are an API contract and must not be renamed.

## Alternatives considered

GraphQL-style error arrays.

Tracking: QL-4729
